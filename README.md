# RingMatch 🥊

Plataforma web para **boxeo amateur**: perfiles deportivos, validación documental, gimnasios y roster, torneos y **matchmaking justo** por peso, categoría, edad y experiencia.

| Capa | Tecnología |
|---|---|
| Backend | Java 21 · Spring Boot 4.2 · Spring Security + JWT (JJWT) · Spring Data JPA · Jakarta Validation |
| Frontend | React 19 · Vite · React Router · React Hook Form + Zod · Axios |
| Base de datos | MySQL 8.0 (puerto 3306) |
| Infraestructura | Docker · Docker Compose · Nginx · DuckDNS · Certbot · Jenkins · AWS EC2 |

Documentación formal: [`docs/SRS_RingMatch.docx`](docs/SRS_RingMatch.docx) (IEEE 830 con 34 RF, RNF, reglas de negocio y matriz de trazabilidad).

---

## Estructura

```
ringmatch/
├── backend/                 API REST Spring Boot (Dockerfile incluido)
├── frontend/                SPA React + Nginx interno (Dockerfile y nginx.conf)
├── infra/
│   ├── plataforma/          Lo compartido del EC2: un Nginx HTTPS, Certbot y un MySQL
│   │   └── proyecto2/       Plantilla (compose + Jenkinsfile) para el segundo proyecto
│   └── duckdns/             Script para mantener la IP en DuckDNS
├── docs/                    SRS (Word), su generador y la demo compilada que publica GitHub Pages
├── scripts/local-up.sh      Levanta todo en local con Docker
├── scripts/build-pages.sh   Compila la demo del frontend en docs/ para GitHub Pages
├── docker-compose.yml       Stack por ambiente (backend, frontend) sobre la plataforma
├── docker-compose.local.yml Publica el frontend solo en local
├── Jenkinsfile              CI/CD de los jobs ringmatch-test y ringmatch-prod
└── .env.example             Variables de entorno (plantilla)
```

## Roles

| Rol | Qué hace |
|---|---|
| **SuperAdmin** | CRUD de catálogos (categorías de peso, comisiones, estados, municipios, tipos de documento), revisa actas y licencias, activa/desactiva usuarios. |
| **Boxeador** (18+) | Se registra solo, completa su perfil, sube su acta, se postula a eventos. |
| **Entrenador** | Registra credenciales y gimnasio, administra su roster (mayores y menores, individual o CSV), crea eventos, acepta postulaciones y arma la cartelera. |

---

## Ejecutar en local

### Opción A: todo en Docker (recomendada)

```bash
./scripts/local-up.sh
```

Abre http://localhost:8088. El script reproduce el esquema del servidor:

- Levanta el MySQL compartido de `infra/plataforma`, publicado en el puerto 3307 local.
- Crea la base `ringmatch_local` con su usuario.
- Levanta el backend y el frontend.

Si no existen, también crea `.env` e `infra/plataforma/.env`.

Con `SEED_DEMO=true` se crean cuentas de prueba:

| Rol | Correo | Contraseña |
|---|---|---|
| SuperAdmin | admin@ringmatch.local | la de `ADMIN_PASSWORD` en `.env` |
| Entrenador (verificado, 9 peleadores, 1 evento) | coach@ringmatch.local | Coach123! |
| Boxeador | boxer@ringmatch.local | Boxer123! |

Detener la app: `docker compose -p ringmatch-local down`.

Detener el MySQL: `docker compose -f infra/plataforma/docker-compose.yml down`. Agrega `-v` para borrar también los datos.

### Opción B: desarrollo con recarga en caliente

```bash
# 1) MySQL compartido + base (lo deja listo ./scripts/local-up.sh, en el puerto 3307)
# 2) Backend (otra terminal)
cd backend && SEED_DEMO=true DB_URL='jdbc:mysql://localhost:3307/ringmatch_local?allowPublicKeyRetrieval=true&useSSL=false' \
  DB_USER=ringmatch_local DB_PASSWORD=<la de tu .env> ./mvnw spring-boot:run
# 3) Frontend (otra terminal): Vite reenvía /api a localhost:8080
cd frontend && npm install && npm run dev
```

### Pruebas

```bash
cd backend && ./mvnw test        # reglas de matchmaking, edad, archivos, CSV y flujo de API con H2
cd frontend && npm run lint && npm run build
```

---

## Seguridad implementada

- **JWT** (HS512) con `userId` y rol; contraseñas con **BCrypt**; sesión sin estado.
- **RBAC**: `@PreAuthorize` en cada controlador y `<ProtectedRoute allowedRoles>` en React.
- **Validación doble**: Zod en el cliente y Jakarta Validation en todos los DTO del servidor.
- **Propiedad de recursos**: un entrenador solo toca su roster y sus eventos; los documentos solo los ven su dueño, su entrenador y el SuperAdmin.
- **Archivos**: solo PDF/JPG/PNG de hasta 5 MB, verificados por firma binaria; se guardan con nombre UUID en un volumen fuera del contenedor y se sirven por un endpoint protegido.

## Reglas de matchmaking

Obligatorias: mismo sexo y categoría, diferencia de peso ≤ 3 kg, menores solo contra menores (diferencia de edad ≤ 2 años), diferencia de peleas ≤ 10, un peleador por pelea por evento y ambos con acta aprobada y aceptados.
Puntaje 0–100: 40 % peso, 35 % experiencia y 25 % edad.

---

## Despliegue en AWS EC2 (dos proyectos en un servidor)

En el EC2 viven **dos proyectos** (RingMatch y un segundo proyecto), cada uno con frontend y backend
y con ambientes **test** y **prod**. Comparten **un solo MySQL** (una base por proyecto y ambiente)
y **un solo Nginx con HTTPS** para todos los dominios.

### Arquitectura de red

```
Internet ─► 80/443 ─► [plataforma-nginx + certbot]   una sola configuración HTTPS (SITES)
                          │ red "plataforma-web"
     ┌──────────────┬─────┴────────┬──────────────────┐
prod-ringmatch-web  test-ringmatch-web  prod-proyecto2-web  test-proyecto2-web
     │ /api            │ /api            │ /api              │ /api      (red interna de cada stack)
  backend           backend          backend            backend
     └──────────────┴─────┬────────┴──────────────────┘
                          │ red "plataforma-db"
Internet ─► 3306 ──► [plataforma-mysql]  bases: ringmatch_prod, ringmatch_test,
                                                 proyecto2_prod, proyecto2_test
```

| Puerto | Servicio | Security Group |
|---|---|---|
| 80 / 443 | Nginx de la plataforma (todas las apps) | abierto |
| 8080 | Jenkins | abierto (idealmente solo tu IP) |
| 3306 | MySQL compartido (único) | abierto solo a tu IP |
| 22 | SSH | solo tu IP |

- Ningún frontend ni backend publica puertos: solo usan `expose` y las redes de Docker.
- `root` de MySQL solo entra desde dentro del contenedor (`MYSQL_ROOT_HOST=localhost`).
- Cada proyecto y ambiente tiene su propio usuario de MySQL, con permisos solo sobre su base.
- Los sitios HTTPS se generan desde la variable `SITES` de `infra/plataforma/.env`. Si a un dominio aún le falta su certificado, se omite y Nginx arranca igual.

### Paso a paso

1. **EC2 (Ubuntu 24.04)**: instala Docker y el plugin compose. Agrega `ubuntu` y `jenkins` al grupo `docker`.
2. **Jenkins** en el host (puerto 8080), con Java 21 y los plugins:
   - *Pipeline*
   - *Git*
   - *GitHub*
   - *Credentials Binding*
   - *Timestamper*
3. **DuckDNS**:
   - Crea `ringmatch`, `ringmatch-test`, `proyecto2` y `proyecto2-test` apuntando a la IP del EC2.
   - Guarda `DUCKDNS_TOKEN` y `DUCKDNS_DOMAINS` en `~/.duckdns`.
   - Programa `infra/duckdns/duck.sh` en cron.
4. **Plataforma compartida** (una sola vez; se clona el repo en el EC2 solo para esto):
   ```bash
   cd infra/plataforma && cp .env.example .env   # root de MySQL, SITES y correo
   ./init-ssl.sh                                 # MySQL + certificados + Nginx + renovación
   ```
   Para agregar un dominio después, súmalo a `SITES` y vuelve a correr `./init-ssl.sh`.
5. **Jenkins Credentials**, en *Manage Jenkins → Credentials*:

   | ID | Tipo | Contenido |
   |---|---|---|
   | `github-token` | Username with password | Usuario de GitHub y un *Personal Access Token* (permiso `repo`) |
   | `ringmatch-test-env` | Secret file | `.env` con `APP_ENV=test`, `DB_NAME=ringmatch_test`, `DB_USER=ringmatch_test`, `SEED_DEMO=true`, `UPLOADS_HOST_DIR=/srv/ringmatch/test/uploads` |
   | `ringmatch-prod-env` | Secret file | `.env` con `APP_ENV=prod`, `DB_NAME=ringmatch_prod`, `DB_USER=ringmatch_prod`, `SEED_DEMO=false`, `UPLOADS_HOST_DIR=/srv/ringmatch/prod/uploads` |
   | `proyecto2-test-env` / `proyecto2-prod-env` | Secret file | El `.env` del segundo proyecto. Ver `infra/plataforma/proyecto2/` |

   - Genera `DB_PASSWORD` con `openssl rand -hex 16` y `JWT_SECRET` con `openssl rand -base64 48`.
   - Crea las carpetas `/srv/ringmatch/{test,prod}/uploads` con dueño `jenkins` y permisos para el UID 1000 del contenedor.
6. **Jobs de Jenkins**: 2 por proyecto, 4 en total. Todos son de tipo *Pipeline*:

   | Job | Repositorio | Branch Specifier | Script Path |
   |---|---|---|---|
   | `ringmatch-test` | `ring-match` | `*/test` | `Jenkinsfile` |
   | `ringmatch-prod` | `ring-match` | `*/prod` | `Jenkinsfile` |
   | `proyecto2-test` | repo del proyecto 2 | `*/test` | `Jenkinsfile` |
   | `proyecto2-prod` | repo del proyecto 2 | `*/prod` | `Jenkinsfile` |

   Configuración de cada job:
   - *Pipeline script from SCM* → Git, con la credencial `github-token`.
   - *Build Triggers*: marca *GitHub hook trigger for GITScm polling*.
   - El `Jenkinsfile` toma el ambiente de la rama. Si no puede, lo toma del sufijo del nombre del job.

   Cada ejecución sigue estos pasos:
   1. Prueba el backend.
   2. Verifica que la plataforma esté lista.
   3. Crea o actualiza la base y el usuario del ambiente.
   4. Construye y despliega.
   5. Comprueba la salud del backend.
7. **Webhook de GitHub** en cada repo: `http://<IP-EC2>:8080/github-webhook/` con el evento *push*.

### Flujo de ramas

```
main (base, no se toca tras el commit inicial)
 └─ develop        ← trabajo diario (CI: pruebas)
     └─ PR → test  ← merge dispara el despliegue en https://ringmatch-test.duckdns.org
         └─ PR → prod ← merge dispara el despliegue en https://ringmatch.duckdns.org
```

```bash
git checkout -b develop && git push -u origin develop
git checkout -b test    && git push -u origin test
git checkout -b prod    && git push -u origin prod
```

---

## Variables de entorno

| Variable | Descripción |
|---|---|
| `APP_ENV` | `local`, `test` o `prod` (define el alias de red del frontend) |
| `DB_NAME`, `DB_USER`, `DB_PASSWORD` | Base y usuario propios en el MySQL compartido (los crea el pipeline) |
| `JWT_SECRET`, `JWT_EXPIRATION_HOURS` | Firma y vigencia del token |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | SuperAdmin inicial |
| `SEED_DEMO` | Crea datos de demostración |
| `UPLOADS_HOST_DIR` | Carpeta del host para actas y licencias |
| `WEB_HOST_PORT` | Puerto local del frontend (solo `docker-compose.local.yml`) |

## Demo en GitHub Pages

GitHub Pages solo sirve archivos estáticos, así que ahí se publica el **frontend en modo demo**: un backend simulado en el navegador (`frontend/src/demo/`) atiende las mismas rutas de la API con las mismas reglas de negocio (edad, verificación de documentos, transiciones de evento y matchmaking RN-07 a RN-12). Los datos parten de una semilla y se guardan en `localStorage`; el banner superior permite ver las cuentas de prueba y reiniciar los datos.

Demo: **https://larissa1825alita.github.io/ring-match/** (el SRS se descarga en [`SRS_RingMatch.docx`](https://larissa1825alita.github.io/ring-match/SRS_RingMatch.docx)).

GitHub Pages publica la carpeta `docs/` de la rama **prod**, así que lo publicado siempre es lo liberado en producción:

```bash
./scripts/build-pages.sh    # en develop: compila con VITE_DEMO=true dentro de docs/
git add docs && git commit -m "Actualizar demo de GitHub Pages"
# después: PR develop → test → prod
```

La versión completa (Spring Boot + MySQL) es la que se despliega en EC2 con Jenkins.

> PWA (instalación y modo offline) está documentada en el SRS como requerimiento opcional para una fase posterior.

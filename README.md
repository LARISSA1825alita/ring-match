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
│   ├── edge/                Nginx de borde (80/443) + Certbot + plantillas por dominio
│   └── duckdns/             Script para mantener la IP en DuckDNS
├── docs/                    SRS (Word), su generador y la demo compilada que publica GitHub Pages
├── scripts/local-up.sh      Levanta todo en local con Docker
├── scripts/build-pages.sh   Compila la demo del frontend en docs/ para GitHub Pages
├── docker-compose.yml       Stack por ambiente (db, backend, frontend)
├── docker-compose.local.yml Publica el frontend solo en local
├── Jenkinsfile              CI/CD para ramas test y prod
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

Abre http://localhost:8088. El script crea `.env` desde `.env.example` si no existe.

Con `SEED_DEMO=true` se crean cuentas de prueba:

| Rol | Correo | Contraseña |
|---|---|---|
| SuperAdmin | admin@ringmatch.local | la de `ADMIN_PASSWORD` en `.env` |
| Entrenador (verificado, 9 peleadores, 1 evento) | coach@ringmatch.local | Coach123! |
| Boxeador | boxer@ringmatch.local | Boxer123! |

Detener: `docker compose -p ringmatch-local down` (agrega `-v` para borrar también la base de datos).

### Opción B: desarrollo con recarga en caliente

```bash
# 1) MySQL en Docker
docker run -d --name ringmatch-mysql -p 3306:3306 -e MYSQL_ROOT_PASSWORD=root -e MYSQL_DATABASE=ringmatch mysql:8.0
# 2) Backend (otra terminal)
cd backend && SEED_DEMO=true ./mvnw spring-boot:run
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

## Despliegue en AWS EC2

### Arquitectura de red

```
Internet ──► 80/443 ──► [ringmatch-edge: Nginx + Certbot]
                              │ red docker "ringmatch-edge"
              ┌───────────────┴───────────────┐
     prod-ringmatch-web:80            test-ringmatch-web:80
     (frontend + /api → backend)      (frontend + /api → backend)
              │ red interna                     │ red interna
         backend:8080 ─ db:3306           backend:8080 ─ db:3306
```

- **Security Group**: solo `80`, `443`, `8080` (Jenkins) y `3306` (MySQL de prod).
- Los contenedores de aplicación usan `expose`, no `ports`: no hay salida directa por el host.
- MySQL de test publica `DB_HOST_PORT=3307`, que no está abierto en el Security Group.

### Paso a paso

1. **EC2 (Ubuntu 24.04)**: instala Docker + plugin compose y agrega `ubuntu` y `jenkins` al grupo `docker`.
2. **Jenkins** en el host (puerto 8080) con Java 21 y los plugins *Pipeline*, *Git*, *GitHub* y *Credentials Binding*.
3. **DuckDNS**: crea `ringmatch` y `ringmatch-test` en duckdns.org apuntando a la IP del EC2. Guarda `DUCKDNS_TOKEN` y `DUCKDNS_DOMAINS` en `~/.duckdns` y programa `infra/duckdns/duck.sh` en cron.
4. **Nginx de borde + SSL**:
   ```bash
   cd infra/edge && cp .env.example .env   # edita dominios y correo
   ./init-ssl.sh
   ```
5. **Jenkins Credentials** → *Secret file*:
   - `ringmatch-test-env`: `.env` con `APP_ENV=test`, `DB_HOST_PORT=3307`, `UPLOADS_HOST_DIR=/home/ubuntu/ringmatch-uploads/test`.
   - `ringmatch-prod-env`: `.env` con `APP_ENV=prod`, `DB_HOST_PORT=3306`, `SEED_DEMO=false`, `UPLOADS_HOST_DIR=/home/ubuntu/ringmatch-uploads/prod`.
   - Genera `JWT_SECRET` con `openssl rand -base64 48`.
6. **Job Multibranch Pipeline** apuntando al repositorio (lee el `Jenkinsfile`).
7. **Webhook de GitHub**: `http://<IP-EC2>:8080/github-webhook/` (evento *push*).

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
| `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_ROOT_PASSWORD` | Credenciales de MySQL |
| `DB_HOST_PORT` | Puerto del host para MySQL |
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

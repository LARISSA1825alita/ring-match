# Plantilla para el segundo proyecto

El segundo proyecto comparte con RingMatch el **mismo EC2, el mismo MySQL y el mismo Nginx HTTPS**
(`infra/plataforma`), pero tiene su propio repositorio, su propia base de datos por ambiente y sus
propios jobs de Jenkins.

## Cómo usarla

1. En la raíz del repositorio del segundo proyecto copia:
   - `docker-compose.yml`
   - `Jenkinsfile`
   - `.env.example`
2. Reemplaza `proyecto2` por el nombre real en esos tres archivos y en `SITES` de `infra/plataforma/.env`.
3. Requisitos del código:
   - Carpetas `backend/` y `frontend/`, cada una con su `Dockerfile`.
   - El Nginx del frontend reenvía `/api/` a `http://backend:<BACKEND_PORT>`. Usa `resolver 127.0.0.11`, como en `frontend/nginx.conf` de RingMatch.
   - El backend lee la conexión de las variables `DB_*`. Ajusta los nombres en `docker-compose.yml`.
   - Para la verificación de salud del Jenkinsfile, la imagen del backend necesita `curl`. Si no es Spring Boot con Actuator, cambia la URL `/actuator/health`.
4. Ninguno de sus contenedores publica puertos. Solo usan las redes `plataforma-web` (frontend) y `plataforma-db` (backend).

## Jenkins (2 jobs)

| Job | Rama | Secret file | Base de datos | URL |
|---|---|---|---|---|
| `proyecto2-test` | `*/test` | `proyecto2-test-env` | `proyecto2_test` | https://proyecto2-test.duckdns.org |
| `proyecto2-prod` | `*/prod` | `proyecto2-prod-env` | `proyecto2_prod` | https://proyecto2.duckdns.org |

Se configuran igual que los de RingMatch (ver README principal, sección "Jenkins").

// Pipeline de RingMatch. En Jenkins se crean DOS jobs tipo "Pipeline" que leen este archivo:
//   ringmatch-test  -> rama */test  -> https://boxring.duckdns.org/ringmatch-test/  (ringmatch-front-test / ringmatch-back-test)
//   ringmatch-prod  -> rama */prod  -> https://boxring.duckdns.org/ringmatch/       (ringmatch-front / ringmatch-back)
// Requisitos en el servidor: infra-proxy (único Nginx, red proxy-net) y plataforma-mysql (infra/plataforma).
// Credenciales en Jenkins (nada sensible en el repositorio):
//   Jenkins               Username with password (usuario + token de GitHub) para clonar
//   ringmatch-test-env    Secret file con el .env de test
//   ringmatch-prod-env    Secret file con el .env de prod
pipeline {
    agent any

    options {
        skipDefaultCheckout()
        disableConcurrentBuilds()
        timestamps()
        buildDiscarder(logRotator(numToKeepStr: '15'))
        timeout(time: 30, unit: 'MINUTES')
    }

    environment {
        APP_NAME = 'ringmatch'
        PLATAFORMA_MYSQL = 'plataforma-mysql'
    }

    stages {
        stage('Checkout') {
            steps {
                script {
                    def scmVars = checkout scm
                    def branch = (env.BRANCH_NAME ?: scmVars.GIT_BRANCH ?: '').replaceFirst(/^origin\//, '')
                    if (!(branch in ['test', 'prod'])) {
                        // Respaldo: el ambiente se toma del nombre del job (ringmatch-test / ringmatch-prod)
                        branch = env.JOB_NAME.tokenize('/').last().tokenize('-').last()
                    }
                    if (!(branch in ['test', 'prod'])) {
                        error "No se pudo determinar el ambiente (rama '${branch}'). Usa las ramas test o prod."
                    }
                    env.DEPLOY_ENV = branch
                    env.COMPOSE_PROJECT = "${env.APP_NAME}-${branch}"
                    env.ENV_CREDENTIAL = "${env.APP_NAME}-${branch}-env"
                    // Nombres y ruta por ambiente (no son secretos, por eso no van en el Secret file)
                    def suffix = branch == 'prod' ? '' : '-test'
                    writeFile file: 'ci.env', text: """NAME_SUFFIX=${suffix}
VITE_BASE=/${env.APP_NAME}${suffix}/
BACKEND_HOST=${env.APP_NAME}-back${suffix}
"""
                    currentBuild.displayName = "#${env.BUILD_NUMBER} ${branch}"
                }
                sh 'git log -1 --oneline'
            }
        }

        stage('Pruebas backend') {
            steps {
                dir('backend') {
                    sh 'chmod +x mvnw && ./mvnw -B test'
                }
            }
            post {
                always { junit allowEmptyResults: true, testResults: 'backend/target/surefire-reports/*.xml' }
            }
        }

        stage('Plataforma compartida') {
            steps {
                sh '''
                    docker network create proxy-net 2>/dev/null || true   # red del proxy (la usa infra-proxy)
                    docker network inspect plataforma-db  >/dev/null
                    # "healthy" puede llegar mientras MySQL aún se inicializa: se espera a que acepte conexiones TCP
                    for i in $(seq 1 60); do
                      docker exec "$PLATAFORMA_MYSQL" mysqladmin ping -h127.0.0.1 --silent >/dev/null 2>&1 && { echo "Plataforma lista"; exit 0; }
                      echo "Esperando MySQL compartido ($i/60)..."; sleep 5
                    done
                    echo "MySQL compartido no responde"; exit 1
                '''
            }
        }

        stage('Base de datos') {
            steps {
                withCredentials([file(credentialsId: env.ENV_CREDENTIAL, variable: 'ENV_FILE')]) {
                    sh '''
                        val() { grep -E "^$1=" "$ENV_FILE" | cut -d= -f2- ; }
                        docker exec -e BASES="$(val DB_NAME):$(val DB_USER):$(val DB_PASSWORD)" "$PLATAFORMA_MYSQL" \
                          /docker-entrypoint-initdb.d/10-bases.sh
                    '''
                }
            }
        }

        stage('Build de imágenes') {
            steps {
                withCredentials([file(credentialsId: env.ENV_CREDENTIAL, variable: 'ENV_FILE')]) {
                    sh 'docker compose -p "$COMPOSE_PROJECT" --env-file "$ENV_FILE" --env-file ci.env build --pull'
                }
            }
        }

        stage('Despliegue') {
            steps {
                withCredentials([file(credentialsId: env.ENV_CREDENTIAL, variable: 'ENV_FILE')]) {
                    sh '''
                        UPLOADS=$(grep -E '^UPLOADS_HOST_DIR=' "$ENV_FILE" | cut -d= -f2-)
                        [ -n "$UPLOADS" ] && mkdir -p "$UPLOADS"
                        docker compose -p "$COMPOSE_PROJECT" --env-file "$ENV_FILE" --env-file ci.env up -d --force-recreate --remove-orphans
                        # El front se recreó con otra IP: el proxy recarga para resolverlo de nuevo
                        docker exec infra-proxy nginx -s reload 2>/dev/null || echo "infra-proxy no está levantado todavía"
                    '''
                }
            }
        }

        stage('Verificación de salud') {
            steps {
                withCredentials([file(credentialsId: env.ENV_CREDENTIAL, variable: 'ENV_FILE')]) {
                    sh '''
                        for i in $(seq 1 30); do
                          if docker compose -p "$COMPOSE_PROJECT" --env-file "$ENV_FILE" --env-file ci.env exec -T backend \
                               curl -fs http://localhost:8080/actuator/health | grep -q UP; then
                            echo "Backend saludable"; exit 0
                          fi
                          echo "Esperando backend ($i/30)..."; sleep 5
                        done
                        docker compose -p "$COMPOSE_PROJECT" --env-file "$ENV_FILE" --env-file ci.env logs --tail=80 backend
                        exit 1
                    '''
                }
            }
        }
    }

    post {
        success { echo "Pipeline OK · ${env.APP_NAME} desplegado en ${env.DEPLOY_ENV}" }
        always  { sh 'docker image prune -f >/dev/null 2>&1 || true' }
    }
}

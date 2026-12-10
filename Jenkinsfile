// Pipeline de RingMatch. En Jenkins se crean DOS jobs tipo "Pipeline" que leen este archivo:
//   ringmatch-test  -> rama */test  -> https://ringmatch.duckdns.org/ringmatch-test/ringmatch/
//   ringmatch-prod  -> rama */prod  -> https://ringmatch.duckdns.org/ringmatch/ringmatch/
// Requisitos en el servidor: la plataforma compartida (infra/plataforma) ya levantada.
// Credenciales en Jenkins (nada sensible en el repositorio):
//   github-token          Username with password (usuario + token de GitHub) para clonar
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
                    // Debe coincidir con ROUTES en infra/plataforma/.env del servidor
                    env.PUBLIC_PATH = branch == 'prod' ? "/${env.APP_NAME}/${env.APP_NAME}/" : "/${env.APP_NAME}-${branch}/${env.APP_NAME}/"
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
                    docker network inspect plataforma-web >/dev/null
                    docker network inspect plataforma-db  >/dev/null
                    estado=$(docker inspect -f '{{.State.Health.Status}}' "$PLATAFORMA_MYSQL")
                    [ "$estado" = healthy ] || { echo "MySQL compartido no está listo ($estado)"; exit 1; }
                    echo "Plataforma lista"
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
                    sh 'docker compose -p "$COMPOSE_PROJECT" --env-file "$ENV_FILE" build --pull'
                }
            }
        }

        stage('Despliegue') {
            steps {
                withCredentials([file(credentialsId: env.ENV_CREDENTIAL, variable: 'ENV_FILE')]) {
                    sh '''
                        UPLOADS=$(grep -E '^UPLOADS_HOST_DIR=' "$ENV_FILE" | cut -d= -f2-)
                        [ -n "$UPLOADS" ] && mkdir -p "$UPLOADS"
                        docker compose -p "$COMPOSE_PROJECT" --env-file "$ENV_FILE" up -d --remove-orphans
                    '''
                }
            }
        }

        stage('Verificación de salud') {
            steps {
                withCredentials([file(credentialsId: env.ENV_CREDENTIAL, variable: 'ENV_FILE')]) {
                    sh '''
                        for i in $(seq 1 30); do
                          if docker compose -p "$COMPOSE_PROJECT" --env-file "$ENV_FILE" exec -T backend \
                               curl -fs http://localhost:8080/actuator/health | grep -q UP; then
                            echo "Backend saludable"; exit 0
                          fi
                          echo "Esperando backend ($i/30)..."; sleep 5
                        done
                        docker compose -p "$COMPOSE_PROJECT" --env-file "$ENV_FILE" logs --tail=80 backend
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

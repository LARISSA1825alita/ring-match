pipeline {
    agent any

    options {
        disableConcurrentBuilds()
        timestamps()
        buildDiscarder(logRotator(numToKeepStr: '15'))
        timeout(time: 30, unit: 'MINUTES')
    }

    environment {
        DEPLOY_ENV = "${env.BRANCH_NAME == 'prod' ? 'prod' : (env.BRANCH_NAME == 'test' ? 'test' : '')}"
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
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

        stage('Build de imágenes') {
            when { expression { env.DEPLOY_ENV } }
            steps {
                withCredentials([file(credentialsId: "ringmatch-${env.DEPLOY_ENV}-env", variable: 'ENV_FILE')]) {
                    sh 'docker compose -p ringmatch-$DEPLOY_ENV --env-file "$ENV_FILE" build --pull'
                }
            }
        }

        stage('Despliegue') {
            when { expression { env.DEPLOY_ENV } }
            steps {
                withCredentials([file(credentialsId: "ringmatch-${env.DEPLOY_ENV}-env", variable: 'ENV_FILE')]) {
                    sh '''
                        docker network inspect ringmatch-edge >/dev/null 2>&1 || docker network create ringmatch-edge
                        UPLOADS=$(grep -E '^UPLOADS_HOST_DIR=' "$ENV_FILE" | cut -d= -f2-)
                        [ -n "$UPLOADS" ] && mkdir -p "$UPLOADS"
                        docker compose -p ringmatch-$DEPLOY_ENV --env-file "$ENV_FILE" up -d --remove-orphans
                    '''
                }
            }
        }

        stage('Verificación de salud') {
            when { expression { env.DEPLOY_ENV } }
            steps {
                withCredentials([file(credentialsId: "ringmatch-${env.DEPLOY_ENV}-env", variable: 'ENV_FILE')]) {
                    sh '''
                        for i in $(seq 1 30); do
                          if docker compose -p ringmatch-$DEPLOY_ENV --env-file "$ENV_FILE" exec -T backend \
                               curl -fs http://localhost:8080/actuator/health | grep -q UP; then
                            echo "Backend saludable"; exit 0
                          fi
                          echo "Esperando backend ($i/30)..."; sleep 5
                        done
                        docker compose -p ringmatch-$DEPLOY_ENV --env-file "$ENV_FILE" logs --tail=80 backend
                        exit 1
                    '''
                }
            }
        }
    }

    post {
        success { echo "Pipeline OK${env.DEPLOY_ENV ? ' · desplegado en ' + env.DEPLOY_ENV : ''}" }
        always  { sh 'docker image prune -f >/dev/null 2>&1 || true' }
    }
}

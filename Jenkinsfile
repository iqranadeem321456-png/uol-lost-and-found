pipeline {
    agent any

    environment {
        IMAGE_NAME = 'uol-lost-and-found-portal'
        CONTAINER_NAME = 'uol-lost-found-app'
        APP_PORT = '3000'
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Install Dependencies') {
            steps {
                sh 'npm install'
            }
        }

        stage('Run Tests') {
            steps {
                sh 'npm test'
            }
        }

        stage('Build Docker Image') {
            steps {
                sh "docker build -t ${IMAGE_NAME}:${BUILD_NUMBER} -t ${IMAGE_NAME}:latest ."
            }
        }

        stage('Deploy Container') {
            steps {
                sh """
                    docker stop ${CONTAINER_NAME} || true
                    docker rm ${CONTAINER_NAME} || true
                    docker run -d \
                        --name ${CONTAINER_NAME} \
                        --restart unless-stopped \
                        -p ${APP_PORT}:3000 \
                        -e PORT=3000 \
                        ${IMAGE_NAME}:latest
                """
            }
        }
    }

    post {
        success {
            echo "University of Lahore (UOL) Lost & Found Portal deployed successfully on port ${APP_PORT}."
        }
        failure {
            echo 'Pipeline failed. Check test or Docker build logs.'
        }
    }
}

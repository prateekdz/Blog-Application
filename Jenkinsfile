pipeline {
  agent any
  options {
    timestamps()
    disableConcurrentBuilds()
  }
  environment {
    AWS_REGION = 'ap-south-1'
    ECR_REPOSITORY_FRONTEND = 'blogapp-frontend'
    ECR_REPOSITORY_BACKEND = 'blogapp-backend'
    CLUSTER_NAME = 'blogapp-eks'
  }
  stages {
    stage('Checkout') {
      steps { checkout scm }
    }
    stage('Environment Validation') {
      steps {
        sh 'node --version && npm --version && docker version && trivy --version && kubectl version --client'
      }
    }
    stage('Install Dependencies') {
      parallel {
        stage('Frontend') {
          steps { dir('frontend') { sh 'npm ci && npm run lint && npm run build' } }
        }
        stage('Backend') {
          steps { dir('backend') { sh 'npm ci && npm run lint && npm run test:ci' } }
        }
      }
    }
    stage('SonarQube Analysis') {
      steps {
        withCredentials([string(credentialsId: 'sonarqube-token', variable: 'SONAR_TOKEN')]) {
          withSonarQubeEnv('sonarqube-server') {
            sh 'sonar-scanner -Dsonar.login=$SONAR_TOKEN'
          }
        }
      }
    }
    stage('Quality Gate') {
      steps { timeout(time: 15, unit: 'MINUTES') { waitForQualityGate abortPipeline: true } }
    }
    stage('Filesystem and Image Scan') {
      steps {
        sh 'mkdir -p scan-results'
        sh 'trivy fs --severity HIGH,CRITICAL --exit-code 1 --format json -o scan-results/fs.json .'
      }
    }
    stage('Docker Build') {
      steps {
        sh 'docker build -t blogapp-backend:${GIT_COMMIT} ./backend'
        sh 'docker build -t blogapp-frontend:${GIT_COMMIT} ./frontend'
      }
    }
    stage('Trivy Image Scan') {
      steps {
        sh 'trivy image --severity HIGH,CRITICAL --exit-code 1 --format json -o scan-results/backend.json blogapp-backend:${GIT_COMMIT}'
        sh 'trivy image --severity HIGH,CRITICAL --exit-code 1 --format json -o scan-results/frontend.json blogapp-frontend:${GIT_COMMIT}'
      }
    }
    stage('Registry Authentication') {
      steps {
        withCredentials([usernamePassword(credentialsId: 'aws-ecr-creds', usernameVariable: 'AWS_ACCESS_KEY_ID', passwordVariable: 'AWS_SECRET_ACCESS_KEY')]) {
          sh 'aws ecr get-login-password --region ${AWS_REGION} | docker login --username AWS --password-stdin $(aws sts get-caller-identity --query Account --output text).dkr.ecr.${AWS_REGION}.amazonaws.com'
        }
      }
    }
    stage('Push Images') {
      steps {
        sh 'REGISTRY=$(aws sts get-caller-identity --query Account --output text).dkr.ecr.${AWS_REGION}.amazonaws.com; docker tag blogapp-backend:${GIT_COMMIT} $REGISTRY/${ECR_REPOSITORY_BACKEND}:${GIT_COMMIT}; docker push $REGISTRY/${ECR_REPOSITORY_BACKEND}:${GIT_COMMIT}; docker tag blogapp-frontend:${GIT_COMMIT} $REGISTRY/${ECR_REPOSITORY_FRONTEND}:${GIT_COMMIT}; docker push $REGISTRY/${ECR_REPOSITORY_FRONTEND}:${GIT_COMMIT}'
      }
    }
    stage('EKS Authentication') {
      steps {
        sh 'aws eks update-kubeconfig --name ${CLUSTER_NAME} --region ${AWS_REGION}'
      }
    }
    stage('Manifest Validation') {
      steps {
        sh 'kubectl apply --dry-run=client -k k8s/'
      }
    }
    stage('Deployment Approval') {
      when { branch 'main' }
      steps { input message: 'Deploy verified immutable images to EKS?', ok: 'Deploy' }
    }
    stage('Deploy') {
      steps {
        sh 'REGISTRY=$(aws sts get-caller-identity --query Account --output text).dkr.ecr.${AWS_REGION}.amazonaws.com; sed -i "s#<ECR_REGISTRY>/blogapp-backend:IMAGE_TAG#$REGISTRY/${ECR_REPOSITORY_BACKEND}:${GIT_COMMIT}#" k8s/backend-deployment.yaml; sed -i "s#<ECR_REGISTRY>/blogapp-frontend:IMAGE_TAG#$REGISTRY/${ECR_REPOSITORY_FRONTEND}:${GIT_COMMIT}#" k8s/frontend-deployment.yaml; kubectl apply -k k8s/; kubectl rollout status deployment/backend -n blogapp --timeout=10m; kubectl rollout status deployment/frontend -n blogapp --timeout=10m'
      }
    }
    stage('Smoke Test') {
      steps { sh 'kubectl get pods,svc,ingress -n blogapp; kubectl get deployment backend frontend -n blogapp -o wide' }
    }
  }
  post {
    always { archiveArtifacts artifacts: 'scan-results/**/*', allowEmptyArchive: true }
  }
}

pipeline {
  agent any
  options {
    timestamps()
    disableConcurrentBuilds()
  }
  environment {
    AWS_REGION = 'ap-south-1'
    AWS_ACCOUNT_ID = '088040913586'
    ECR_REPOSITORY_FRONTEND = 'blogapp-frontend'
    ECR_REPOSITORY_BACKEND = 'blogapp-backend'
    CLUSTER_NAME = 'blogapp-eks'
    NAMESPACE = 'blogapp'
  }
  stages {
    stage('Checkout') {
      steps { checkout scm }
    }
    stage('Set Version') {
      steps {
        script {
          env.IMAGE_TAG = "${env.BUILD_NUMBER}-${env.GIT_COMMIT.take(7)}"
        }
      }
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
            sh 'sonar-scanner -Dsonar.token=$SONAR_TOKEN'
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
        sh 'trivy fs --timeout 15m --db-repository ghcr.io/aquasecurity/trivy-db:2 --severity HIGH,CRITICAL --exit-code 1 --format json -o scan-results/fs.json .'
      }
    }
    stage('Docker Build') {
      steps {
        sh 'docker build -t blogapp-backend:${IMAGE_TAG} ./backend'
        sh 'docker build -t blogapp-frontend:${IMAGE_TAG} ./frontend'
      }
    }
    stage('Trivy Image Scan') {
      steps {
        sh 'trivy image --timeout 15m --db-repository ghcr.io/aquasecurity/trivy-db:2 --severity HIGH,CRITICAL --exit-code 1 --format json -o scan-results/backend.json blogapp-backend:${IMAGE_TAG}'
        sh 'trivy image --timeout 15m --db-repository ghcr.io/aquasecurity/trivy-db:2 --severity HIGH,CRITICAL --exit-code 1 --format json -o scan-results/frontend.json blogapp-frontend:${IMAGE_TAG}'
      }
    }
    stage('Registry Authentication') {
      steps {
        sh '''
          set -eu
          account=$(aws sts get-caller-identity --query Account --output text)
          [ "$account" = "$AWS_ACCOUNT_ID" ] || { echo "Unexpected AWS account: $account" >&2; exit 1; }
          aws ecr get-login-password --region "$AWS_REGION" | docker login --username AWS --password-stdin "$AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com"
        '''
      }
    }
    stage('Push Images') {
      steps {
        sh '''
          set -eu
          registry="${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com"
          docker tag "blogapp-backend:${IMAGE_TAG}" "${registry}/${ECR_REPOSITORY_BACKEND}:${IMAGE_TAG}"
          docker push "${registry}/${ECR_REPOSITORY_BACKEND}:${IMAGE_TAG}"
          docker tag "blogapp-frontend:${IMAGE_TAG}" "${registry}/${ECR_REPOSITORY_FRONTEND}:${IMAGE_TAG}"
          docker push "${registry}/${ECR_REPOSITORY_FRONTEND}:${IMAGE_TAG}"
        '''
      }
    }
    stage('EKS Authentication') {
      when { branch 'main' }
      steps {
        sh 'test "$(aws sts get-caller-identity --query Account --output text)" = "$AWS_ACCOUNT_ID"'
        sh 'aws eks update-kubeconfig --name ${CLUSTER_NAME} --region ${AWS_REGION}'
      }
    }
    stage('Manifest Validation') {
      steps { sh 'kubectl kustomize kubernetes/ >/dev/null' }
    }
    stage('Deployment Approval') {
      when { branch 'main' }
      steps { input message: 'Deploy verified immutable images to EKS?', ok: 'Deploy' }
    }
    stage('Deploy') {
      when { branch 'main' }
      steps {
        sh '''
          set -eu
          registry="${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com"
          kubectl set image "deployment/backend" "backend=${registry}/${ECR_REPOSITORY_BACKEND}:${IMAGE_TAG}" -n "${NAMESPACE}"
          kubectl set image "deployment/frontend" "frontend=${registry}/${ECR_REPOSITORY_FRONTEND}:${IMAGE_TAG}" -n "${NAMESPACE}"
          kubectl rollout status "deployment/backend" -n "${NAMESPACE}" --timeout=10m
          kubectl rollout status "deployment/frontend" -n "${NAMESPACE}" --timeout=10m
        '''
      }
    }
    stage('Smoke Test') {
      when { branch 'main' }
      steps { sh 'kubectl get pods,svc,ingress -n blogapp; kubectl get deployment backend frontend -n blogapp -o wide' }
    }
  }
  post {
    always { archiveArtifacts artifacts: 'scan-results/**/*', allowEmptyArchive: true }
  }
}

pipeline {
  agent any
  parameters {
    choice(name: 'EKS_CLUSTER', choices: ['blogapp-eks', 'blogapp-eks-cluster'], description: 'Target EKS cluster')
  }
  options {
    timestamps()
    disableConcurrentBuilds()
  }
  environment {
    AWS_REGION = 'ap-south-1'
    AWS_ACCOUNT_ID = '088040913586'
    ECR_REPOSITORY_FRONTEND = 'blogapp-frontend'
    ECR_REPOSITORY_BACKEND = 'blogapp-backend'
    CLUSTER_NAME = "${params.EKS_CLUSTER}"
    NAMESPACE = 'blogapp'
    TRIVY_DB_REPOSITORY = 'ghcr.io/aquasecurity/trivy-db:2'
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
        sh '''
          set -eu
          node --version
          node_major=$(node -p "process.versions.node.split('.')[0]")
          [ "$node_major" -ge 20 ] || {
            echo "Node.js 20 or newer is required for this frontend toolchain and Sonar analysis" >&2
            exit 1
          }
          npm --version
          docker version
          trivy --version
          kubectl version --client
        '''
      }
    }
    stage('Install Dependencies') {
      parallel {
        stage('Frontend') {
          steps { dir('frontend') { sh 'npm ci && npm run lint && npm test -- --coverage && npm run build' } }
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
            sh '''
              cd frontend
              sonar-scanner \
                -Dproject.settings=../sonar.frontend.properties \
                -Dsonar.token=$SONAR_TOKEN \
                -Dsonar.host.url=$SONAR_HOST_URL \
                -Dsonar.nodejs.executable="$(command -v node)"
            '''
            sh '''
              cd backend
              sonar-scanner \
                -Dproject.settings=../sonar.backend.properties \
                -Dsonar.token=$SONAR_TOKEN \
                -Dsonar.host.url=$SONAR_HOST_URL \
                -Dsonar.nodejs.executable="$(command -v node)"
            '''
          }
        }
      }
    }
    stage('Quality Gate') {
      steps { timeout(time: 15, unit: 'MINUTES') { waitForQualityGate abortPipeline: true } }
    }
    stage('Security Scan Preparation') {
      steps {
        sh '''
          set -eu
          mkdir -p scan-results

          available_kb=$(df -Pk "$PWD" | awk 'NR == 2 { print $4 }')
          echo "Workspace available: ${available_kb} KB"

          # Remove only Docker build cache and dangling images. Never prune containers or volumes.
          docker builder prune -af --filter until=24h >/dev/null || true
          docker image prune -f >/dev/null || true

          check_disk() {
            path="$1"
            available_kb=$(df -Pk "$path" | awk 'NR == 2 { print $4 }')
            echo "$(df -h "$path" | awk 'NR == 2 { print $1 " available=" $4 }')"
            [ "$available_kb" -ge 2097152 ]
          }

          if ! check_disk "$PWD"; then
            echo "Less than 2 GiB remains on the Jenkins filesystem after safe cleanup." >&2
            exit 1
          fi

          docker_root=$(docker info --format '{{.DockerRootDir}}')
          if [ -n "$docker_root" ] && [ "$docker_root" != "/" ] && ! check_disk "$docker_root"; then
            echo "Less than 2 GiB remains on Docker's storage filesystem." >&2
            exit 1
          fi

          trivy_cache_dir="${JENKINS_HOME:-/var/lib/jenkins}/.cache/trivy"
          mkdir -p "$trivy_cache_dir"
          find "$trivy_cache_dir" -type f \( -name '*.tmp' -o -name '*.part' \) -delete

          du -sh "$trivy_cache_dir" 2>/dev/null || true
          TRIVY_CACHE_DIR="$trivy_cache_dir" trivy image --download-db-only \
            --timeout 15m --db-repository "$TRIVY_DB_REPOSITORY"
        '''
      }
    }
    stage('Filesystem Scan') {
      steps {
        sh '''
          set -eu
          trivy_cache_dir="${JENKINS_HOME:-/var/lib/jenkins}/.cache/trivy"
          TRIVY_CACHE_DIR="$trivy_cache_dir" trivy fs \
            --skip-db-update --timeout 15m --severity HIGH,CRITICAL --exit-code 1 \
            --format json -o scan-results/fs.json .
        '''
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
        sh '''
          set -eu
          trivy_cache_dir="${JENKINS_HOME:-/var/lib/jenkins}/.cache/trivy"
          TRIVY_CACHE_DIR="$trivy_cache_dir" trivy image \
            --skip-db-update --timeout 15m --severity HIGH,CRITICAL --exit-code 1 \
            --format json -o scan-results/backend.json "blogapp-backend:${IMAGE_TAG}"
          TRIVY_CACHE_DIR="$trivy_cache_dir" trivy image \
            --skip-db-update --timeout 15m --severity HIGH,CRITICAL --exit-code 1 \
            --format json -o scan-results/frontend.json "blogapp-frontend:${IMAGE_TAG}"
        '''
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
    always {
      archiveArtifacts artifacts: 'scan-results/**/*', allowEmptyArchive: true
      deleteDir()
    }
  }
}

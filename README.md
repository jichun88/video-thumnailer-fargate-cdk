# Video Thumbnailer on AWS Fargate

비디오 파일을 S3에 업로드하면 자동으로 썸네일을 생성하는 서버리스 애플리케이션입니다. AWS CDK로 인프라를 정의하고, Fargate에서 FFMPEG를 실행하여 썸네일을 생성합니다.

## 아키텍처

1. 사용자가 `.mp4` 파일을 S3 버킷에 업로드
2. S3 이벤트가 Lambda 함수를 트리거
3. Lambda가 Fargate 작업을 실행하여 FFMPEG로 썸네일 생성
4. 생성된 `.jpg` 썸네일이 동일한 S3 버킷에 저장
5. 썸네일 생성 완료 시 다른 Lambda 함수가 트리거되어 로깅

## 사전 요구사항

### 1. Node.js 설치
- Node.js 18.x 이상 필요
- [Node.js 다운로드](https://nodejs.org/)

### 2. AWS CLI 설치 및 구성
```bash
# AWS CLI 설치 확인
aws --version

# AWS 자격 증명 구성
aws configure
```

다음 정보를 입력해야 합니다:
- AWS Access Key ID
- AWS Secret Access Key
- Default region name: `ap-northeast-2` (서울 리전)
- Default output format: `json`

### 3. Docker Desktop 설치 (필수)
이 프로젝트는 FFMPEG Docker 이미지를 빌드해야 하므로 Docker가 필수입니다.

#### Windows:
1. [Docker Desktop for Windows](https://www.docker.com/products/docker-desktop/) 다운로드 및 설치
2. Docker Desktop 실행
3. Linux 컨테이너 모드 확인:
   - 시스템 트레이의 Docker 아이콘 우클릭
   - "Switch to Linux containers..." 옵션이 보이면 클릭
   - "Switch to Windows containers..."가 보이면 이미 Linux 모드 (변경 불필요)

#### Mac:
1. [Docker Desktop for Mac](https://www.docker.com/products/docker-desktop/) 다운로드 및 설치
2. Docker Desktop 실행

#### 설치 확인:
```bash
docker version
```

## 설치 및 설정

### 1. 의존성 설치
```bash
npm install
```

### 2. TypeScript 빌드
```bash
npm run build
```

### 3. AWS CDK 부트스트랩
CDK를 처음 사용하는 리전에서는 부트스트랩이 필요합니다. 이 작업은 리전당 한 번만 수행하면 됩니다.

```bash
# 서울 리전(ap-northeast-2) 부트스트랩
cdk bootstrap aws://[YOUR-ACCOUNT-ID]/ap-northeast-2

# 예시: 본인의 AWS 계정 ID로 변경하세요
# cdk bootstrap aws://123456789012/ap-northeast-2
```

부트스트랩은 다음 리소스를 생성합니다:
- S3 버킷 (CDK 에셋 저장용)
- ECR 레포지토리 (Docker 이미지 저장용)
- IAM 역할들 (배포 및 실행 권한)

## 배포

### 1. 변경사항 미리보기 (선택사항)
```bash
cdk diff
```

### 2. 스택 배포
```bash
cdk deploy
```

배포 시 다음 작업이 수행됩니다:
1. TypeScript 코드를 JavaScript로 컴파일
2. Lambda 함수 코드를 번들링
3. Docker 이미지를 로컬에서 빌드
4. Docker 이미지를 ECR에 푸시
5. CloudFormation 스택 생성/업데이트

배포 시간: 약 5-10분 소요

### 3. 배포 확인
배포가 완료되면 다음 리소스가 생성됩니다:
- **S3 버킷**: 비디오 및 썸네일 저장
- **ECS 클러스터**: Fargate 작업 실행
- **Fargate 작업 정의**: FFMPEG 컨테이너 정의
- **Lambda 함수 2개**:
  - `OnNewVideoLambda`: 비디오 업로드 시 Fargate 작업 실행
  - `OnNewThumbnailLambda`: 썸네일 생성 완료 시 로깅
- **IAM 역할**: 필요한 권한 설정

## 사용 방법

### 1. S3 버킷 이름 확인
```bash
aws cloudformation describe-stacks \
  --stack-name VideoThumbnailerStack \
  --query "Stacks[0].Outputs[?OutputKey=='BucketName'].OutputValue" \
  --output text
```

### 2. 비디오 파일 업로드
파일명 형식: `{이름}_{타임스탬프}.mp4`
- 예: `cat_00-01.mp4` → 0분 1초 위치에서 썸네일 생성
- 예: `dog_00-30.mp4` → 0분 30초 위치에서 썸네일 생성
- 타임스탬프가 없으면 00:00 (시작) 위치에서 생성

```bash
# AWS CLI로 업로드
aws s3 cp cat_00-01.mp4 s3://[버킷이름]/cat_00-01.mp4

# 또는 AWS 콘솔에서 직접 업로드
```

### 3. 썸네일 확인
몇 분 후 동일한 버킷에 `cat.jpg` 파일이 생성됩니다.

```bash
# 썸네일 다운로드
aws s3 cp s3://[버킷이름]/cat.jpg ./cat.jpg
```

## 모니터링

### CloudWatch Logs 확인
```bash
# Lambda 로그 확인
aws logs tail /aws/lambda/VideoThumbnailerStack-OnNewVideoLambda --follow

# Fargate 작업 로그 확인
aws logs tail /ecs/ffmpeg --follow
```

### ECS 작업 상태 확인
```bash
aws ecs list-tasks --cluster VideoThumbnailerStack-Cluster
```

## 문제 해결

### Docker 관련 오류
**오류**: `docker: The term 'docker' is not recognized...`
- **해결**: Docker Desktop을 설치하고 실행하세요

**오류**: `image operating system "linux" cannot be used on this platform`
- **해결**: Docker Desktop에서 Linux 컨테이너 모드로 전환하세요

**오류**: `no matching manifest for linux/amd64`
- **해결**: Docker Desktop이 실행 중인지 확인하고 재시작하세요

### CDK Bootstrap 오류
**오류**: `SSM parameter /cdk-bootstrap/hnb659fds/version not found`
- **해결**: `cdk bootstrap` 명령어를 먼저 실행하세요

### Lambda 권한 오류
**오류**: `User is not authorized to perform: ecs:RunTask`
- **해결**: 스택을 다시 배포하여 IAM 권한이 올바르게 설정되도록 하세요

## 리소스 정리

모든 리소스를 삭제하려면:

```bash
cdk destroy
```

⚠️ **주의**: S3 버킷에 저장된 모든 파일이 삭제됩니다.

## 프로젝트 구조

```
├── bin/
│   └── video-thumbnailer.ts          # CDK 앱 진입점
├── lib/
│   └── video-thumbnailer-stack.ts    # 인프라 정의
├── lambda/
│   └── index.ts                      # Lambda 함수 핸들러
├── worker-docker-ffmpeg-thumb/
│   ├── Dockerfile                    # FFMPEG 컨테이너 이미지
│   └── ffmpeg-thumb.sh              # 썸네일 생성 스크립트
├── test/
│   └── video-thumbnailer.test.ts    # 단위 테스트
├── cdk.json                          # CDK 설정
├── package.json                      # 의존성 정의
└── tsconfig.json                     # TypeScript 설정
```

## 기술 스택

- **AWS CDK**: 인프라를 코드로 정의
- **AWS Fargate**: 서버리스 컨테이너 실행
- **AWS Lambda**: 이벤트 기반 함수 실행
- **Amazon S3**: 파일 저장
- **Amazon ECR**: Docker 이미지 저장
- **FFMPEG**: 비디오 처리
- **TypeScript**: 타입 안전성을 갖춘 개발

## CDK 유용한 명령어

* `npm run build`   - TypeScript를 JavaScript로 컴파일
* `npm run watch`   - 변경사항 감지 및 자동 컴파일
* `npm run test`    - Jest 단위 테스트 실행
* `cdk deploy`      - 스택을 AWS 계정/리전에 배포
* `cdk diff`        - 배포된 스택과 현재 상태 비교
* `cdk synth`       - CloudFormation 템플릿 생성
* `cdk destroy`     - 스택 삭제

## 비용

이 프로젝트는 다음 AWS 서비스를 사용하며 사용량에 따라 비용이 발생합니다:
- **S3**: 저장 용량 및 요청 수
- **Fargate**: 작업 실행 시간 (vCPU/메모리)
- **Lambda**: 요청 수 및 실행 시간
- **CloudWatch Logs**: 로그 저장 용량

AWS 프리 티어 범위 내에서 테스트 가능하지만, 대량 사용 시 비용이 발생할 수 있습니다.

## 라이선스

MIT License

## 보안 주의사항

### GitHub에 푸시하기 전 확인사항

이 프로젝트를 Git 저장소에 커밋하기 전에 다음 사항을 확인하세요:

1. **`.gitignore` 확인**: 민감한 파일이 제외되는지 확인
   - `cdk.context.json` - AWS 계정 및 네트워크 정보 포함
   - `.env` 파일 - 환경 변수 (있는 경우)
   - AWS 자격 증명 파일

2. **절대 커밋하면 안 되는 것들**:
   - AWS Access Key / Secret Key
   - `.pem` 또는 `.key` 파일
   - `cdk.context.json` (계정별로 자동 생성됨)

3. **실수로 커밋한 경우**:
   ```bash
   # Git 히스토리에서 완전히 제거
   git filter-branch --force --index-filter \
     "git rm --cached --ignore-unmatch cdk.context.json" \
     --prune-empty --tag-name-filter cat -- --all
   
   # 또는 최신 커밋만 수정
   git rm --cached cdk.context.json
   git commit --amend
   git push --force
   ```

4. **민감한 정보가 노출된 경우**:
   - AWS Access Key를 즉시 비활성화 및 재발급
   - AWS IAM 콘솔에서 자격 증명 교체

### 환경 변수 사용 (권장)

민감한 정보는 환경 변수로 관리하세요:

```bash
# .env 파일 (이 파일은 .gitignore에 포함됨)
AWS_ACCOUNT_ID=your-account-id
AWS_REGION=ap-northeast-2
```

스택에서 사용:
```typescript
env: { 
  account: process.env.AWS_ACCOUNT_ID || process.env.CDK_DEFAULT_ACCOUNT,
  region: process.env.AWS_REGION || 'ap-northeast-2'
}
```

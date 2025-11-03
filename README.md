# DZTW 그룹웨어

LDAP 인사 연동 기반의 엔터프라이즈 그룹웨어 시스템

## 주요 기능

- ✅ LDAP 기반 사용자 인증
- ✅ 조직도 자동 동기화
- ✅ 사용자 관리
- ✅ 부서 관리
- ✅ 장비 관리 (재고, 출고, 반납, 폐기)
- 🚧 전자결재 (개발 예정)
- 🚧 메신저기능 (개발 예정)
- 🚧 그외 기존 관리자기능(연차관리,조직관리..ETC ) (개발 예정)

## 기술 스택

### Backend
- Spring Boot 3.2.0
- Java 17
- PostgreSQL 16
- Redis 7
- OpenLDAP

### Frontend
- React 18
- TypeScript
- Vite
- Ant Design 5
- Zustand

## 빠른 시작

### 필수 요구사항

- Docker & Docker Compose
- Java 17+
- Node.js 18+

### 1. Docker 서비스 실행

```bash
# LDAP, PostgreSQL, Redis 시작
docker-compose up -d

# 서비스 확인
docker-compose ps
```

### 2. Backend 실행

```bash
cd backend

# Gradle로 빌드 및 실행
./gradlew bootRun
```

Backend API: http://localhost:8081/api

### 3. Frontend 실행

```bash
cd frontend

# 의존성 설치
npm install

# 개발 서버 실행
npm run dev
```

Frontend UI: http://localhost:3000

### 4. 로그인

주요 테스트 계정:
- **관리자**: `admin` / `admin123`
- **본부장**: `bluewish` / (비밀번호 설정 필요)
- **일반 직원**: `parkgod97` / (비밀번호 설정 필요)

> 비밀번호 설정 방법은 CLAUDE.md의 Test Accounts 섹션을 참고하세요.

## 외부 네트워크에서 접속하기

이 프로젝트는 **0.0.0.0**으로 바인딩되어 있어 같은 네트워크의 다른 기기에서도 접속 가능합니다.

### 빠른 시작 스크립트

```bash
# 서버 시작 및 접속 정보 확인
./start.sh

# 네트워크 상태 확인
./check-network.sh
```

### 접속 주소

서버 IP가 `192.168.1.247`인 경우:

- **Frontend**: `http://192.168.1.247:3000`
- **Backend API**: `http://192.168.1.247:8081/api`
- **LDAP Admin**: `http://192.168.1.247:8080`

같은 머신에서는 localhost로도 접속 가능:
- `http://localhost:3000`
- `http://localhost:8081/api`

### 방화벽 설정 (필요시)

Ubuntu/Debian (ufw 사용):
```bash
sudo ufw allow 3000/tcp
sudo ufw allow 8081/tcp
sudo ufw allow 8080/tcp
sudo ufw reload
```

CentOS/RHEL (firewalld 사용):
```bash
sudo firewall-cmd --permanent --add-port=3000/tcp
sudo firewall-cmd --permanent --add-port=8081/tcp
sudo firewall-cmd --permanent --add-port=8080/tcp
sudo firewall-cmd --reload
```

### 접속 테스트

```bash
# 서버 IP 확인
hostname -I

# Backend API 테스트
curl http://192.168.1.247:8081/api/auth/login \
  -X POST \
  -H 'Content-Type: application/json' \
  -d '{"username":"admin","password":"admin123"}'

# 포트 리스닝 확인
sudo netstat -tuln | grep -E '(3000|8081|8080)'
# 또는
sudo ss -tuln | grep -E '(3000|8081|8080)'
```

### 주요 설정 파일

외부 접속을 위한 설정:

1. **Backend** (`backend/src/main/resources/application.yml`):
   ```yaml
   server:
     address: 0.0.0.0  # 모든 네트워크 인터페이스에서 listen
     port: 8081
   ```

2. **Frontend** (`frontend/vite.config.ts`):
   ```typescript
   server: {
     host: '0.0.0.0',  // 모든 네트워크 인터페이스에서 listen
     port: 3000,
   }
   ```

3. **CORS** (`SecurityConfig.java`):
   - `http://localhost:3000`
   - `http://192.168.1.247:3000`
   - 필요시 추가 도메인 허용

## LDAP 관리

phpLDAPadmin을 통해 LDAP 서버를 관리할 수 있습니다.

- URL: http://localhost:8080
- Login DN: `cn=admin,dc=dztw,dc=com`
- Password: `admin`

## 프로젝트 구조

```
dztw-groupware/
├── backend/                # Spring Boot 애플리케이션
│   ├── src/
│   │   └── main/
│   │       ├── java/com/dztw/groupware/
│   │       │   ├── auth/          # 인증
│   │       │   ├── user/          # 사용자
│   │       │   ├── department/    # 부서
│   │       │   ├── equipment/     # 장비 관리
│   │       │   ├── ldap/          # LDAP 동기화
│   │       │   ├── security/      # Security 설정
│   │       │   └── config/        # 설정
│   │       └── resources/
│   │           └── application.yml
│   └── build.gradle
├── frontend/               # React 애플리케이션
│   ├── src/
│   │   ├── components/    # 컴포넌트
│   │   ├── pages/         # 페이지
│   │   ├── services/      # API 서비스
│   │   ├── store/         # 상태 관리
│   │   └── types/         # TypeScript 타입
│   └── package.json
├── docker/                # Docker 설정
│   └── ldap/
│       └── ldif/          # LDAP 초기 데이터
└── docker-compose.yml     # Docker Compose 설정
```

## 개발 가이드

### Backend 빌드

```bash
cd backend

# 빌드
./gradlew build

# 테스트
./gradlew test

# 클린 빌드
./gradlew clean build
```

### Frontend 빌드

```bash
cd frontend

# 개발 서버
npm run dev

# 프로덕션 빌드
npm run build

# 린트
npm run lint

# 프리뷰
npm run preview
```

### Docker 관리

```bash
# 서비스 시작
docker-compose up -d

# 서비스 중지
docker-compose down

# 로그 확인
docker-compose logs -f [service-name]

# 특정 서비스 재시작
docker-compose restart [service-name]
```

## LDAP 동기화

LDAP 서버의 조직도와 사용자 정보는 자동으로 동기화됩니다.

- **스케줄**: 매일 새벽 2시 (기본값)
- **설정 위치**: `backend/src/main/resources/application.yml`
- **설정 키**: `app.ldap.sync.cron`

동기화 내용:
1. 부서 정보 (`ou=departments`)
2. 사용자 정보 (`ou=users`)
3. 권한 그룹 (`ou=groups`)

## API 문서

### 인증
- `POST /api/auth/login` - 로그인

### 사용자
- `GET /api/users` - 전체 사용자 조회 (관리자, 부서장)
- `GET /api/users/{id}` - 사용자 상세 조회
- `GET /api/users/me` - 내 정보 조회

### 부서
- `GET /api/departments` - 전체 부서 조회
- `GET /api/departments/{id}` - 부서 상세 조회
- `GET /api/departments/root` - 최상위 부서 조회

### 장비 관리
- `GET /api/equipments` - 전체 장비 조회
- `GET /api/equipments/stock` - 재고 장비 조회
- `GET /api/equipments/issued` - 출고 장비 조회
- `GET /api/equipments/disposed` - 폐기 장비 조회
- `POST /api/equipments` - 장비 등록 (관리자, 부서장)
- `POST /api/equipments/{id}/issue` - 장비 출고 (관리자, 부서장)
- `POST /api/equipments/{id}/return` - 장비 반납 (관리자, 부서장)
- `POST /api/equipments/{id}/dispose` - 장비 폐기 (관리자, 부서장)

## 환경 설정

### Backend (`application.yml`)

주요 설정:
- 데이터베이스 연결 정보
- LDAP 서버 설정
- JWT 비밀키 및 만료 시간
- LDAP 동기화 스케줄

### Frontend (`vite.config.ts`)

주요 설정:
- API 프록시 설정 (`/api` → `http://localhost:8081`)
- Path alias (`@` → `src/`)
- 개발 서버 포트 (3000)

## 보안

- JWT 토큰 기반 인증
- LDAP 서버를 통한 비밀번호 인증
- 비밀번호는 저장하지 않음
- Role 기반 접근 제어 (RBAC)
- CORS 설정 (localhost 허용)

## 문제 해결

### LDAP 연결 실패
1. Docker 컨테이너가 실행 중인지 확인: `docker-compose ps`
2. LDAP 서버 로그 확인: `docker-compose logs openldap`
3. LDAP 서버 재시작: `docker-compose restart openldap`

### 데이터베이스 연결 실패
1. PostgreSQL 컨테이너 확인: `docker-compose ps postgres`
2. 데이터베이스 로그 확인: `docker-compose logs postgres`

### 프론트엔드 API 호출 실패
1. Backend가 실행 중인지 확인
2. 브라우저 콘솔에서 네트워크 탭 확인
3. Vite 프록시 설정 확인 (`vite.config.ts`)


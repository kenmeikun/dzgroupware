# 프로젝트 개발 명령어 모음

이 문서는 DZTW 그룹웨어 프로젝트 개발 중 사용한 주요 명령어들을 정리한 것입니다.

## 목차
- [Docker 관리](#docker-관리)
- [Backend 개발](#backend-개발)
- [Frontend 개발](#frontend-개발)
- [데이터베이스 작업](#데이터베이스-작업)
- [프로세스 관리](#프로세스-관리)
- [Git 작업](#git-작업)
- [파일 검색 및 조회](#파일-검색-및-조회)

---

## Docker 관리

### Docker Compose 기본 명령어

```bash
# 모든 서비스 시작 (백그라운드)
docker-compose up -d

# 특정 서비스만 시작
docker-compose up -d postgres
docker-compose up -d openldap
docker-compose up -d redis

# 서비스 상태 확인
docker-compose ps

# 로그 확인 (실시간)
docker-compose logs -f

# 특정 서비스 로그만 확인
docker-compose logs -f postgres
docker-compose logs -f openldap

# 서비스 중지
docker-compose down

# 서비스 재시작
docker-compose restart postgres
```

**결과 예시:**
```
[+] Running 4/4
 ✔ Network dztw-groupware_default  Created
 ✔ Container dztw-postgres          Started
 ✔ Container dztw-ldap             Started
 ✔ Container dztw-redis            Started
```

### Docker 컨테이너 직접 조작

```bash
# 실행 중인 컨테이너 목록
docker ps

# 컨테이너 접속
docker exec -it dztw-postgres bash
docker exec -it dztw-ldap bash

# PostgreSQL 접속
docker exec -it dztw-postgres psql -U groupware -d groupware

# LDAP 비밀번호 설정
docker exec dztw-ldap ldappasswd -H ldap://localhost \
  -D "cn=admin,dc=dztw,dc=com" -w admin \
  -s "pass1234" "uid=parkgod97,ou=users,dc=dztw,dc=com"

# LDAP 사용자 검색
docker exec -it dztw-ldap ldapsearch -x \
  -b "ou=users,dc=dztw,dc=com" uid=parkgod97
```

**결과 예시:**
```
# extended LDIF
dn: uid=parkgod97,ou=users,dc=dztw,dc=com
objectClass: inetOrgPerson
objectClass: posixAccount
uid: parkgod97
cn: 박현명
sn: 박
employeeNumber: 4
```

---

## Backend 개발

### Gradle 빌드 및 실행

```bash
# 프로젝트 디렉토리 이동
cd /app/dztw-groupware/backend

# 빌드 (테스트 포함)
./gradlew build

# 빌드 (테스트 제외)
./gradlew build -x test

# 클린 빌드
./gradlew clean build

# 애플리케이션 실행
./gradlew bootRun

# 백그라운드 실행
nohup ./gradlew bootRun > backend.log 2>&1 &

# 의존성 확인
./gradlew dependencies

# 프로젝트 정보 확인
./gradlew projects
```

**빌드 성공 메시지:**
```
BUILD SUCCESSFUL in 8s
5 actionable tasks: 5 executed
```

**실행 결과:**
```
  .   ____          _            __ _ _
 /\\ / ___'_ __ _ _(_)_ __  __ _ \ \ \ \
( ( )\___ | '_ | '_| | '_ \/ _` | \ \ \ \
 \\/  ___)| |_)| | | | | || (_| |  ) ) ) )
  '  |____| .__|_| |_|_| |_\__, | / / / /
 =========|_|==============|___/=/_/_/_/
 :: Spring Boot ::                (v3.2.0)

2025-10-29T07:49:41.534Z  INFO 94540 --- Starting GroupwareApplication
2025-10-29T07:49:52.537Z  INFO 94540 --- Tomcat started on port 8081 (http)
2025-10-29T07:49:52.555Z  INFO 94540 --- Started GroupwareApplication in 11.763 seconds
```

### 컴파일 및 빌드 정보

```bash
# Java 버전 확인
java -version

# Gradle 버전 확인
./gradlew -v
```

**결과:**
```
Java version: 17.0.16
Gradle 8.5
```

---

## Frontend 개발

### NPM 명령어

```bash
# 프로젝트 디렉토리 이동
cd /app/dztw-groupware/frontend

# 의존성 설치
npm install

# 개발 서버 실행
npm run dev

# 프로덕션 빌드
npm run build

# 린트 실행
npm run lint

# 린트 자동 수정
npm run lint -- --fix

# 프리뷰 서버 실행
npm run preview
```

**개발 서버 시작 메시지:**
```
VITE v5.0.8  ready in 423 ms

➜  Local:   http://localhost:3000/
➜  Network: http://192.168.1.247:3000/
➜  press h + enter to show help
```

---

## 데이터베이스 작업

### PostgreSQL 직접 조작

```bash
# PostgreSQL 접속
docker exec -it dztw-postgres psql -U groupware -d groupware

# 테이블 목록 조회
\dt

# 테이블 구조 확인
\d equipments
\d equipment_history
\d users

# 데이터 조회
SELECT * FROM equipments LIMIT 10;
SELECT * FROM equipment_history ORDER BY created_at DESC LIMIT 10;

# 장비 개수 확인
SELECT status, COUNT(*) FROM equipments GROUP BY status;

# PostgreSQL 종료
\q
```

**결과 예시:**
```
 status   | count
----------+-------
 STOCK    |   235
 DISPOSED |    83
(2 rows)
```

### 데이터 마이그레이션

```bash
# Python 마이그레이션 스크립트 실행
cd /app/dztw-groupware/backend
python3 migrate_equipment.py

# 또는
python migrate_equipment.py
```

**마이그레이션 결과:**
```
Successfully read file with cp949 encoding
Found 318 equipment records
Processed 50 equipment...
Processed 100 equipment...
Processed 150 equipment...
Processed 200 equipment...
Processed 250 equipment...
Processed 300 equipment...

=== Migration Complete ===
Equipment inserted: 318
History records inserted: 83
Skipped: 0
```

### 데이터베이스 백업 및 복원

```bash
# 데이터베이스 백업
docker exec dztw-postgres pg_dump -U groupware groupware > backup_$(date +%Y%m%d).sql

# 특정 테이블만 백업
docker exec dztw-postgres pg_dump -U groupware -t equipments groupware > equipments_backup.sql

# 데이터베이스 복원
docker exec -i dztw-postgres psql -U groupware groupware < backup.sql
```

---

## 프로세스 관리

### 포트 사용 확인 및 프로세스 종료

```bash
# 포트 사용 확인
netstat -tuln | grep 8081
ss -tuln | grep 8081

# 특정 포트를 사용하는 프로세스 찾기
lsof -ti:8081

# 포트를 사용하는 프로세스 종료
lsof -ti:8081 | xargs kill -9

# 또는 fuser 사용
fuser -k 8081/tcp

# Java 프로세스 확인
ps aux | grep java

# Gradle 프로세스 확인
ps aux | grep gradle

# 프로세스 ID로 종료
kill -9 [PID]

# 프로세스 이름으로 종료
pkill -f "gradlew bootRun"
```

### 백그라운드 프로세스 관리

```bash
# 백그라운드로 실행
./gradlew bootRun &

# 실행 중인 백그라운드 작업 확인
jobs

# 백그라운드 프로세스를 포어그라운드로 가져오기
fg %1

# nohup으로 실행 (터미널 종료 후에도 계속 실행)
nohup ./gradlew bootRun > backend.log 2>&1 &

# 로그 실시간 확인
tail -f backend.log
```

---

## Git 작업

### 기본 Git 명령어

```bash
# 상태 확인
git status

# 변경사항 확인
git diff

# 특정 파일 diff
git diff backend/src/main/java/com/dztw/groupware/equipment/

# 변경된 파일 스테이징
git add .
git add backend/src/
git add CHANGELOG.md

# 커밋
git commit -m "feat: 장비 관리 시스템 구현"
git commit -m "docs: PostgreSQL 마이그레이션 반영"

# 커밋 히스토리 확인
git log --oneline
git log --graph --oneline --all

# 브랜치 확인
git branch
git branch -a

# 원격 저장소 확인
git remote -v

# Push
git push origin main
```

### .gitignore 확인

```bash
# .gitignore 파일 확인
cat .gitignore

# 무시되는 파일 확인
git status --ignored
```

---

## 파일 검색 및 조회

### 파일 찾기

```bash
# 특정 이름의 파일 찾기
find /app/dztw-groupware -name "*.md" -type f

# node_modules 제외하고 찾기
find /app/dztw-groupware -name "*.md" -not -path "*/node_modules/*"

# 최근 수정된 파일 찾기
find /app/dztw-groupware -name "*.java" -mtime -1

# 특정 크기 이상의 파일 찾기
find /app/dztw-groupware -size +10M
```

### 코드 검색 (grep)

```bash
# 특정 문자열 검색
grep -r "MySQL" /app/dztw-groupware --include="*.md"
grep -r "PostgreSQL" /app/dztw-groupware --include="*.md"

# 대소문자 무시 검색
grep -ri "equipment" /app/dztw-groupware/backend/src

# 줄 번호 포함 검색
grep -rn "EquipmentService" /app/dztw-groupware/backend

# 특정 확장자만 검색
grep -r --include="*.java" "EntityManager" /app/dztw-groupware/backend
```

### 파일 내용 확인

```bash
# 파일 전체 내용 보기
cat README.md
cat CHANGELOG.md

# 앞부분만 보기
head -n 20 README.md

# 뒷부분만 보기
tail -n 20 README.md

# 실시간 로그 확인
tail -f backend.log

# 페이지 단위로 보기
less README.md
more README.md
```

---

## 네트워크 및 API 테스트

### API 테스트 (curl)

```bash
# 로그인 테스트
curl -X POST http://localhost:8081/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'

# 장비 목록 조회
curl -X GET http://localhost:8081/api/equipments/stock \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"

# 장비 등록
curl -X POST http://localhost:8081/api/equipments \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -H "Content-Type: application/json" \
  -d '{
    "category": "DESKTOP",
    "manufacturer": "삼성",
    "modelName": "SSD 500GB",
    "purchaser": "홍길동",
    "purchaseDate": "2025-10-29"
  }'
```

**응답 예시:**
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzM4NCJ9...",
    "username": "admin",
    "name": "관리자",
    "role": "ADMIN"
  }
}
```

### 포트 및 서비스 확인

```bash
# 열린 포트 확인
netstat -tuln | grep LISTEN
ss -tuln | grep LISTEN

# 특정 포트 확인
netstat -tuln | grep -E "(3000|8081|8080|5432)"

# 서비스 상태 확인
systemctl status postgresql
systemctl status docker
```

---

## 유용한 팁

### 디스크 사용량 확인

```bash
# 전체 디스크 사용량
df -h

# 디렉토리별 사용량
du -sh /app/dztw-groupware/*
du -sh /app/dztw-groupware/backend/build

# 큰 파일 찾기
du -ah /app/dztw-groupware | sort -rh | head -n 20
```

### 시스템 리소스 확인

```bash
# 메모리 사용량
free -h

# CPU 사용량
top
htop

# 실행 중인 Java 프로세스 메모리 사용량
ps aux | grep java | awk '{print $2, $4, $6, $11}'
```

### 로그 파일 관리

```bash
# 로그 파일 크기 확인
ls -lh *.log

# 로그 파일 압축
gzip backend.log

# 오래된 로그 파일 삭제
find . -name "*.log" -mtime +7 -delete

# 로그에서 에러만 필터링
grep -i error backend.log
grep -i exception backend.log
```

---

## 문제 해결 명령어

### 캐시 정리

```bash
# Gradle 캐시 정리
./gradlew clean

# NPM 캐시 정리
npm cache clean --force

# Docker 캐시 정리
docker system prune -a
```

### 의존성 문제 해결

```bash
# Gradle 의존성 재설치
./gradlew --refresh-dependencies build

# NPM 의존성 재설치
rm -rf node_modules package-lock.json
npm install
```

### 데이터베이스 연결 문제

```bash
# PostgreSQL 연결 테스트
docker exec dztw-postgres pg_isready -U groupware

# PostgreSQL 재시작
docker-compose restart postgres

# 로그 확인
docker-compose logs postgres | tail -n 50
```

---

## 자주 사용하는 명령어 조합

### 프로젝트 완전 재시작

```bash
# 1. 모든 Docker 컨테이너 중지
docker-compose down

# 2. Backend 프로세스 종료
pkill -f "gradlew bootRun"

# 3. 포트 확인 및 정리
lsof -ti:8081 | xargs kill -9
lsof -ti:3000 | xargs kill -9

# 4. Docker 컨테이너 시작
docker-compose up -d

# 5. Backend 빌드 및 실행
cd backend && ./gradlew clean build && ./gradlew bootRun &

# 6. Frontend 실행
cd frontend && npm run dev
```

### 빠른 개발 환경 설정

```bash
# 1. Git pull
git pull origin main

# 2. Docker 시작
docker-compose up -d

# 3. Backend와 Frontend 동시 실행
cd backend && ./gradlew bootRun &
cd frontend && npm run dev &

# 4. 로그 확인
tail -f backend/logs/spring.log
```

---

**작성일**: 2025-10-29
**버전**: 1.0

# 인증 시스템 설명서

DZTW 그룹웨어의 인증 시스템은 **LDAP 인증**과 **JWT 토큰 기반 인증**을 결합한 하이브리드 방식입니다.

---

## 📋 목차

1. [시스템 구조](#시스템-구조)
2. [LDAP란?](#ldap란)
3. [로그인 프로세스](#로그인-프로세스)
4. [JWT 토큰 인증](#jwt-토큰-인증)
5. [비밀번호 저장 위치](#비밀번호-저장-위치)
6. [테스트 계정](#테스트-계정)

---

## 🏗️ 시스템 구조

```
┌─────────────┐      ┌──────────────┐      ┌──────────────┐
│   Frontend  │ ───> │   Backend    │ ───> │  LDAP Server │
│   (React)   │ <─── │ (Spring Boot)│ <─── │  (OpenLDAP)  │
└─────────────┘      └──────────────┘      └──────────────┘
                            │
                            ▼
                     ┌──────────────┐
                     │   Database   │
                     │ (PostgreSQL) │
                     └──────────────┘
```

### 구성 요소

1. **Frontend (React)**: 사용자 로그인 UI 제공
2. **Backend (Spring Boot)**: 인증 로직 처리, API 제공
3. **LDAP Server (OpenLDAP)**: 사용자 인증 및 계정 정보 저장
4. **Database (PostgreSQL)**: 사용자 정보 동기화 및 애플리케이션 데이터 저장

---

## 🔐 LDAP란?

### LDAP (Lightweight Directory Access Protocol)

- **디렉토리 서비스**를 위한 표준 프로토콜
- 사용자 계정, 조직 구조, 권한 등을 **중앙 집중식**으로 관리
- 기업 환경에서 **통합 인증 시스템** (Single Sign-On)으로 널리 사용

### 왜 LDAP를 사용하는가?

✅ **중앙화된 계정 관리**: 한 곳에서 모든 사용자 계정 관리
✅ **보안 강화**: 비밀번호를 애플리케이션 DB에 저장하지 않음
✅ **조직도 관리**: 부서, 직급 등 계층 구조 표현에 최적화
✅ **표준 프로토콜**: 다양한 시스템과 통합 가능

### LDAP 데이터 구조

```
dc=dztw,dc=com (도메인 루트)
├── ou=users (사용자 그룹)
│   ├── uid=admin (관리자)
│   ├── uid=kim (김철수)
│   ├── uid=park (박영희)
│   └── uid=lee (이민준)
├── ou=groups (권한 그룹)
│   ├── cn=admin (관리자 그룹)
│   ├── cn=manager (부서장 그룹)
│   └── cn=employee (사원 그룹)
└── ou=departments (부서)
    ├── ou=더존테크윌
    ├── ou=서비스개발본부
    └── ou=서비스기획실
```

---

## 🔑 로그인 프로세스

### 전체 흐름도

```
[1] 사용자가 아이디/비밀번호 입력
      ↓
[2] Frontend → Backend로 로그인 요청
      POST /api/auth/login
      { username: "kim", password: "pass1234" }
      ↓
[3] Backend → LDAP 서버에 인증 요청
      ldapTemplate.authenticate("ou=users", "uid=kim", "pass1234")
      ↓
[4] LDAP 서버가 비밀번호 검증
      ✓ 성공: true 반환
      ✗ 실패: false 반환 → BadCredentialsException 발생
      ↓
[5] Backend → PostgreSQL에서 사용자 정보 조회
      SELECT * FROM users WHERE username = 'parkgod97'
      ↓
[6] Backend → JWT 토큰 생성
      토큰에 포함: username, role (권한)
      유효기간: 24시간
      ↓
[7] Backend → Frontend로 응답
      { token: "eyJhbGc...", username: "kim", name: "김철수", role: "MANAGER" }
      ↓
[8] Frontend → 토큰 저장 (LocalStorage)
      이후 모든 API 요청 시 헤더에 토큰 포함
      Authorization: Bearer eyJhbGc...
```

### 코드 구현

#### Backend: AuthService.java

```java
public LoginResponse login(LoginRequest request) {
    // 1. LDAP 인증
    if (!authenticateWithLdap(request.getUsername(), request.getPassword())) {
        throw new BadCredentialsException("Invalid username or password");
    }

    // 2. DB에서 사용자 정보 조회
    User user = userRepository.findByUsername(request.getUsername())
            .orElseThrow(() -> new BadCredentialsException("User not found"));

    // 3. JWT 토큰 생성
    String token = jwtTokenProvider.generateToken(authentication);

    return LoginResponse.builder()
            .token(token)
            .username(user.getUsername())
            .name(user.getName())
            .role(user.getRole().name())
            .build();
}

private boolean authenticateWithLdap(String username, String password) {
    EqualsFilter filter = new EqualsFilter("uid", username);
    return ldapTemplate.authenticate("ou=users", filter.encode(), password);
}
```

---

## 🎫 JWT 토큰 인증

### JWT (JSON Web Token)란?

- **상태 비저장(Stateless)** 방식의 인증 토큰
- 서버가 세션을 저장하지 않아도 사용자를 식별 가능
- 토큰 자체에 사용자 정보가 포함됨 (암호화됨)

### JWT 구조

```
eyJhbGciOiJIUzM4NCJ9.eyJzdWIiOiJraW0iLCJhdXRob3JpdGllcyI6IlJPTEVfTUFOQUdFUiIsImlhdCI6MTc2MTE5NDM5NywiZXhwIjoxNzYxMjgwNzk3fQ.-dd_wdNU8hMWzpvIqKiRJ7QGGi3mRnjb8jFjaWIB6TipyAVZCIDcckPU12qgid25

[Header].[Payload].[Signature]
```

#### Header (헤더)
```json
{
  "alg": "HS384"  // 암호화 알고리즘
}
```

#### Payload (페이로드 - 실제 데이터)
```json
{
  "sub": "kim",                    // 사용자 아이디
  "authorities": "ROLE_MANAGER",   // 권한
  "iat": 1761194397,               // 발급 시간 (issued at)
  "exp": 1761280797                // 만료 시간 (expiration)
}
```

#### Signature (서명)
- Header + Payload + Secret Key를 암호화한 값
- 토큰 위변조 방지

### JWT 인증 흐름

```
사용자 요청 (Header에 토큰 포함)
      ↓
JwtAuthenticationFilter (Spring Security Filter)
      ↓
토큰 검증 (서명 확인, 만료 시간 확인)
      ✓ 유효함 → SecurityContext에 인증 정보 저장
      ✗ 무효함 → 401 Unauthorized 응답
      ↓
Controller 메서드 실행
      @PreAuthorize("hasRole('ADMIN')") ← 권한 검증
```

### 코드 구현

#### JwtAuthenticationFilter.java

```java
protected void doFilterInternal(HttpServletRequest request,
                                HttpServletResponse response,
                                FilterChain filterChain) {
    // 1. 요청 헤더에서 토큰 추출
    String token = resolveToken(request);

    // 2. 토큰 유효성 검증
    if (token != null && jwtTokenProvider.validateToken(token)) {
        // 3. 토큰에서 인증 정보 추출
        Authentication authentication = jwtTokenProvider.getAuthentication(token);

        // 4. SecurityContext에 인증 정보 저장
        SecurityContextHolder.getContext().setAuthentication(authentication);
    }

    filterChain.doFilter(request, response);
}
```

---

## 🗄️ 비밀번호 저장 위치

### ❌ PostgreSQL 데이터베이스

- `users` 테이블에는 **비밀번호 필드가 없습니다**
- 사용자 정보만 저장 (이름, 부서, 직급, 권한 등)

### ✅ LDAP 서버

- **모든 비밀번호는 LDAP에만 저장**
- SSHA (Salted SHA) 방식으로 암호화되어 저장
- 예시: `{SSHA}5VoTUg8TczMqKdPH7qJK0p...`

### 왜 이렇게 설계했는가?

1. **보안 강화**: 애플리케이션 DB 해킹 시에도 비밀번호는 안전
2. **중앙 관리**: 여러 시스템에서 동일한 계정 사용 (SSO)
3. **책임 분리**: 인증은 LDAP, 애플리케이션 데이터는 DB

---

## 🔄 LDAP ↔ Database 동기화

### LDAP에서 DB로 동기화

사용자 정보는 LDAP이 **원본(Source of Truth)**이고, DB는 **캐시** 역할을 합니다.

#### 동기화 시점

1. **자동 동기화**: 매일 오전 2시 (스케줄러)
2. **수동 동기화**: 관리자가 API 호출
   ```bash
   POST /api/ldap/sync (관리자 권한 필요)
   ```

#### 동기화 항목

- ✅ 사용자 정보 (이름, 사번, 직급 등)
- ✅ 부서 정보
- ✅ 권한 (LDAP 그룹 → 애플리케이션 Role)
- ❌ 비밀번호 (LDAP에만 존재)

---

## 👥 테스트 계정

### 관리자 계정

| 항목 | 값 |
|------|-----|
| 아이디 | `admin` |
| 비밀번호 | `admin123` |
| 이름 | 관리자 |
| 권한 | ADMIN |
| 사번 | 0 |

### 일반 사용자 계정

| 아이디 | 비밀번호 | 이름 | 권한 | 직급 | 사번 |
|--------|----------|------|------|------|------|
| `bluewish` | (설정 필요) | 이재무 | MANAGER | 본부장 | 1 |
| `yg.kim` | (설정 필요) | 김여겸 | EMPLOYEE | 책임 | 2 |
| `youngho.seong` | (설정 필요) | 성영호 | EMPLOYEE | 차장 | 3 |
| `parkgod97` | (설정 필요) | 박현명 | EMPLOYEE | 연구원 | 4 |

### 비밀번호 설정 방법

```bash
# LDAP에 사용자 비밀번호 설정
docker exec dztw-ldap ldappasswd -H ldap://localhost \
  -D "cn=admin,dc=dztw,dc=com" -w admin \
  -s "새비밀번호" "uid=사용자명,ou=users,dc=dztw,dc=com"

# 예시: parkgod97 사용자의 비밀번호를 pass1234로 설정
docker exec dztw-ldap ldappasswd -H ldap://localhost \
  -D "cn=admin,dc=dztw,dc=com" -w admin \
  -s "pass1234" "uid=parkgod97,ou=users,dc=dztw,dc=com"
```

---

## 🛡️ 보안 고려사항

### 1. 비밀번호 정책
- LDAP에서 SSHA 암호화로 저장
- 평문으로 DB에 저장하지 않음
- 전송 시 HTTPS 사용 권장

### 2. JWT 토큰 보안
- Secret Key는 환경 변수로 관리
- 유효기간: 24시간 (application.yml에서 설정)
- Refresh Token은 미구현 (향후 추가 고려)

### 3. API 권한 관리
- `@PreAuthorize` 어노테이션으로 메서드 레벨 권한 제어
- 예시:
  ```java
  @PreAuthorize("hasRole('ADMIN')")  // 관리자만 접근 가능

  @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")  // 관리자 or 부서장
  ```

### 4. CORS 설정
- 허용된 Origin에서만 API 호출 가능
- 설정 파일: `SecurityConfig.java`

---

## 🚨 트러블슈팅

### 문제: 로그인 실패 - "Invalid username or password"

**원인**:
1. LDAP에 사용자가 없음
2. 비밀번호가 잘못됨
3. LDAP 서버 연결 실패

**해결**:
```bash
# 1. LDAP에 사용자가 있는지 확인
docker exec -i dztw-ldap ldapsearch -x -b "ou=users,dc=dztw,dc=com" uid=kim

# 2. 비밀번호 재설정
docker exec -i dztw-ldap ldappasswd -x -D "cn=admin,dc=dztw,dc=com" \
  -w admin -s pass1234 "uid=kim,ou=users,dc=dztw,dc=com"

# 3. LDAP 서버 상태 확인
docker ps | grep ldap
```

### 문제: 로그인 성공했으나 "User not found in database"

**원인**: LDAP에는 있지만 DB에 동기화 안 됨

**해결**:
```bash
# LDAP 동기화 실행 (관리자 토큰 필요)
curl -X POST http://localhost:8081/api/ldap/sync \
  -H "Authorization: Bearer {ADMIN_TOKEN}"
```

### 문제: 토큰 만료 - 401 Unauthorized

**원인**: JWT 토큰이 24시간 경과하여 만료됨

**해결**: 로그아웃 후 다시 로그인

---

## 📚 참고 자료

- [Spring LDAP 공식 문서](https://spring.io/projects/spring-ldap)
- [JWT 공식 사이트](https://jwt.io/)
- [OpenLDAP 문서](https://www.openldap.org/doc/)

---

**작성일**: 2025-10-23
**최종 수정일**: 2025-10-29
**버전**: 1.1 (PostgreSQL 마이그레이션 반영)

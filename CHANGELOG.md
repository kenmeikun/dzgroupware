# 작업 내역 (Changelog)

## 2025-10-29

### 데이터베이스 마이그레이션: MySQL → PostgreSQL

- MySQL 8.0에서 PostgreSQL 16으로 데이터베이스 전환
- `docker-compose.yml` 업데이트: postgres 16, postgres:16-alpine 이미지 사용
- `application.yml` 업데이트: PostgreSQL dialect 및 드라이버 설정
- `build.gradle` 업데이트: PostgreSQL JDBC 드라이버 의존성 추가

#### 변경된 설정

**Docker Compose:**
```yaml
postgres:
  image: postgres:16-alpine
  environment:
    POSTGRES_DB: groupware
    POSTGRES_USER: groupware
    POSTGRES_PASSWORD: groupware123
  ports:
    - "5432:5432"
```

**Application Properties:**
```yaml
spring:
  datasource:
    url: jdbc:postgresql://localhost:5432/groupware
    username: groupware
    password: groupware123
    driver-class-name: org.postgresql.Driver
  jpa:
    database-platform: org.hibernate.dialect.PostgreSQLDialect
```

### 장비 관리 시스템 구현

완전한 장비 관리 기능을 추가했습니다.

#### Backend (Spring Boot)

**Entity:**
- `Equipment`: 장비 정보 (장비번호, 분류, 제조사, 모델명, 구매자, 구매일, 상태, 현재 사용자, 메모)
- `EquipmentHistory`: 장비 이력 (출고, 반납, 폐기 기록)
- `EquipmentStatus`: STOCK(재고), ISSUED(출고), DISPOSED(폐기)
- `EquipmentCategory`: DESKTOP, MONITOR, NOTEBOOK, PROJECTOR, PHONE, PRINTER, USB_HUB, ETC
- `ActionType`: ISSUE(출고), RETURN(반납), DISPOSE(폐기)

**API Endpoints:**
- `GET /api/equipments` - 전체 장비 조회
- `GET /api/equipments/stock` - 재고 장비 조회
- `GET /api/equipments/issued` - 출고 장비 조회
- `GET /api/equipments/disposed` - 폐기 장비 조회
- `POST /api/equipments` - 장비 등록 (관리자/부서장)
- `PUT /api/equipments/{id}` - 장비 수정 (관리자/부서장)
- `DELETE /api/equipments/{id}` - 장비 삭제 (관리자/부서장)
- `POST /api/equipments/{id}/issue` - 장비 출고 (관리자/부서장)
- `POST /api/equipments/{id}/return` - 장비 반납 (관리자/부서장)
- `POST /api/equipments/{id}/dispose` - 장비 폐기 (관리자/부서장)
- `POST /api/equipments/bulk-issue` - 일괄 출고 (관리자/부서장)
- `POST /api/equipments/bulk-return` - 일괄 반납 (관리자/부서장)

**주요 기능:**
- 장비번호 자동 생성 (예: DT-00001, MO-00002)
- 장비 상태 추적 (재고 → 출고 → 반납/폐기)
- 장비 이력 자동 기록
- 일괄 출고/반납 지원
- 권한 기반 접근 제어 (관리자/부서장만 수정 가능)

#### Frontend (React)

**페이지:**
- `EquipmentStockPage`: 재고 현황 (장비 등록, 출고, 폐기)
- `EquipmentIssuedPage`: 출고 현황 (반납, 일괄 반납)
- `EquipmentDisposedPage`: 폐기 현황

**주요 기능:**
- 실시간 검색 및 필터링
  - 재고 현황: 분류 필터 + 장비번호/구매자 검색
  - 출고 현황: 분류 필터 + 장비번호/이용자 검색 + 출고날짜 범위 검색
  - 폐기 현황: 분류 필터 + 장비번호/구매자 검색
- 날짜 정렬 기능 (오름차순/내림차순)
- 일괄 선택 및 일괄 반납 지원
- 장비 출고 시 출고 날짜 자동 표시

### Oracle 데이터 마이그레이션

Oracle 덤프 파일(items.sql)에서 PostgreSQL로 장비 데이터 마이그레이션:

**마이그레이션 스크립트:** `backend/migrate_equipment.py`

**데이터 매핑:**
- `ITEM_NO` → `equipment_number`
- `SORT` → `category` (dt→DESKTOP, mo→MONITOR, no→NOTEBOOK, etc)
- `MAKER` → `manufacturer`
- `MODEL` → `model_name`
- `BUYER` → `purchaser`
- `P_DATE` → `purchase_date`
- `MEMO` → `memo`
- `DISCARD=1` → status=DISPOSED + 폐기 이력 생성
- `DISCARD=0` → status=STOCK

**마이그레이션 결과:**
- 318개 장비 데이터 이관
- 83개 폐기 이력 생성
- 한글 인코딩 문제 해결 (CP949)

### 기술적 개선 사항

#### 출고 날짜 표시 문제 해결

**문제:** 장비 출고 시 출고 날짜가 표시되지 않는 문제

**원인:** JPA 트랜잭션 내에서 이력 저장 후 즉시 조회 시, flush가 되지 않아 데이터 조회 실패

**해결:**
```java
@Service
@RequiredArgsConstructor
public class EquipmentService {
    private final EntityManager entityManager;

    @Transactional
    public EquipmentResponse issueEquipment(Long equipmentId, EquipmentIssueRequest request) {
        // ... 이력 저장 ...
        equipmentHistoryRepository.save(history);

        // flush to ensure history is persisted before querying
        entityManager.flush();

        // ... convertToDto 호출 ...
    }
}
```

#### 날짜 정렬 기능 추가

모든 장비 페이지에 날짜 컬럼 정렬 기능 추가:
- 재고 현황: 구입날짜 정렬 (기본: 최신순)
- 출고 현황: 출고 날짜 정렬 (기본: 최신순)
- 폐기 현황: 구입날짜, 폐기일 정렬 (기본: 폐기일 최신순)

```typescript
{
  title: '출고 날짜',
  dataIndex: 'issueDate',
  key: 'issueDate',
  width: 120,
  sorter: (a, b) => {
    if (!a.issueDate) return 1;
    if (!b.issueDate) return -1;
    return new Date(a.issueDate).getTime() - new Date(b.issueDate).getTime();
  },
  defaultSortOrder: 'descend',
  render: (text) => text || '-',
}
```

### 문서 업데이트

- `README.md`: MySQL → PostgreSQL, 장비 관리 기능 추가
- `CLAUDE.md`: 데이터베이스 변경, 장비 관리 모듈 및 API 문서화
- `CHANGELOG.md`: 신규 생성 (본 문서)

### 데이터베이스 스키마

#### equipments 테이블
```sql
CREATE TABLE equipments (
    id BIGSERIAL PRIMARY KEY,
    equipment_number VARCHAR(50) UNIQUE NOT NULL,
    category VARCHAR(50) NOT NULL,
    manufacturer VARCHAR(255),
    model_name VARCHAR(255),
    purchaser VARCHAR(100),
    purchase_date DATE,
    status VARCHAR(50) NOT NULL,
    current_user_id BIGINT REFERENCES users(id),
    memo VARCHAR(500),
    created_at TIMESTAMP,
    updated_at TIMESTAMP,
    created_by VARCHAR(100),
    updated_by VARCHAR(100)
);
```

#### equipment_history 테이블
```sql
CREATE TABLE equipment_history (
    id BIGSERIAL PRIMARY KEY,
    equipment_id BIGINT NOT NULL REFERENCES equipments(id),
    action_type VARCHAR(50) NOT NULL,
    user_id BIGINT REFERENCES users(id),
    action_date DATE NOT NULL,
    reason VARCHAR(500),
    notes VARCHAR(500),
    created_at TIMESTAMP,
    created_by VARCHAR(100)
);
```

### 향후 작업 예정

- [ ] 장비 상세 페이지 (이력 조회)
- [ ] 장비 통계 대시보드
- [ ] 엑셀 내보내기 기능
- [ ] 장비 QR 코드 생성 및 스캔
- [ ] 장비 정기 점검 알림

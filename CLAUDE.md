# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

DZTW 그룹웨어는 LDAP 인사 연동을 기반으로 한 엔터프라이즈 그룹웨어 시스템입니다. 조직도 관리, 사용자 인증, 전자결재, 게시판 등의 핵심 기능을 제공합니다.

## Technology Stack

### Backend
- **Framework**: Spring Boot 3.2.0, Java 17
- **Build Tool**: Gradle
- **Database**: PostgreSQL 16
- **Cache**: Redis 7
- **LDAP**: OpenLDAP (osixia/openldap)
- **Authentication**: JWT + LDAP
- **ORM**: Spring Data JPA, QueryDSL

### Frontend
- **Framework**: React 18, TypeScript
- **Build Tool**: Vite
- **UI Library**: Ant Design 5
- **State Management**: Zustand
- **Router**: React Router v6
- **HTTP Client**: Axios

### Infrastructure
- **Containerization**: Docker, Docker Compose
- **LDAP Admin UI**: phpLDAPadmin

## Development Commands

### Docker Environment

```bash
# Start all services (LDAP, PostgreSQL, Redis)
docker-compose up -d

# Stop all services
docker-compose down

# View logs
docker-compose logs -f [service-name]

# LDAP Admin UI: http://localhost:8080
# Login DN: cn=admin,dc=dztw,dc=com
# Password: admin
```

### Backend (Spring Boot)

```bash
cd backend

# Build
./gradlew build

# Run application
./gradlew bootRun

# Run tests
./gradlew test

# Clean build
./gradlew clean build

# API runs on: http://localhost:8081/api
```

### Frontend (React)

```bash
cd frontend

# Install dependencies
npm install

# Development server
npm run dev

# Build for production
npm run build

# Lint
npm run lint

# Preview production build
npm run preview

# UI runs on: http://localhost:3000
```

## Architecture

### Backend Architecture

```
backend/src/main/java/com/dztw/groupware/
├── common/              # Common utilities and base classes
│   ├── entity/         # BaseEntity with audit fields
│   ├── dto/            # ApiResponse wrapper
│   └── exception/      # Global exception handling
├── config/             # Configuration classes
│   ├── JwtConfig       # JWT settings
│   └── LdapConfig      # LDAP connection
├── security/           # Security layer
│   ├── JwtTokenProvider           # JWT generation/validation
│   ├── JwtAuthenticationFilter    # JWT filter
│   ├── SecurityConfig             # Spring Security config
│   └── CustomUserDetailsService   # User details service
├── auth/               # Authentication module
│   ├── controller/     # Login endpoints
│   ├── service/        # LDAP authentication logic
│   └── dto/            # LoginRequest, LoginResponse
├── user/               # User management
│   ├── entity/         # User entity
│   ├── repository/     # User repository
│   ├── service/        # User business logic
│   ├── dto/            # User DTOs
│   └── controller/     # User REST endpoints
├── department/         # Department/Organization
│   ├── entity/         # Department entity
│   ├── repository/     # Department repository
│   ├── service/        # Department logic
│   ├── dto/            # Department DTOs
│   └── controller/     # Department endpoints
├── equipment/          # Equipment management
│   ├── entity/         # Equipment, EquipmentHistory
│   ├── repository/     # Equipment repositories
│   ├── service/        # Equipment business logic
│   ├── dto/            # Equipment DTOs
│   └── controller/     # Equipment endpoints
├── ldap/               # LDAP integration
│   └── service/        # LdapSyncService (scheduled sync)
├── approval/           # Electronic approval (future)
└── board/              # Board/Notice (future)
```

### Frontend Architecture

```
frontend/src/
├── components/         # Reusable components
│   └── Layout.tsx     # Main layout with sidebar
├── pages/             # Page components
│   ├── LoginPage      # Login page
│   ├── DashboardPage  # Main dashboard
│   ├── OrganizationPage # Organization tree
│   ├── UsersPage      # User list
│   ├── EquipmentStockPage # Equipment stock management
│   ├── EquipmentIssuedPage # Equipment issued list
│   └── EquipmentDisposedPage # Equipment disposed list
├── services/          # API services
│   ├── api.ts         # Axios instance with interceptors
│   ├── authService    # Authentication API
│   ├── userService    # User API
│   ├── departmentService # Department API
│   └── equipmentService # Equipment API
├── store/             # State management
│   └── authStore      # Authentication state (Zustand)
├── types/             # TypeScript types
│   └── index.ts       # User, Department, API types
├── hooks/             # Custom hooks (future)
├── utils/             # Utility functions (future)
├── App.tsx            # Root component with routing
└── main.tsx           # Entry point
```

### LDAP Integration

#### LDAP Structure

```
dc=dztw,dc=com
├── ou=users           # User entries
├── ou=groups          # Role groups (admin, manager, employee)
└── ou=departments     # Department hierarchy
```

#### LDAP Synchronization

- **Scheduler**: Runs daily at 2 AM (configurable in application.yml)
- **Service**: `LdapSyncService`
- **Process**:
  1. Sync departments from `ou=departments`
  2. Sync users from `ou=users`
  3. Map LDAP groups to application roles
  4. Update or create records in MySQL

#### Authentication Flow

1. User submits username/password via `/api/auth/login`
2. `AuthService` authenticates against LDAP server
3. On success, retrieve user from local database
4. Generate JWT token with user role
5. Return token to frontend
6. Frontend stores token and includes in Authorization header

### API Endpoints

#### Authentication
- `POST /api/auth/login` - Login with LDAP credentials

#### Users
- `GET /api/users` - Get all users (all authenticated users)
- `GET /api/users/{id}` - Get user by ID
- `GET /api/users/me` - Get current user
- `POST /api/users` - Create user (admin only)
- `PUT /api/users/{id}` - Update user (admin only)
- `DELETE /api/users/{id}` - Delete user (admin only)
- `GET /api/users/next-employee-number` - Get next employee number (admin only)

#### Departments
- `GET /api/departments` - Get all departments (all authenticated users)
- `GET /api/departments/{id}` - Get department by ID
- `GET /api/departments/root` - Get root departments
- `POST /api/departments` - Create department (admin only)
- `PUT /api/departments/{id}` - Update department (admin only)
- `DELETE /api/departments/{id}` - Delete department (admin only)

#### LDAP Sync
- `POST /api/ldap/sync` - Manual LDAP synchronization (admin only)

#### Equipment
- `GET /api/equipments` - Get all equipment
- `GET /api/equipments/stock` - Get equipment in stock
- `GET /api/equipments/issued` - Get issued equipment
- `GET /api/equipments/disposed` - Get disposed equipment
- `GET /api/equipments/{id}` - Get equipment by ID
- `POST /api/equipments` - Create equipment (admin/manager only)
- `PUT /api/equipments/{id}` - Update equipment (admin/manager only)
- `DELETE /api/equipments/{id}` - Delete equipment (admin/manager only)
- `POST /api/equipments/{id}/issue` - Issue equipment (admin/manager only)
- `POST /api/equipments/{id}/return` - Return equipment (admin/manager only)
- `POST /api/equipments/{id}/dispose` - Dispose equipment (admin/manager only)
- `POST /api/equipments/bulk-issue` - Bulk issue equipment (admin/manager only)
- `POST /api/equipments/bulk-return` - Bulk return equipment (admin/manager only)

### Database Schema

#### users table
- id, username (LDAP uid), name, email
- employeeNumber, position
- department_id (FK to departments)
- role (ADMIN/MANAGER/EMPLOYEE)
- ldapDn, active
- createdAt, updatedAt, createdBy, updatedBy

#### departments table
- id, name, description
- parent_id (self-referencing FK)
- ldapDn, active
- createdAt, updatedAt, createdBy, updatedBy

#### equipments table
- id, equipmentNumber, category (DESKTOP/MONITOR/NOTEBOOK/etc)
- manufacturer, modelName, purchaser, purchaseDate
- status (STOCK/ISSUED/DISPOSED)
- current_user_id (FK to users), memo
- createdAt, updatedAt, createdBy, updatedBy

#### equipment_history table
- id, equipment_id (FK to equipments), action_type (ISSUE/RETURN/DISPOSE)
- user_id (FK to users), action_date, reason, notes
- createdAt, createdBy

## Test Accounts

현재 시스템에 등록된 테스트 계정:

| 아이디 | 비밀번호 | 이름 | 권한 | 직급 | 사번 |
|--------|----------|------|------|------|------|
| `admin` | `admin123` | 관리자 | ADMIN | 시스템관리자 | 0 |
| `bluewish` | (LDAP 등록 필요) | 이재무 | MANAGER | 본부장 | 1 |
| `yg.kim` | (LDAP 등록 필요) | 김여겸 | EMPLOYEE | 책임 | 2 |
| `youngho.seong` | (LDAP 등록 필요) | 성영호 | EMPLOYEE | 차장 | 3 |
| `parkgod97` | (LDAP 등록 필요) | 박현명 | EMPLOYEE | 연구원 | 4 |

**비밀번호 설정 방법**:
```bash
# LDAP에 비밀번호 설정
docker exec dztw-ldap ldappasswd -H ldap://localhost -D "cn=admin,dc=dztw,dc=com" \
  -w admin -s "새비밀번호" "uid=사용자명,ou=users,dc=dztw,dc=com"
```

## Key Configuration Files

### Backend
- `backend/src/main/resources/application.yml` - Main configuration
  - Database connection
  - LDAP server settings
  - JWT secret and expiration
  - LDAP sync schedule

### Frontend
- `frontend/vite.config.ts` - Vite configuration with API proxy
- `frontend/tsconfig.json` - TypeScript configuration

### Docker
- `docker-compose.yml` - Multi-container setup
- `docker/ldap/ldif/01-organization.ldif` - LDAP initial data

## Development Workflow

1. Start Docker services: `docker-compose up -d` or `./start.sh`
2. Wait for LDAP to initialize (~30 seconds)
3. Start backend: `cd backend && ./gradlew bootRun`
4. Wait for Spring Boot to start
5. Start frontend: `cd frontend && npm run dev`
6. Access application:
   - Local: http://localhost:3000
   - External: http://192.168.1.247:3000 (replace with your server IP)
7. Login with test accounts

## External Access

The application is configured to accept connections from external networks:

- **Backend**: Binds to `0.0.0.0:8081` (all network interfaces)
- **Frontend**: Binds to `0.0.0.0:3000` (all network interfaces)
- **CORS**: Allows `http://192.168.1.247:3000` (configurable in SecurityConfig.java)

### Scripts

- `./start.sh` - Start Docker services and display connection info
- `./check-network.sh` - Check network status and open ports

## LDAP Sync

- Manual trigger: Call `LdapSyncService.syncFromLdap()` (admin endpoint needed)
- Scheduled: Runs daily at 2 AM
- Configuration: `app.ldap.sync.cron` in application.yml

## Security

- JWT tokens expire after 24 hours (configurable)
- Passwords are NOT stored - authentication happens via LDAP
- CORS is enabled for localhost:3000 and localhost:5173
- API requires authentication except `/auth/**` endpoints
- Role-based access control via `@PreAuthorize` annotations

## Future Enhancements

Based on the initial requirements, the following features are planned:

1. **Electronic Approval System** (전자결재)
   - Approval workflow engine
   - Approval line configuration
   - Document templates

2. **Board System** (게시판)
   - Department-specific boards
   - Company-wide announcements
   - File attachments

3. **Calendar & Meeting Rooms** (일정 & 회의실)
   - Personal/department calendars
   - Meeting room reservation
   - Calendar sync

## Notes for Claude Code

- All Java code uses Lombok annotations for boilerplate reduction
- Frontend uses path alias `@/` for `src/` directory
- API responses are wrapped in `ApiResponse<T>` structure
- All entities extend `BaseEntity` for audit fields
- LDAP DN (Distinguished Name) is stored for reference but not used for queries

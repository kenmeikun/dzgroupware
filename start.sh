#!/bin/bash

echo "======================================"
echo "DZTW 그룹웨어 시작 스크립트"
echo "======================================"
echo ""

# 현재 IP 주소 확인
echo "서버 IP 주소:"
hostname -I | awk '{print $1}'
SERVER_IP=$(hostname -I | awk '{print $1}')
echo ""

# Docker 서비스 시작
echo "1. Docker 서비스 시작 중..."
docker-compose up -d

echo ""
echo "2. Docker 서비스 상태 확인..."
docker-compose ps

echo ""
echo "======================================"
echo "접속 정보"
echo "======================================"
echo "Frontend: http://$SERVER_IP:3000"
echo "Backend API: http://$SERVER_IP:8081/api"
echo "LDAP Admin: http://$SERVER_IP:8080"
echo ""
echo "로컬 접속:"
echo "Frontend: http://localhost:3000"
echo "Backend API: http://localhost:8081/api"
echo "LDAP Admin: http://localhost:8080"
echo ""
echo "======================================"
echo "다음 단계:"
echo "======================================"
echo "1. Backend 시작: cd backend && ./gradlew bootRun"
echo "2. Frontend 시작: cd frontend && npm install && npm run dev"
echo ""
echo "테스트 계정:"
echo "  - 관리자: admin / admin123"
echo "  - 부서장: kim / pass1234"
echo "  - 사원: park / pass1234"
echo "======================================"

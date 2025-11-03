#!/bin/bash

echo "======================================"
echo "네트워크 및 서비스 상태 확인"
echo "======================================"
echo ""

# IP 주소 확인
echo "1. 서버 IP 주소:"
hostname -I
echo ""

# 포트 리스닝 확인
echo "2. 열려있는 포트 확인:"
echo "   - 3000 (Frontend):"
netstat -tuln | grep :3000 || ss -tuln | grep :3000 || echo "   포트 3000이 열려있지 않습니다"

echo "   - 8081 (Backend):"
netstat -tuln | grep :8081 || ss -tuln | grep :8081 || echo "   포트 8081이 열려있지 않습니다"

echo "   - 5432 (PostgreSQL):"
netstat -tuln | grep :5432 || ss -tuln | grep :5432 || echo "   포트 5432가 열려있지 않습니다"

echo "   - 6379 (Redis):"
netstat -tuln | grep :6379 || ss -tuln | grep :6379 || echo "   포트 6379가 열려있지 않습니다"

echo "   - 389 (LDAP):"
netstat -tuln | grep :389 || ss -tuln | grep :389 || echo "   포트 389가 열려있지 않습니다"

echo ""

# Docker 상태 확인
echo "3. Docker 컨테이너 상태:"
docker-compose ps

echo ""

# 방화벽 상태 확인
echo "4. 방화벽 상태:"
if command -v ufw &> /dev/null; then
    sudo ufw status | grep -E "(3000|8081|8080|5432|389)" || echo "   방화벽 규칙 없음"
elif command -v firewall-cmd &> /dev/null; then
    sudo firewall-cmd --list-ports | grep -E "(3000|8081|8080|5432|389)" || echo "   방화벽 규칙 없음"
else
    echo "   방화벽 도구를 찾을 수 없습니다"
fi

echo ""
echo "======================================"
echo "테스트 명령어:"
echo "======================================"
SERVER_IP=$(hostname -I | awk '{print $1}')
echo "curl http://localhost:8081/api/auth/login -X POST -H 'Content-Type: application/json' -d '{\"username\":\"admin\",\"password\":\"admin123\"}'"
echo "curl http://$SERVER_IP:8081/api/auth/login -X POST -H 'Content-Type: application/json' -d '{\"username\":\"admin\",\"password\":\"admin123\"}'"
echo "======================================"

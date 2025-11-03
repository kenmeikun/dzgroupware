#!/bin/bash
# LDAP 조회 명령어 모음

echo "사용 방법: 원하는 명령어를 복사해서 터미널에 붙여넣기"
echo ""

# 전체 사용자 목록 (간단히)
echo "# 전체 사용자 목록 (간단히)"
echo 'docker exec dztw-ldap ldapsearch -x -H ldap://localhost -D "cn=admin,dc=dztw,dc=com" -w admin -b "ou=users,dc=dztw,dc=com" "(objectClass=inetOrgPerson)" uid cn mail | grep -E "^(uid:|cn:|mail:)"'
echo ""

# 특정 사용자 조회
echo "# 특정 사용자 조회 (예: admin)"
echo 'docker exec dztw-ldap ldapsearch -x -H ldap://localhost -D "cn=admin,dc=dztw,dc=com" -w admin -b "ou=users,dc=dztw,dc=com" "(uid=admin)"'
echo ""

# 사용자 비밀번호 재설정
echo "# 사용자 비밀번호 재설정"
echo 'docker exec dztw-ldap ldappasswd -H ldap://localhost -D "cn=admin,dc=dztw,dc=com" -w admin -s "새비밀번호" "uid=사용자명,ou=users,dc=dztw,dc=com"'
echo ""

# 부서 목록
echo "# 부서 목록"
echo 'docker exec dztw-ldap ldapsearch -x -H ldap://localhost -D "cn=admin,dc=dztw,dc=com" -w admin -b "ou=departments,dc=dztw,dc=com" ou'
echo ""


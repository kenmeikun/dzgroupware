#!/usr/bin/env python3
"""
Excel 파일에서 사용자 정보를 읽어 LDAP과 PostgreSQL에 추가하는 스크립트
"""

import sys
import pandas as pd
import subprocess
import json
from pathlib import Path

def read_excel(file_path):
    """Excel 파일 읽기"""
    print(f"📄 Excel 파일 읽는 중: {file_path}")

    try:
        df = pd.read_excel(file_path)
        print(f"✅ {len(df)}개의 행을 읽었습니다.")
        print(f"📋 컬럼: {list(df.columns)}")
        return df
    except Exception as e:
        print(f"❌ Excel 파일 읽기 실패: {e}")
        sys.exit(1)

def normalize_columns(df):
    """컬럼명 정규화"""
    # 컬럼명 매핑
    column_mapping = {
        '이름': 'name',
        '성명': 'name',
        'name': 'name',
        'Name': 'name',

        '아이디': 'username',
        'id': 'username',
        'ID': 'username',
        'username': 'username',

        '비밀번호': 'password',
        'password': 'password',
        'Password': 'password',
        'pw': 'password',

        '이메일': 'email',
        'email': 'email',
        'Email': 'email',
        '메일': 'email',

        '사번': 'employee_number',
        '직원번호': 'employee_number',
        'employee_number': 'employee_number',
        'emp_no': 'employee_number',

        '부서': 'department',
        '부서명': 'department',
        'department': 'department',
        'dept': 'department',

        '직급': 'position',
        '직책': 'position',
        'position': 'position',
        'title': 'position',

        '권한': 'role',
        'role': 'role',
        'Role': 'role',
    }

    # 컬럼명 변경
    new_columns = []
    for col in df.columns:
        normalized = column_mapping.get(col, col)
        new_columns.append(normalized)

    df.columns = new_columns
    print(f"📋 정규화된 컬럼: {list(df.columns)}")
    return df

def validate_data(df):
    """데이터 유효성 검사"""
    required_columns = ['name', 'username', 'password', 'department']

    for col in required_columns:
        if col not in df.columns:
            print(f"❌ 필수 컬럼 누락: {col}")
            sys.exit(1)

    # NaN 값 처리
    df = df.fillna({
        'email': '',
        'employee_number': '',
        'position': '',
        'role': 'EMPLOYEE'
    })

    print("✅ 데이터 유효성 검사 통과")
    return df

def get_department_id(dept_name):
    """부서명으로 부서 ID 조회"""
    cmd = f"""docker exec -i dztw-postgres psql -U groupware -d groupware -t -c "SELECT id FROM departments WHERE name = '{dept_name}' LIMIT 1;" """

    try:
        result = subprocess.run(cmd, shell=True, capture_output=True, text=True)
        dept_id = result.stdout.strip()
        return dept_id if dept_id else None
    except Exception as e:
        print(f"⚠️ 부서 조회 실패 ({dept_name}): {e}")
        return None

def add_user_to_ldap(user):
    """LDAP에 사용자 추가"""
    ldif = f"""
dn: uid={user['username']},ou=users,dc=dztw,dc=com
objectClass: inetOrgPerson
objectClass: posixAccount
objectClass: shadowAccount
uid: {user['username']}
cn: {user['name']}
sn: {user['name'].split()[0] if ' ' in user['name'] else user['name']}
givenName: {user['name'].split()[-1] if ' ' in user['name'] else user['name']}
displayName: {user['name']} {user['position']}
mail: {user['email']}
userPassword: {user['password']}
employeeNumber: {user['employee_number']}
departmentNumber: {user['department']}
title: {user['position']}
uidNumber: {10000 + hash(user['username']) % 50000}
gidNumber: {10000 + hash(user['username']) % 50000}
homeDirectory: /home/{user['username']}
loginShell: /bin/bash
"""

    try:
        cmd = f"docker exec -i dztw-ldap ldapadd -x -H ldap://localhost -D 'cn=admin,dc=dztw,dc=com' -w admin"
        result = subprocess.run(cmd, shell=True, input=ldif, capture_output=True, text=True)

        if result.returncode == 0:
            print(f"  ✅ LDAP 추가 성공: {user['username']}")
            return True
        else:
            if "Already exists" in result.stderr:
                print(f"  ⚠️ LDAP에 이미 존재: {user['username']}")
            else:
                print(f"  ❌ LDAP 추가 실패: {user['username']}")
                print(f"     에러: {result.stderr}")
            return False
    except Exception as e:
        print(f"  ❌ LDAP 추가 오류 ({user['username']}): {e}")
        return False

def add_user_to_db(user, dept_id):
    """PostgreSQL에 사용자 추가"""
    sql = f"""
INSERT INTO users (username, name, email, employee_number, position, role, active, ldap_dn, department_id, created_at, updated_at)
VALUES (
    '{user['username']}',
    '{user['name']}',
    '{user['email']}',
    '{user['employee_number']}',
    '{user['position']}',
    '{user['role']}',
    true,
    'uid={user['username']},ou=users,dc=dztw,dc=com',
    {dept_id if dept_id else 'NULL'},
    NOW(),
    NOW()
)
ON CONFLICT (username) DO UPDATE SET
    name = EXCLUDED.name,
    email = EXCLUDED.email,
    employee_number = EXCLUDED.employee_number,
    position = EXCLUDED.position,
    role = EXCLUDED.role,
    department_id = EXCLUDED.department_id,
    updated_at = NOW();
"""

    try:
        cmd = f"""docker exec -i dztw-postgres psql -U groupware -d groupware -c "{sql}" """
        result = subprocess.run(cmd, shell=True, capture_output=True, text=True)

        if result.returncode == 0:
            print(f"  ✅ DB 추가 성공: {user['username']}")
            return True
        else:
            print(f"  ❌ DB 추가 실패: {user['username']}")
            print(f"     에러: {result.stderr}")
            return False
    except Exception as e:
        print(f"  ❌ DB 추가 오류 ({user['username']}): {e}")
        return False

def process_users(df):
    """사용자 일괄 처리"""
    print("\n" + "="*60)
    print("🚀 사용자 추가 시작")
    print("="*60 + "\n")

    success_count = 0
    fail_count = 0

    for idx, row in df.iterrows():
        user = {
            'name': str(row['name']),
            'username': str(row['username']),
            'password': str(row['password']),
            'email': str(row.get('email', '')),
            'employee_number': str(row.get('employee_number', '')),
            'department': str(row['department']),
            'position': str(row.get('position', '')),
            'role': str(row.get('role', 'EMPLOYEE')).upper(),
        }

        print(f"\n[{idx+1}/{len(df)}] 처리 중: {user['name']} ({user['username']})")
        print(f"  📍 부서: {user['department']}, 직급: {user['position']}")

        # 부서 ID 조회
        dept_id = get_department_id(user['department'])
        if not dept_id:
            print(f"  ⚠️ 부서를 찾을 수 없음: {user['department']}")

        # LDAP 추가
        ldap_success = add_user_to_ldap(user)

        # DB 추가
        db_success = add_user_to_db(user, dept_id)

        if ldap_success or db_success:
            success_count += 1
        else:
            fail_count += 1

    print("\n" + "="*60)
    print(f"✅ 완료: {success_count}명 성공, {fail_count}명 실패")
    print("="*60)

def main():
    if len(sys.argv) < 2:
        print("사용법: python3 import-users.py <excel_file_path>")
        sys.exit(1)

    file_path = sys.argv[1]

    if not Path(file_path).exists():
        print(f"❌ 파일을 찾을 수 없습니다: {file_path}")
        sys.exit(1)

    # Excel 파일 읽기
    df = read_excel(file_path)

    # 컬럼명 정규화
    df = normalize_columns(df)

    # 유효성 검사
    df = validate_data(df)

    # 사용자 처리
    process_users(df)

    print("\n🎉 모든 작업 완료!")

if __name__ == "__main__":
    main()

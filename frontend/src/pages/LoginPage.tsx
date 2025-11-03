import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Form, Input, Button, Card, message } from 'antd';
import { UserOutlined, LockOutlined } from '@ant-design/icons';
import { authService } from '@/services/authService';
import { useAuthStore } from '@/store/authStore';
import { LoginRequest } from '@/types';

export default function LoginPage() {
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();
  const [loading, setLoading] = useState(false);

  const onFinish = async (values: LoginRequest) => {
    setLoading(true);
    try {
      const loginResponse = await authService.login(values);

      // 로그인 응답에 이미 사용자 정보가 포함되어 있으므로 별도 API 호출 불필요
      const currentUser = {
        id: 0, // 실제 id는 서버에서 관리
        username: loginResponse.username,
        name: loginResponse.name,
        email: loginResponse.email || '',
        employeeNumber: loginResponse.employeeNumber || '',
        position: loginResponse.position || '',
        departmentName: loginResponse.departmentName || '',
        role: loginResponse.role as 'ADMIN' | 'MANAGER' | 'EMPLOYEE',
        active: loginResponse.active,
        profileImagePath: loginResponse.profileImagePath,
      };

      setAuth(loginResponse.token, currentUser);
      message.success(`${loginResponse.name}님, 환영합니다!`);
      navigate('/');
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || '로그인에 실패했습니다.';

      // 에러 메시지를 한글로 변환
      let displayMessage = errorMessage;
      if (errorMessage.includes('Invalid username or password')) {
        displayMessage = '아이디 또는 비밀번호가 올바르지 않습니다.';
      } else if (errorMessage.includes('User not found')) {
        displayMessage = '등록되지 않은 사용자입니다. 관리자에게 문의하세요.';
      } else if (errorMessage.includes('Bad credentials')) {
        displayMessage = '아이디 또는 비밀번호가 올바르지 않습니다.';
      }

      message.error(displayMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      minHeight: '100vh',
      background: '#f0f2f5'
    }}>
      <Card
        title="DZTW 그룹웨어"
        style={{ width: 400 }}
      >
        <Form
          name="login"
          onFinish={onFinish}
          autoComplete="off"
        >
          <Form.Item
            name="username"
            rules={[{ required: true, message: '사용자 ID를 입력해주세요!' }]}
          >
            <Input
              prefix={<UserOutlined />}
              placeholder="사용자 ID"
              size="large"
            />
          </Form.Item>

          <Form.Item
            name="password"
            rules={[{ required: true, message: '비밀번호를 입력해주세요!' }]}
          >
            <Input.Password
              prefix={<LockOutlined />}
              placeholder="비밀번호"
              size="large"
            />
          </Form.Item>

          <Form.Item>
            <Button
              type="primary"
              htmlType="submit"
              loading={loading}
              block
              size="large"
            >
              로그인
            </Button>
          </Form.Item>
        </Form>

        <div style={{ marginTop: 16, fontSize: 12, color: '#999' }}>
          <p>테스트 계정:</p>
          <p>관리자: admin / admin123</p>
        </div>
      </Card>
    </div>
  );
}

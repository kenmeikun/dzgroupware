import { Row, Col, Card, Statistic } from 'antd';
import { UserOutlined, TeamOutlined, FileTextOutlined, CheckCircleOutlined } from '@ant-design/icons';
import { useAuthStore } from '@/store/authStore';

export default function DashboardPage() {
  const { user } = useAuthStore();

  return (
    <div>
      <h1>대시보드</h1>
      <p>환영합니다, {user?.name}님!</p>

      <Row gutter={16} style={{ marginTop: 24 }}>
        <Col span={6}>
          <Card>
            <Statistic
              title="전체 사용자"
              value={0}
              prefix={<UserOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="부서 수"
              value={0}
              prefix={<TeamOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="결재 대기"
              value={0}
              prefix={<FileTextOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="완료된 결재"
              value={0}
              prefix={<CheckCircleOutlined />}
            />
          </Card>
        </Col>
      </Row>

      <Card title="최근 활동" style={{ marginTop: 24 }}>
        <p>최근 활동 내역이 여기에 표시됩니다.</p>
      </Card>
    </div>
  );
}

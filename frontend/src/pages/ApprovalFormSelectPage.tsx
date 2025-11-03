import { Card, Row, Col, Typography } from 'antd';
import { FileTextOutlined, FormOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';

const { Title, Text } = Typography;

export default function ApprovalFormSelectPage() {
  const navigate = useNavigate();

  const formTemplates = [
    {
      id: 'EXPENSE_REPORT',
      title: '지출결의서',
      description: '업무 관련 지출 결재를 위한 양식',
      icon: <FileTextOutlined style={{ fontSize: 48, color: '#1890ff' }} />,
      enabled: true,
    },
    {
      id: 'PROPOSAL',
      title: '품의서',
      description: '업무 품의 결재를 위한 양식',
      icon: <FormOutlined style={{ fontSize: 48, color: '#52c41a' }} />,
      enabled: false,
    },
  ];

  const handleFormSelect = (formId: string) => {
    if (formId === 'EXPENSE_REPORT') {
      navigate('/approvals/new/expense-report');
    } else {
      // 준비중인 양식
      alert('준비중인 양식입니다.');
    }
  };

  return (
    <div>
      <Title level={2}>결재 양식 선택</Title>
      <Text type="secondary" style={{ display: 'block', marginBottom: 24 }}>
        작성할 결재 양식을 선택해주세요.
      </Text>

      <Row gutter={[16, 16]}>
        {formTemplates.map((template) => (
          <Col xs={24} sm={12} md={8} lg={6} key={template.id}>
            <Card
              hoverable={template.enabled}
              onClick={() => template.enabled && handleFormSelect(template.id)}
              style={{
                textAlign: 'center',
                height: '100%',
                opacity: template.enabled ? 1 : 0.5,
                cursor: template.enabled ? 'pointer' : 'not-allowed',
              }}
            >
              <div style={{ marginBottom: 16 }}>{template.icon}</div>
              <Title level={4} style={{ marginBottom: 8 }}>
                {template.title}
              </Title>
              <Text type="secondary">{template.description}</Text>
              {!template.enabled && (
                <div style={{ marginTop: 12 }}>
                  <Text type="warning" style={{ fontSize: 12 }}>
                    준비중
                  </Text>
                </div>
              )}
            </Card>
          </Col>
        ))}
      </Row>
    </div>
  );
}

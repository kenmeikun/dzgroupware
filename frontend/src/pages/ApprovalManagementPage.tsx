import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, Table, Tag, Button, Space, Input, Select, DatePicker, Form, Row, Col, message } from 'antd';
import { SearchOutlined, ReloadOutlined, EyeOutlined } from '@ant-design/icons';
import { approvalService } from '@/services/approvalService';
import { Approval, ApprovalStatus } from '@/types';
import dayjs, { Dayjs } from 'dayjs';

const { RangePicker } = DatePicker;

export default function ApprovalManagementPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [form] = Form.useForm();

  useEffect(() => {
    loadApprovals();
  }, []);

  const loadApprovals = async (filters?: any) => {
    try {
      setLoading(true);
      const data = await approvalService.getAllApprovals(filters);
      setApprovals(data);
    } catch (error) {
      message.error('문서 목록을 불러오는데 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    const values = form.getFieldsValue();
    const filters: any = {};

    if (values.documentType) {
      filters.documentType = values.documentType;
    }
    if (values.status) {
      filters.status = values.status;
    }
    if (values.searchType && values.searchValue) {
      filters.searchType = values.searchType;
      filters.searchValue = values.searchValue;
    }
    if (values.dateRange && values.dateRange.length === 2) {
      filters.startDate = values.dateRange[0].format('YYYY-MM-DD');
      filters.endDate = values.dateRange[1].format('YYYY-MM-DD');
    }

    loadApprovals(filters);
  };

  // 실시간 검색: 필터 값이 변경될 때마다 자동 검색
  const handleFieldChange = () => {
    handleSearch();
  };

  const handleReset = () => {
    form.resetFields();
    loadApprovals();
  };

  const getStatusTag = (status: ApprovalStatus) => {
    const statusConfig = {
      DRAFT: { color: 'default', text: '임시저장' },
      PENDING: { color: 'processing', text: '결재중' },
      APPROVED: { color: 'success', text: '승인완료' },
      REJECTED: { color: 'error', text: '반려' },
      CANCELLED: { color: 'default', text: '취소' },
    };
    const config = statusConfig[status];
    return <Tag color={config.color}>{config.text}</Tag>;
  };

  const getDocumentTypeText = (type: string) => {
    switch (type) {
      case 'EXPENSE_REPORT':
        return '지출결의서';
      default:
        return type;
    }
  };

  const columns = [
    {
      title: '문서번호',
      dataIndex: 'documentNumber',
      key: 'documentNumber',
      width: 150,
    },
    {
      title: '문서타입',
      dataIndex: 'documentType',
      key: 'documentType',
      width: 120,
      render: (type: string) => getDocumentTypeText(type),
    },
    {
      title: '제목',
      dataIndex: 'title',
      key: 'title',
      ellipsis: true,
    },
    {
      title: '기안자',
      dataIndex: 'drafterName',
      key: 'drafterName',
      width: 100,
      render: (text: string, record: Approval) => (
        <div>
          <div>{text}</div>
          <div style={{ fontSize: '12px', color: '#999' }}>
            {record.drafterPosition}
          </div>
        </div>
      ),
    },
    {
      title: '부서',
      dataIndex: 'drafterDepartmentName',
      key: 'drafterDepartmentName',
      width: 120,
    },
    {
      title: '상태',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status: ApprovalStatus) => getStatusTag(status),
    },
    {
      title: '기안일시',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 160,
      render: (date: string) => dayjs(date).format('YYYY-MM-DD HH:mm'),
    },
    {
      title: '작업',
      key: 'action',
      width: 80,
      fixed: 'right' as const,
      render: (_: any, record: Approval) => (
        <Button
          type="link"
          icon={<EyeOutlined />}
          onClick={() => navigate(`/approvals/${record.id}`)}
        >
          상세
        </Button>
      ),
    },
  ];

  return (
    <div>
      <Card title="문서 관리" style={{ marginBottom: 16 }}>
        <Form form={form} layout="vertical" onValuesChange={handleFieldChange}>
          <Row gutter={16}>
            <Col span={6}>
              <Form.Item label="문서타입" name="documentType">
                <Select placeholder="전체" allowClear>
                  <Select.Option value="">전체</Select.Option>
                  <Select.Option value="EXPENSE_REPORT">지출결의서</Select.Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item label="상태" name="status">
                <Select placeholder="전체" allowClear>
                  <Select.Option value="">전체</Select.Option>
                  <Select.Option value="DRAFT">임시저장</Select.Option>
                  <Select.Option value="PENDING">결재중</Select.Option>
                  <Select.Option value="APPROVED">승인완료</Select.Option>
                  <Select.Option value="REJECTED">반려</Select.Option>
                  <Select.Option value="CANCELLED">취소</Select.Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item label="검색조건" name="searchType">
                <Select placeholder="선택" allowClear>
                  <Select.Option value="documentNumber">문서번호</Select.Option>
                  <Select.Option value="title">제목</Select.Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item label="검색어" name="searchValue">
                <Input placeholder="검색어 입력" allowClear />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label="기안일" name="dateRange">
                <RangePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label=" ">
                <Space>
                  <Button
                    icon={<ReloadOutlined />}
                    onClick={handleReset}
                  >
                    초기화
                  </Button>
                </Space>
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Card>

      <Card>
        <div style={{ marginBottom: 16, textAlign: 'right' }}>
          <span style={{ color: '#999' }}>
            총 {approvals.length}건
          </span>
        </div>
        <Table
          dataSource={approvals}
          columns={columns}
          rowKey="id"
          loading={loading}
          scroll={{ x: 1200 }}
          pagination={{
            pageSize: 20,
            showSizeChanger: true,
            showTotal: (total) => `총 ${total}건`,
          }}
        />
      </Card>
    </div>
  );
}

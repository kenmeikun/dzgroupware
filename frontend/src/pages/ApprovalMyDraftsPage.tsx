import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Table, Card, Tag, Spin, message, Button } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { approvalService } from '@/services/approvalService';
import { Approval, ApprovalStatus } from '@/types';
import dayjs from 'dayjs';

export default function ApprovalMyDraftsPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [approvals, setApprovals] = useState<Approval[]>([]);

  useEffect(() => {
    loadMyDrafts();
  }, []);

  const loadMyDrafts = async () => {
    try {
      const data = await approvalService.getMyDrafts();
      setApprovals(data || []);
    } catch (error: any) {
      console.error('내가 올린 결재 문서 로딩 중 오류:', error);
      console.error('에러 상세:', {
        message: error.message,
        status: error.response?.status,
        statusText: error.response?.statusText,
        data: error.response?.data,
        url: error.config?.url,
        method: error.config?.method
      });
      setApprovals([]);
      // 실제 네트워크 에러나 서버 에러일 때만 메시지 표시
      if (error.response?.status !== 404) {
        const errorMsg = error.response?.data?.message || '내가 올린 결재 문서를 불러오는데 실패했습니다.';
        message.error(errorMsg);
      }
    } finally {
      setLoading(false);
    }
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

  const columns: ColumnsType<Approval> = [
    {
      title: '문서번호',
      dataIndex: 'documentNumber',
      key: 'documentNumber',
      width: 180,
    },
    {
      title: '제목',
      dataIndex: 'title',
      key: 'title',
      render: (text, record) => (
        <a onClick={() => navigate(`/approvals/${record.id}`)}>{text}</a>
      ),
    },
    {
      title: '문서타입',
      dataIndex: 'documentType',
      key: 'documentType',
      width: 120,
      render: (type: string) => type === 'EXPENSE_REPORT' ? '지출결의서' : type,
    },
    {
      title: '상태',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status: ApprovalStatus) => getStatusTag(status),
    },
    {
      title: '기안일',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 120,
      render: (date: string) => dayjs(date).format('YYYY-MM-DD'),
    },
    {
      title: '수정일',
      dataIndex: 'updatedAt',
      key: 'updatedAt',
      width: 120,
      render: (date: string) => dayjs(date).format('YYYY-MM-DD'),
    },
  ];

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '50px' }}>
        <Spin size="large" />
      </div>
    );
  }

  return (
    <Card
      title="올린 결재"
      extra={
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => navigate('/approvals/create')}
        >
          결재 기안
        </Button>
      }
    >
      <Table
        dataSource={approvals}
        columns={columns}
        rowKey="id"
        pagination={{
          pageSize: 10,
          showSizeChanger: true,
          showTotal: (total) => `전체 ${total}건`,
        }}
      />
    </Card>
  );
}

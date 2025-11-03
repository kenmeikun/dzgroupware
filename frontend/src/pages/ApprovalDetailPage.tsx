import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, Descriptions, Tag, Spin, message, Button, Modal, Input, Space, Table, Divider } from 'antd';
import { CheckOutlined, CloseOutlined, PrinterOutlined } from '@ant-design/icons';
import { approvalService } from '@/services/approvalService';
import { Approval, ApprovalStatus, ApprovalLine, ApprovalLineStatus } from '@/types';
import { useAuthStore } from '@/store/authStore';
import dayjs from 'dayjs';

const { TextArea } = Input;

export default function ApprovalDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user: currentUser } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [approval, setApproval] = useState<Approval | null>(null);
  const [isApproveModalVisible, setIsApproveModalVisible] = useState(false);
  const [isRejectModalVisible, setIsRejectModalVisible] = useState(false);
  const [comment, setComment] = useState('');
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    if (id) {
      loadApproval(parseInt(id));
    }
  }, [id]);

  const loadApproval = async (approvalId: number) => {
    try {
      const data = await approvalService.getApprovalById(approvalId);
      setApproval(data);
    } catch (error) {
      message.error('결재 문서를 불러오는데 실패했습니다.');
      navigate(-1);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async () => {
    if (!approval) return;

    setProcessing(true);
    try {
      await approvalService.processApproval(approval.id, {
        action: 'APPROVE',
        comment,
      });
      message.success('결재 승인되었습니다.');
      setIsApproveModalVisible(false);
      loadApproval(approval.id);
    } catch (error: any) {
      message.error(error.response?.data?.message || '결재 승인에 실패했습니다.');
    } finally {
      setProcessing(false);
    }
  };

  const handleReject = async () => {
    if (!approval) return;

    if (!comment.trim()) {
      message.error('반려 사유를 입력해주세요.');
      return;
    }

    setProcessing(true);
    try {
      await approvalService.processApproval(approval.id, {
        action: 'REJECT',
        comment,
      });
      message.success('결재가 반려되었습니다.');
      setIsRejectModalVisible(false);
      loadApproval(approval.id);
    } catch (error: any) {
      message.error(error.response?.data?.message || '결재 반려에 실패했습니다.');
    } finally {
      setProcessing(false);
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

  const getLineStatusTag = (status: ApprovalLineStatus) => {
    const statusConfig = {
      PENDING: { color: 'default', text: '대기' },
      APPROVED: { color: 'success', text: '승인' },
      REJECTED: { color: 'error', text: '반려' },
    };
    const config = statusConfig[status];
    return <Tag color={config.color}>{config.text}</Tag>;
  };

  const canApprove = () => {
    if (!approval || !currentUser) return false;
    if (approval.status !== 'PENDING') return false;

    const myLine = approval.approvalLines.find(line => line.approverId === currentUser.id);
    if (!myLine || myLine.status !== 'PENDING') return false;

    // 이전 결재자가 모두 승인했는지 확인
    const hasPendingBefore = approval.approvalLines.some(
      line => line.sequence < myLine.sequence && line.status === 'PENDING'
    );

    return !hasPendingBefore;
  };

  const handlePrint = () => {
    window.print();
  };

  const approvalLineColumns = [
    {
      title: '순서',
      dataIndex: 'sequence',
      key: 'sequence',
      width: 80,
    },
    {
      title: '결재자',
      dataIndex: 'approverName',
      key: 'approverName',
      render: (text: string, record: ApprovalLine) => (
        <div>
          <div>{text}</div>
          <div style={{ fontSize: '12px', color: '#999' }}>
            {record.approverPosition} / {record.approverDepartmentName}
          </div>
        </div>
      ),
    },
    {
      title: '상태',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status: ApprovalLineStatus) => getLineStatusTag(status),
    },
    {
      title: '결재일시',
      dataIndex: 'approvedAt',
      key: 'approvedAt',
      width: 180,
      render: (date: string) => date ? dayjs(date).format('YYYY-MM-DD HH:mm:ss') : '-',
    },
    {
      title: '의견',
      dataIndex: 'comment',
      key: 'comment',
      render: (text: string) => text || '-',
    },
  ];

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '50px' }}>
        <Spin size="large" />
      </div>
    );
  }

  if (!approval) {
    return <div>결재 문서를 찾을 수 없습니다.</div>;
  }

  return (
    <div>
      <style>{`
        @media print {
          /* 사이드바, 헤더, 버튼 등 숨기기 */
          .no-print {
            display: none !important;
          }

          /* Layout의 여백 제거 */
          body {
            background: white !important;
            margin: 0 !important;
            padding: 0 !important;
          }

          /* Content 영역의 여백 조정 */
          .ant-layout-content {
            margin: 0 !important;
            padding: 0 16px !important;
          }

          /* 메인 컨테이너 여백 추가 */
          > div {
            padding: 0 16px !important;
          }

          /* Card 스타일 최적화 */
          .ant-card {
            border: none !important;
            box-shadow: none !important;
            page-break-inside: avoid;
            margin-bottom: 8px !important;
          }

          .ant-card-head {
            border-bottom: 2px solid #000 !important;
            padding: 8px 0 !important;
            margin-bottom: 8px !important;
            font-size: 16px !important;
            font-weight: bold !important;
          }

          .ant-card-body {
            padding: 8px 0 !important;
          }

          /* Descriptions 스타일 */
          .ant-descriptions-bordered .ant-descriptions-item-label {
            background-color: #f5f5f5 !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
            font-weight: bold !important;
            padding: 6px 12px !important;
          }

          .ant-descriptions-bordered .ant-descriptions-item-content {
            padding: 6px 12px !important;
          }

          .ant-descriptions-bordered .ant-descriptions-row {
            border-bottom: 1px solid #000 !important;
          }

          /* Table 스타일 */
          .ant-table {
            page-break-inside: avoid;
          }

          .ant-table-thead > tr > th {
            background-color: #f0f0f0 !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
            border: 1px solid #000 !important;
            padding: 6px 8px !important;
            font-weight: bold !important;
          }

          .ant-table-tbody > tr > td {
            border: 1px solid #000 !important;
            padding: 6px 8px !important;
          }

          /* Divider 최소화 */
          .ant-divider {
            margin: 8px 0 !important;
          }

          /* 지출 내역 HTML 스타일 */
          .expense-description {
            padding: 8px !important;
            min-height: auto !important;
          }

          .expense-description table {
            border-collapse: collapse !important;
            width: 100% !important;
          }

          .expense-description th,
          .expense-description td {
            border: 1px solid #000 !important;
            padding: 4px 6px !important;
          }

          .expense-description th {
            background-color: #f0f0f0 !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }

          /* 페이지 설정 */
          @page {
            margin: 1cm;
            size: A4;
          }

          /* Tag 색상 유지 */
          .ant-tag {
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
        }
      `}</style>

      <div className="no-print" style={{ marginBottom: 16, textAlign: 'right' }}>
        <Button
          icon={<PrinterOutlined />}
          onClick={handlePrint}
          size="large"
        >
          인쇄하기
        </Button>
      </div>

      <Card title="결재 문서 상세" style={{ marginBottom: 16 }}>
        <Descriptions bordered column={2}>
          <Descriptions.Item label="문서번호" span={2}>
            {approval.documentNumber}
          </Descriptions.Item>
          <Descriptions.Item label="제목" span={2}>
            {approval.title}
          </Descriptions.Item>
          <Descriptions.Item label="문서타입">
            {approval.documentType === 'EXPENSE_REPORT' ? '지출결의서' : approval.documentType}
          </Descriptions.Item>
          <Descriptions.Item label="상태">
            {getStatusTag(approval.status)}
          </Descriptions.Item>
          <Descriptions.Item label="기안자">
            {approval.drafterName} ({approval.drafterPosition})
          </Descriptions.Item>
          <Descriptions.Item label="부서">
            {approval.drafterDepartmentName}
          </Descriptions.Item>
          <Descriptions.Item label="기안일시">
            {dayjs(approval.createdAt).format('YYYY-MM-DD HH:mm:ss')}
          </Descriptions.Item>
          <Descriptions.Item label="수정일시">
            {dayjs(approval.updatedAt).format('YYYY-MM-DD HH:mm:ss')}
          </Descriptions.Item>
        </Descriptions>
      </Card>

      {approval.expenseReport && (
        <Card title="지출결의서" style={{ marginBottom: 16 }}>
          <Descriptions bordered column={2} style={{ marginBottom: 16 }}>
            <Descriptions.Item label="품의번호" span={2}>
              {approval.documentNumber}
            </Descriptions.Item>
            <Descriptions.Item label="기안부서">
              {approval.drafterDepartmentName}
            </Descriptions.Item>
            <Descriptions.Item label="기안자">
              {approval.drafterName}
            </Descriptions.Item>
            <Descriptions.Item label="수신/맡참조">
              {approval.expenseReport.purpose || '-'}
            </Descriptions.Item>
            <Descriptions.Item label="시행자">
              {approval.expenseReport.category || '-'}
            </Descriptions.Item>
            <Descriptions.Item label="시행일자" span={2}>
              {dayjs(approval.expenseReport.expenseDate).format('YYYY-MM-DD')}
            </Descriptions.Item>
            <Descriptions.Item label="제목" span={2}>
              {approval.title}
            </Descriptions.Item>
          </Descriptions>

          <Divider orientation="left">지출 내역</Divider>
          <div
            className="expense-description"
            style={{
              padding: '16px',
              border: '1px solid #d9d9d9',
              borderRadius: '4px',
              minHeight: '300px',
              backgroundColor: '#fafafa'
            }}
            dangerouslySetInnerHTML={{ __html: approval.expenseReport.description || '' }}
          />

          {approval.expenseReport.attachmentPaths && (
            <>
              <Divider orientation="left">첨부파일</Divider>
              <div style={{ padding: '16px', border: '1px solid #d9d9d9', borderRadius: '4px' }}>
                {approval.expenseReport.attachmentPaths.split(',').filter(path => path).map((path, index) => {
                  const filename = path.split('/').pop() || `파일${index + 1}`;
                  return (
                    <div key={index} style={{ marginBottom: 8 }}>
                      <a href={`/api/files${path}`} target="_blank" rel="noopener noreferrer">
                        📎 {filename}
                      </a>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </Card>
      )}

      <Card title="결재선" style={{ marginBottom: 16 }}>
        <Table
          dataSource={approval.approvalLines}
          columns={approvalLineColumns}
          rowKey="id"
          pagination={false}
        />
      </Card>

      <div className="no-print">
        {canApprove() && (
          <Space style={{ width: '100%', justifyContent: 'center', marginBottom: 16 }}>
            <Button
              danger
              icon={<CloseOutlined />}
              onClick={() => setIsRejectModalVisible(true)}
            >
              반려
            </Button>
            <Button
              type="primary"
              icon={<CheckOutlined />}
              onClick={() => setIsApproveModalVisible(true)}
            >
              승인
            </Button>
          </Space>
        )}

        <Divider />

        <Space style={{ width: '100%', justifyContent: 'center' }}>
          <Button onClick={() => navigate(-1)}>
            목록으로
          </Button>
        </Space>
      </div>

      <Modal
        title="결재 승인"
        open={isApproveModalVisible}
        onOk={handleApprove}
        onCancel={() => setIsApproveModalVisible(false)}
        confirmLoading={processing}
      >
        <p>이 문서를 승인하시겠습니까?</p>
        <TextArea
          rows={4}
          placeholder="의견을 입력하세요 (선택사항)"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />
      </Modal>

      <Modal
        title="결재 반려"
        open={isRejectModalVisible}
        onOk={handleReject}
        onCancel={() => setIsRejectModalVisible(false)}
        confirmLoading={processing}
      >
        <p>이 문서를 반려하시겠습니까?</p>
        <TextArea
          rows={4}
          placeholder="반려 사유를 입력하세요 (필수)"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />
      </Modal>
    </div>
  );
}

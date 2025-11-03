import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Form, Input, DatePicker, Button, Card, message, Table, Space, Modal, Row, Col, Upload, InputNumber, Tag } from 'antd';
import { PlusOutlined, DeleteOutlined, UploadOutlined } from '@ant-design/icons';
import type { UploadFile } from 'antd/es/upload/interface';
import { approvalService } from '@/services/approvalService';
import { userService } from '@/services/userService';
import { ApprovalCreateRequest, User } from '@/types';
import { useAuthStore } from '@/store/authStore';
import dayjs, { Dayjs } from 'dayjs';

const { TextArea } = Input;

interface ApprovalLineFormData {
  approverId: number;
  approverName?: string;
  sequence: number;
}

interface ExpenseItem {
  key: number;
  useDate: Dayjs | null;
  payee: string;
  accountCode: string;
  transactionType: string;
  description: string;
  amount: number;
}

interface SimpleUser {
  id: number;
  name: string;
  position: string;
  departmentName: string;
}

export default function ApprovalCreatePage() {
  const navigate = useNavigate();
  const { user: currentUser } = useAuthStore();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [users, setUsers] = useState<User[]>([]);
  const [approvalLines, setApprovalLines] = useState<ApprovalLineFormData[]>([]);
  const [isApproverModalVisible, setIsApproverModalVisible] = useState(false);
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const [expenseItems, setExpenseItems] = useState<ExpenseItem[]>([
    { key: 1, useDate: null, payee: '', accountCode: '', transactionType: '', description: '', amount: 0 },
    { key: 2, useDate: null, payee: '', accountCode: '', transactionType: '', description: '', amount: 0 },
    { key: 3, useDate: null, payee: '', accountCode: '', transactionType: '', description: '', amount: 0 },
    { key: 4, useDate: null, payee: '', accountCode: '', transactionType: '', description: '', amount: 0 },
    { key: 5, useDate: null, payee: '', accountCode: '', transactionType: '', description: '', amount: 0 },
  ]);
  const [specialNotes, setSpecialNotes] = useState('');
  const [paymentAgency, setPaymentAgency] = useState('');
  const [recipient, setRecipient] = useState('');
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountHolder, setAccountHolder] = useState('');
  const [isRecipientModalVisible, setIsRecipientModalVisible] = useState(false);
  const [isExecutorModalVisible, setIsExecutorModalVisible] = useState(false);
  const [selectedRecipients, setSelectedRecipients] = useState<SimpleUser[]>([]);
  const [selectedExecutors, setSelectedExecutors] = useState<SimpleUser[]>([]);

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      const data = await userService.getAllUsers();
      setUsers(data);
    } catch (error) {
      message.error('사용자 목록을 불러오는데 실패했습니다.');
    }
  };

  const handleAddApprover = (userId: number) => {
    const user = users.find(u => u.id === userId);
    if (!user) return;

    if (approvalLines.some(line => line.approverId === userId)) {
      message.warning('이미 추가된 결재자입니다.');
      return;
    }

    const newLine: ApprovalLineFormData = {
      approverId: userId,
      approverName: `${user.name} (${user.position})`,
      sequence: approvalLines.length + 1,
    };

    setApprovalLines([...approvalLines, newLine]);
    setIsApproverModalVisible(false);
  };

  const handleRemoveApprover = (sequence: number) => {
    const newLines = approvalLines
      .filter(line => line.sequence !== sequence)
      .map((line, index) => ({ ...line, sequence: index + 1 }));
    setApprovalLines(newLines);
  };

  const handleAddRecipient = (user: User) => {
    if (!selectedRecipients.find(u => u.id === user.id)) {
      const simpleUser: SimpleUser = {
        id: user.id,
        name: user.name,
        position: user.position,
        departmentName: user.departmentName
      };
      const newRecipients = [...selectedRecipients, simpleUser];
      setSelectedRecipients(newRecipients);
      const value = newRecipients.map(u => `${u.name}(${u.position})`).join(', ');
      form.setFieldsValue({ recipients: value });
    }
  };

  const handleRemoveRecipient = (userId: number) => {
    const newRecipients = selectedRecipients.filter(u => u.id !== userId);
    setSelectedRecipients(newRecipients);
    const value = newRecipients.map(u => `${u.name}(${u.position})`).join(', ');
    form.setFieldsValue({ recipients: value });
  };

  const handleAddExecutor = (user: User) => {
    if (!selectedExecutors.find(u => u.id === user.id)) {
      const simpleUser: SimpleUser = {
        id: user.id,
        name: user.name,
        position: user.position,
        departmentName: user.departmentName
      };
      const newExecutors = [...selectedExecutors, simpleUser];
      setSelectedExecutors(newExecutors);
      const value = newExecutors.map(u => `${u.name}(${u.position})`).join(', ');
      form.setFieldsValue({ executor: value });
    }
  };

  const handleRemoveExecutor = (userId: number) => {
    const newExecutors = selectedExecutors.filter(u => u.id !== userId);
    setSelectedExecutors(newExecutors);
    const value = newExecutors.map(u => `${u.name}(${u.position})`).join(', ');
    form.setFieldsValue({ executor: value });
  };

  const handleAddExpenseRow = () => {
    const newKey = Math.max(...expenseItems.map(item => item.key), 0) + 1;
    setExpenseItems([
      ...expenseItems,
      { key: newKey, useDate: null, payee: '', accountCode: '', transactionType: '', description: '', amount: 0 }
    ]);
  };

  const handleRemoveExpenseRow = (key: number) => {
    if (expenseItems.length <= 1) {
      message.warning('최소 1개의 항목은 있어야 합니다.');
      return;
    }
    setExpenseItems(expenseItems.filter(item => item.key !== key));
  };

  const handleExpenseItemChange = (key: number, field: keyof ExpenseItem, value: any) => {
    setExpenseItems(expenseItems.map(item =>
      item.key === key ? { ...item, [field]: value } : item
    ));
  };

  const getTotalAmount = () => {
    return expenseItems.reduce((sum, item) => sum + (item.amount || 0), 0);
  };

  const handleSubmit = async (isDraft: boolean) => {
    try {
      const values = await form.validateFields();

      if (approvalLines.length === 0) {
        message.error('결재선을 추가해주세요.');
        return;
      }

      setLoading(true);

      // 파일 업로드 처리
      let uploadedPaths: string[] = [];
      if (fileList.length > 0) {
        try {
          const uploadPromises = fileList.map(file => {
            if (file.originFileObj) {
              return approvalService.uploadExpenseAttachment(file.originFileObj);
            }
            return Promise.resolve('');
          });
          uploadedPaths = await Promise.all(uploadPromises);
          uploadedPaths = uploadedPaths.filter(path => path !== '');
        } catch (error) {
          message.error('파일 업로드에 실패했습니다.');
          setLoading(false);
          return;
        }
      }

      // 지출 내역을 HTML로 변환
      const expenseTableHtml = generateExpenseHtml();

      const request: ApprovalCreateRequest = {
        title: values.title,
        documentType: 'EXPENSE_REPORT',
        approvalLines: approvalLines.map(line => ({
          approverId: line.approverId,
          sequence: line.sequence,
        })),
        expenseReport: {
          purpose: values.recipients || '',
          amount: getTotalAmount(),
          expenseDate: values.expenseDate && values.expenseDate[0] ? values.expenseDate[0].format('YYYY-MM-DD') : dayjs().format('YYYY-MM-DD'),
          description: expenseTableHtml,
          category: values.executor || '',
          attachmentPaths: uploadedPaths.join(','), // 쉼표로 구분된 파일 경로
        },
        isDraft,
      };

      await approvalService.createApproval(request);
      message.success(isDraft ? '임시저장되었습니다.' : '결재가 상신되었습니다.');
      navigate('/approvals/my-drafts');
    } catch (error: any) {
      if (error.errorFields) {
        message.error('필수 항목을 입력해주세요.');
      } else {
        message.error('결재 생성에 실패했습니다.');
      }
    } finally {
      setLoading(false);
    }
  };

  const generateExpenseHtml = () => {
    let html = `
<table style="width: 100%; border-collapse: collapse; border: 1px solid #000;">
  <thead>
    <tr style="background-color: #f0f0f0;">
      <th style="border: 1px solid #000; padding: 8px; text-align: center; width: 12%;">사용일자</th>
      <th style="border: 1px solid #000; padding: 8px; text-align: center; width: 15%;">지급처</th>
      <th style="border: 1px solid #000; padding: 8px; text-align: center; width: 12%;">계정과목</th>
      <th style="border: 1px solid #000; padding: 8px; text-align: center; width: 18%;">매입/매출/입금·출금</th>
      <th style="border: 1px solid #000; padding: 8px; text-align: center; width: 28%;">거래내용</th>
      <th style="border: 1px solid #000; padding: 8px; text-align: center; width: 15%;">금액</th>
    </tr>
  </thead>
  <tbody>`;

    expenseItems.forEach(item => {
      html += `
    <tr>
      <td style="border: 1px solid #000; padding: 8px;">${item.useDate ? item.useDate.format('YYYY-MM-DD') : ''}</td>
      <td style="border: 1px solid #000; padding: 8px;">${item.payee}</td>
      <td style="border: 1px solid #000; padding: 8px;">${item.accountCode}</td>
      <td style="border: 1px solid #000; padding: 8px;">${item.transactionType}</td>
      <td style="border: 1px solid #000; padding: 8px;">${item.description}</td>
      <td style="border: 1px solid #000; padding: 8px; text-align: right;">₩ ${item.amount.toLocaleString()}</td>
    </tr>`;
    });

    html += `
    <tr style="background-color: #f5f5f5; font-weight: bold;">
      <td colspan="5" style="border: 1px solid #000; padding: 8px; text-align: center;">합계</td>
      <td style="border: 1px solid #000; padding: 8px; text-align: right;">₩ ${getTotalAmount().toLocaleString()}</td>
    </tr>
  </tbody>
</table>
<br/>
<p><strong>특기사항:</strong> ${specialNotes}</p>
<p><strong>지급기관:</strong> ${paymentAgency} &nbsp;&nbsp; <strong>영수인:</strong> ${recipient}</p>
<p><strong>송금구좌:</strong> ${bankName}은행 NO: ${accountNumber} 예금주: ${accountHolder}</p>`;

    return html;
  };

  const approverColumns = [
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
    },
    {
      title: '작업',
      key: 'action',
      width: 100,
      render: (_: any, record: ApprovalLineFormData) => (
        <Button
          type="link"
          danger
          icon={<DeleteOutlined />}
          onClick={() => handleRemoveApprover(record.sequence)}
        >
          삭제
        </Button>
      ),
    },
  ];

  const expenseColumns = [
    {
      title: '사용일자',
      dataIndex: 'useDate',
      key: 'useDate',
      width: '12%',
      render: (_: any, record: ExpenseItem) => (
        <DatePicker
          value={record.useDate}
          onChange={(date) => handleExpenseItemChange(record.key, 'useDate', date)}
          style={{ width: '100%' }}
          format="YYYY-MM-DD"
        />
      ),
    },
    {
      title: '지급처',
      dataIndex: 'payee',
      key: 'payee',
      width: '12%',
      render: (_: any, record: ExpenseItem) => (
        <Input
          value={record.payee}
          onChange={(e) => handleExpenseItemChange(record.key, 'payee', e.target.value)}
          placeholder="지급처"
        />
      ),
    },
    {
      title: '계정과목',
      dataIndex: 'accountCode',
      key: 'accountCode',
      width: '12%',
      render: (_: any, record: ExpenseItem) => (
        <Input
          value={record.accountCode}
          onChange={(e) => handleExpenseItemChange(record.key, 'accountCode', e.target.value)}
          placeholder="계정과목"
        />
      ),
    },
    {
      title: '매입/매출/입금·출금',
      dataIndex: 'transactionType',
      key: 'transactionType',
      width: '15%',
      render: (_: any, record: ExpenseItem) => (
        <Input
          value={record.transactionType}
          onChange={(e) => handleExpenseItemChange(record.key, 'transactionType', e.target.value)}
          placeholder="거래유형"
        />
      ),
    },
    {
      title: '거래내용',
      dataIndex: 'description',
      key: 'description',
      width: '25%',
      render: (_: any, record: ExpenseItem) => (
        <Input
          value={record.description}
          onChange={(e) => handleExpenseItemChange(record.key, 'description', e.target.value)}
          placeholder="거래내용"
        />
      ),
    },
    {
      title: '금액',
      dataIndex: 'amount',
      key: 'amount',
      width: '15%',
      render: (_: any, record: ExpenseItem) => (
        <InputNumber
          value={record.amount}
          onChange={(value) => handleExpenseItemChange(record.key, 'amount', value || 0)}
          style={{ width: '100%' }}
          formatter={(value) => `₩ ${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
          parser={(value) => value!.replace(/₩\s?|(,*)/g, '') as any}
        />
      ),
    },
    {
      title: '작업',
      key: 'action',
      width: '8%',
      render: (_: any, record: ExpenseItem) => (
        <Button
          type="link"
          danger
          icon={<DeleteOutlined />}
          onClick={() => handleRemoveExpenseRow(record.key)}
        >
          삭제
        </Button>
      ),
    },
  ];

  return (
    <div>
      <Card title="지출결의서 작성" style={{ marginBottom: 16 }}>
        <Form
          form={form}
          layout="horizontal"
          initialValues={{
            expenseDate: [dayjs(), dayjs()],
          }}
          labelCol={{ span: 4 }}
          wrapperCol={{ span: 20 }}
        >
          <Form.Item
            label="품의번호"
            name="documentNumber"
          >
            <Input
              placeholder={`예: ${currentUser?.departmentName || '개발팀'}-${dayjs().format('YYYY')}-00001`}
              disabled
              style={{ backgroundColor: '#f5f5f5' }}
            />
          </Form.Item>

          <Form.Item
            label="기안부서"
            name="department"
          >
            <Input
              placeholder={`예: ${currentUser?.departmentName || '개발팀'}`}
              disabled
              style={{ backgroundColor: '#f5f5f5' }}
            />
          </Form.Item>

          <Form.Item
            label="기안자"
            name="drafter"
          >
            <Input
              placeholder={`예: ${currentUser?.name || '홍길동'} (${currentUser?.position || '차장'})`}
              disabled
              style={{ backgroundColor: '#f5f5f5' }}
            />
          </Form.Item>

          <Form.Item
            label="수신/맡참조"
            name="recipients"
          >
            <div style={{ border: '1px solid #d9d9d9', borderRadius: '6px', padding: '8px', minHeight: '40px', backgroundColor: '#fff' }}>
              <Space size={[8, 8]} wrap>
                {selectedRecipients.map(user => (
                  <Tag
                    key={user.id}
                    closable
                    onClose={() => handleRemoveRecipient(user.id)}
                    style={{ marginRight: 0 }}
                  >
                    {user.name} ({user.position}) - {user.departmentName}
                  </Tag>
                ))}
                <Button
                  type="dashed"
                  size="small"
                  icon={<PlusOutlined />}
                  onClick={() => setIsRecipientModalVisible(true)}
                >
                  추가
                </Button>
              </Space>
              {selectedRecipients.length === 0 && (
                <span style={{ color: '#999', fontSize: '14px' }}>수신자를 추가해주세요</span>
              )}
            </div>
          </Form.Item>

          <Form.Item
            label="시행자"
            name="executor"
          >
            <div style={{ border: '1px solid #d9d9d9', borderRadius: '6px', padding: '8px', minHeight: '40px', backgroundColor: '#fff' }}>
              <Space size={[8, 8]} wrap>
                {selectedExecutors.map(user => (
                  <Tag
                    key={user.id}
                    closable
                    onClose={() => handleRemoveExecutor(user.id)}
                    style={{ marginRight: 0 }}
                  >
                    {user.name} ({user.position}) - {user.departmentName}
                  </Tag>
                ))}
                <Button
                  type="dashed"
                  size="small"
                  icon={<PlusOutlined />}
                  onClick={() => setIsExecutorModalVisible(true)}
                >
                  추가
                </Button>
              </Space>
              {selectedExecutors.length === 0 && (
                <span style={{ color: '#999', fontSize: '14px' }}>시행자를 추가해주세요</span>
              )}
            </div>
          </Form.Item>

          <Form.Item
            label="시행일자"
            name="expenseDate"
            rules={[{ required: true, message: '시행일자를 선택해주세요' }]}
          >
            <DatePicker.RangePicker style={{ width: '100%' }} />
          </Form.Item>

          <Form.Item
            label="제목"
            name="title"
            rules={[{ required: true, message: '제목을 입력해주세요' }]}
          >
            <Input placeholder="예: 2024년 1월 회식비 지출" style={{ backgroundColor: '#fffbf0' }} />
          </Form.Item>
        </Form>
      </Card>

      <Card title="지출 내역" style={{ marginBottom: 16 }}>
        <Table
          dataSource={expenseItems}
          columns={expenseColumns}
          rowKey="key"
          pagination={false}
          bordered
          summary={() => (
            <Table.Summary fixed>
              <Table.Summary.Row style={{ backgroundColor: '#fafafa', fontWeight: 'bold' }}>
                <Table.Summary.Cell index={0} colSpan={5} align="center">
                  합계
                </Table.Summary.Cell>
                <Table.Summary.Cell index={1} colSpan={2} align="right">
                  ₩ {getTotalAmount().toLocaleString()}
                </Table.Summary.Cell>
              </Table.Summary.Row>
            </Table.Summary>
          )}
        />
        <Button
          type="dashed"
          onClick={handleAddExpenseRow}
          block
          icon={<PlusOutlined />}
          style={{ marginTop: 16 }}
        >
          행 추가
        </Button>

        <div style={{ marginTop: 24 }}>
          <Row gutter={[16, 16]}>
            <Col span={24}>
              <strong>특기사항:</strong>
              <TextArea
                rows={3}
                value={specialNotes}
                onChange={(e) => setSpecialNotes(e.target.value)}
                placeholder="특기사항을 입력하세요"
                style={{ marginTop: 8 }}
              />
            </Col>
            <Col span={12}>
              <strong>지급기관:</strong>
              <Input
                value={paymentAgency}
                onChange={(e) => setPaymentAgency(e.target.value)}
                placeholder="지급기관"
                style={{ marginTop: 8 }}
              />
            </Col>
            <Col span={12}>
              <strong>영수인:</strong>
              <Input
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
                placeholder="영수인"
                style={{ marginTop: 8 }}
              />
            </Col>
            <Col span={8}>
              <strong>은행:</strong>
              <Input
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                placeholder="은행명"
                style={{ marginTop: 8 }}
              />
            </Col>
            <Col span={8}>
              <strong>계좌번호:</strong>
              <Input
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                placeholder="계좌번호"
                style={{ marginTop: 8 }}
              />
            </Col>
            <Col span={8}>
              <strong>예금주:</strong>
              <Input
                value={accountHolder}
                onChange={(e) => setAccountHolder(e.target.value)}
                placeholder="예금주"
                style={{ marginTop: 8 }}
              />
            </Col>
          </Row>
        </div>
      </Card>

      <Card title="첨부파일" style={{ marginBottom: 16 }}>
        <Upload
          fileList={fileList}
          onChange={({ fileList: newFileList }) => setFileList(newFileList)}
          beforeUpload={() => false}
          multiple
        >
          <Button icon={<UploadOutlined />}>영수증 및 첨부파일 업로드</Button>
        </Upload>
        <div style={{ marginTop: 8, color: '#999', fontSize: '12px' }}>
          영수증, 세금계산서 등을 첨부하세요 (최대 200MB)
        </div>
      </Card>

      <Card
        title="결재선"
        extra={
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => setIsApproverModalVisible(true)}
          >
            결재자 추가
          </Button>
        }
        style={{ marginBottom: 16 }}
      >
        <Table
          dataSource={approvalLines}
          columns={approverColumns}
          rowKey="sequence"
          pagination={false}
          locale={{ emptyText: '결재자를 추가해주세요' }}
        />
      </Card>

      <Space style={{ width: '100%', justifyContent: 'center' }}>
        <Button onClick={() => navigate(-1)}>
          취소
        </Button>
        <Button onClick={() => handleSubmit(true)} loading={loading}>
          임시저장
        </Button>
        <Button type="primary" onClick={() => handleSubmit(false)} loading={loading}>
          결재 상신
        </Button>
      </Space>

      <Modal
        title="결재자 선택"
        open={isApproverModalVisible}
        onCancel={() => setIsApproverModalVisible(false)}
        footer={null}
        width={600}
      >
        <Table
          dataSource={users}
          rowKey="id"
          pagination={false}
          columns={[
            {
              title: '이름',
              dataIndex: 'name',
              key: 'name',
            },
            {
              title: '직급',
              dataIndex: 'position',
              key: 'position',
            },
            {
              title: '부서',
              dataIndex: 'departmentName',
              key: 'departmentName',
            },
            {
              title: '작업',
              key: 'action',
              render: (_: any, record: User) => (
                <Button
                  type="primary"
                  size="small"
                  onClick={() => handleAddApprover(record.id)}
                >
                  추가
                </Button>
              ),
            },
          ]}
        />
      </Modal>

      <Modal
        title="수신/참조 선택"
        open={isRecipientModalVisible}
        onCancel={() => setIsRecipientModalVisible(false)}
        footer={[
          <Button key="close" onClick={() => setIsRecipientModalVisible(false)}>
            닫기
          </Button>
        ]}
        width={700}
      >
        {selectedRecipients.length > 0 && (
          <div style={{ marginBottom: 16, padding: 12, background: '#f5f5f5', borderRadius: 4 }}>
            <div style={{ marginBottom: 8, fontWeight: 'bold' }}>선택된 사용자:</div>
            <Space wrap>
              {selectedRecipients.map(user => (
                <Tag
                  key={user.id}
                  closable
                  onClose={() => handleRemoveRecipient(user.id)}
                >
                  {user.name} ({user.position})
                </Tag>
              ))}
            </Space>
          </div>
        )}
        <Table
          dataSource={users}
          rowKey="id"
          pagination={false}
          size="small"
          columns={[
            {
              title: '이름',
              dataIndex: 'name',
              key: 'name',
            },
            {
              title: '직급',
              dataIndex: 'position',
              key: 'position',
            },
            {
              title: '부서',
              dataIndex: 'departmentName',
              key: 'departmentName',
            },
            {
              title: '작업',
              key: 'action',
              width: 100,
              render: (_: any, record: User) => (
                <Button
                  type={selectedRecipients.find(u => u.id === record.id) ? 'default' : 'primary'}
                  size="small"
                  onClick={() => handleAddRecipient(record)}
                  disabled={!!selectedRecipients.find(u => u.id === record.id)}
                >
                  {selectedRecipients.find(u => u.id === record.id) ? '선택됨' : '추가'}
                </Button>
              ),
            },
          ]}
        />
      </Modal>

      <Modal
        title="시행자 선택"
        open={isExecutorModalVisible}
        onCancel={() => setIsExecutorModalVisible(false)}
        footer={[
          <Button key="close" onClick={() => setIsExecutorModalVisible(false)}>
            닫기
          </Button>
        ]}
        width={700}
      >
        {selectedExecutors.length > 0 && (
          <div style={{ marginBottom: 16, padding: 12, background: '#f5f5f5', borderRadius: 4 }}>
            <div style={{ marginBottom: 8, fontWeight: 'bold' }}>선택된 사용자:</div>
            <Space wrap>
              {selectedExecutors.map(user => (
                <Tag
                  key={user.id}
                  closable
                  onClose={() => handleRemoveExecutor(user.id)}
                >
                  {user.name} ({user.position})
                </Tag>
              ))}
            </Space>
          </div>
        )}
        <Table
          dataSource={users}
          rowKey="id"
          pagination={false}
          size="small"
          columns={[
            {
              title: '이름',
              dataIndex: 'name',
              key: 'name',
            },
            {
              title: '직급',
              dataIndex: 'position',
              key: 'position',
            },
            {
              title: '부서',
              dataIndex: 'departmentName',
              key: 'departmentName',
            },
            {
              title: '작업',
              key: 'action',
              width: 100,
              render: (_: any, record: User) => (
                <Button
                  type={selectedExecutors.find(u => u.id === record.id) ? 'default' : 'primary'}
                  size="small"
                  onClick={() => handleAddExecutor(record)}
                  disabled={!!selectedExecutors.find(u => u.id === record.id)}
                >
                  {selectedExecutors.find(u => u.id === record.id) ? '선택됨' : '추가'}
                </Button>
              ),
            },
          ]}
        />
      </Modal>
    </div>
  );
}

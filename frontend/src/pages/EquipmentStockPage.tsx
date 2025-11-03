import { useEffect, useState } from 'react';
import { Table, Card, Button, Modal, Form, Input, Select, DatePicker, message, Space, Tag } from 'antd';
import { PlusOutlined, ExportOutlined, StopOutlined, DownloadOutlined } from '@ant-design/icons';
import { equipmentService } from '@/services/equipmentService';
import { userService } from '@/services/userService';
import { Equipment, EquipmentCreateRequest, EquipmentIssueRequest, EquipmentDisposeRequest, User } from '@/types';
import { useAuthStore } from '@/store/authStore';
import dayjs from 'dayjs';
import type { TableRowSelection } from 'antd/es/table/interface';

const categoryOptions = [
  { value: 'DESKTOP', label: '데스크탑' },
  { value: 'MONITOR', label: '모니터' },
  { value: 'NOTEBOOK', label: '노트북' },
  { value: 'PROJECTOR', label: '프로젝터' },
  { value: 'PHONE', label: '핸드폰' },
  { value: 'PRINTER', label: '프린터' },
  { value: 'USB_HUB', label: 'USB허브' },
  { value: 'ETC', label: '기타장비' },
];

export default function EquipmentStockPage() {
  const { user: currentUser } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [equipments, setEquipments] = useState<Equipment[]>([]);
  const [filteredEquipments, setFilteredEquipments] = useState<Equipment[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);

  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [searchText, setSearchText] = useState<string>('');

  const [isCreateModalVisible, setIsCreateModalVisible] = useState(false);
  const [isIssueModalVisible, setIsIssueModalVisible] = useState(false);
  const [isBulkIssueModalVisible, setIsBulkIssueModalVisible] = useState(false);
  const [isDisposeModalVisible, setIsDisposeModalVisible] = useState(false);
  const [selectedEquipment, setSelectedEquipment] = useState<Equipment | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [createForm] = Form.useForm();
  const [issueForm] = Form.useForm();
  const [bulkIssueForm] = Form.useForm();
  const [disposeForm] = Form.useForm();

  const isAdminOrManager = currentUser?.role === 'ADMIN' || currentUser?.role === 'MANAGER';

  useEffect(() => {
    loadEquipments();
    loadUsers();
  }, []);

  useEffect(() => {
    // 필터링 로직
    let filtered = [...equipments];

    // 분류 필터
    if (categoryFilter !== 'ALL') {
      filtered = filtered.filter(eq => eq.category === categoryFilter);
    }

    // 검색어 필터 (장비번호, 구매자)
    if (searchText) {
      const search = searchText.toLowerCase();
      filtered = filtered.filter(eq =>
        eq.equipmentNumber?.toLowerCase().includes(search) ||
        eq.purchaser?.toLowerCase().includes(search)
      );
    }

    setFilteredEquipments(filtered);
  }, [equipments, categoryFilter, searchText]);

  const loadEquipments = async () => {
    try {
      const data = await equipmentService.getStockEquipments();
      setEquipments(data);
    } catch (error) {
      message.error('재고 목록을 불러오는데 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const loadUsers = async () => {
    try {
      const data = await userService.getAllUsers();
      setUsers(data);
    } catch (error) {
      message.error('사용자 목록을 불러오는데 실패했습니다.');
    }
  };

  const handleOpenCreateModal = () => {
    setIsCreateModalVisible(true);
    createForm.resetFields();
  };

  const handleCreateEquipment = async (values: any) => {
    setSubmitting(true);
    try {
      const request: EquipmentCreateRequest = {
        category: values.category,
        manufacturer: values.manufacturer,
        modelName: values.modelName,
        purchaser: values.purchaser,
        purchaseDate: values.purchaseDate ? values.purchaseDate.format('YYYY-MM-DD') : undefined,
      };
      await equipmentService.createEquipment(request);
      message.success('장비가 성공적으로 등록되었습니다.');
      setIsCreateModalVisible(false);
      createForm.resetFields();
      loadEquipments();
    } catch (error: any) {
      message.error(error.response?.data?.message || '장비 등록에 실패했습니다.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenIssueModal = (equipment: Equipment) => {
    setSelectedEquipment(equipment);
    setIsIssueModalVisible(true);
    issueForm.resetFields();
    issueForm.setFieldsValue({ issueDate: dayjs() });
  };

  const handleIssueEquipment = async (values: any) => {
    if (!selectedEquipment) return;

    setSubmitting(true);
    try {
      const request: EquipmentIssueRequest = {
        userId: values.userId,
        issueDate: values.issueDate.format('YYYY-MM-DD'),
        reason: values.reason,
        notes: values.notes,
      };
      await equipmentService.issueEquipment(selectedEquipment.id, request);
      message.success('장비가 성공적으로 분출되었습니다.');
      setIsIssueModalVisible(false);
      issueForm.resetFields();
      setSelectedEquipment(null);
      loadEquipments();
    } catch (error: any) {
      message.error(error.response?.data?.message || '장비 분출에 실패했습니다.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenBulkIssueModal = () => {
    if (selectedRowKeys.length === 0) {
      message.warning('분출할 장비를 선택해주세요.');
      return;
    }
    setIsBulkIssueModalVisible(true);
    bulkIssueForm.resetFields();
    bulkIssueForm.setFieldsValue({ issueDate: dayjs() });
  };

  const handleBulkIssueEquipments = async (values: any) => {
    setSubmitting(true);
    try {
      const request = {
        equipmentIds: selectedRowKeys.map(key => Number(key)),
        userId: values.userId,
        issueDate: values.issueDate.format('YYYY-MM-DD'),
        reason: values.reason,
        notes: values.notes,
      };
      await equipmentService.bulkIssueEquipments(request);
      message.success(`${selectedRowKeys.length}개의 장비가 성공적으로 분출되었습니다.`);
      setIsBulkIssueModalVisible(false);
      bulkIssueForm.resetFields();
      setSelectedRowKeys([]);
      loadEquipments();
    } catch (error: any) {
      message.error(error.response?.data?.message || '일괄 분출에 실패했습니다.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenDisposeModal = (equipment: Equipment) => {
    setSelectedEquipment(equipment);
    setIsDisposeModalVisible(true);
    disposeForm.resetFields();
    disposeForm.setFieldsValue({ disposeDate: dayjs() });
  };

  const handleDisposeEquipment = async (values: any) => {
    if (!selectedEquipment) return;

    setSubmitting(true);
    try {
      const request: EquipmentDisposeRequest = {
        disposeDate: values.disposeDate.format('YYYY-MM-DD'),
        reason: values.reason,
        notes: values.notes,
      };
      await equipmentService.disposeEquipment(selectedEquipment.id, request);
      message.success('장비가 성공적으로 폐기되었습니다.');
      setIsDisposeModalVisible(false);
      disposeForm.resetFields();
      setSelectedEquipment(null);
      loadEquipments();
    } catch (error: any) {
      message.error(error.response?.data?.message || '장비 폐기에 실패했습니다.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportExcel = async () => {
    try {
      const blob = await equipmentService.exportEquipmentsToExcel('STOCK');
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `재고현황_${new Date().toISOString().split('T')[0]}.xlsx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      message.success('엑셀 파일이 다운로드되었습니다.');
    } catch (error) {
      message.error('엑셀 내보내기에 실패했습니다.');
    }
  };

  const columns = [
    {
      title: '장비번호',
      dataIndex: 'equipmentNumber',
      key: 'equipmentNumber',
      width: 120,
    },
    {
      title: '분류',
      dataIndex: 'categoryDisplayName',
      key: 'categoryDisplayName',
      width: 100,
      render: (text: string) => <Tag color="blue">{text}</Tag>,
    },
    {
      title: '제조사',
      dataIndex: 'manufacturer',
      key: 'manufacturer',
      width: 120,
    },
    {
      title: '상품명',
      dataIndex: 'modelName',
      key: 'modelName',
      width: 200,
    },
    {
      title: '구매자',
      dataIndex: 'purchaser',
      key: 'purchaser',
      width: 100,
    },
    {
      title: '구입날짜',
      dataIndex: 'purchaseDate',
      key: 'purchaseDate',
      width: 120,
      sorter: (a: Equipment, b: Equipment) => {
        if (!a.purchaseDate) return 1;
        if (!b.purchaseDate) return -1;
        return new Date(a.purchaseDate).getTime() - new Date(b.purchaseDate).getTime();
      },
      defaultSortOrder: 'descend' as const,
    },
    {
      title: '상태',
      dataIndex: 'statusDisplayName',
      key: 'statusDisplayName',
      width: 80,
      render: (text: string) => <Tag color="green">{text}</Tag>,
    },
    {
      title: '작업',
      key: 'action',
      width: 180,
      render: (_: any, record: Equipment) => {
        if (!isAdminOrManager) return null;

        return (
          <Space size="small">
            <Button
              type="link"
              size="small"
              icon={<ExportOutlined />}
              onClick={() => handleOpenIssueModal(record)}
            >
              분출
            </Button>
            <Button
              type="link"
              size="small"
              danger
              icon={<StopOutlined />}
              onClick={() => handleOpenDisposeModal(record)}
            >
              폐기
            </Button>
          </Space>
        );
      },
    },
  ];

  const rowSelection: TableRowSelection<Equipment> = {
    selectedRowKeys,
    onChange: (selectedKeys) => {
      setSelectedRowKeys(selectedKeys);
    },
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h1>재고 현황</h1>
        {isAdminOrManager && (
          <Space>
            <Button
              icon={<DownloadOutlined />}
              onClick={handleExportExcel}
            >
              엑셀 내보내기
            </Button>
            {selectedRowKeys.length > 0 && (
              <Button
                type="default"
                icon={<ExportOutlined />}
                onClick={handleOpenBulkIssueModal}
              >
                일괄 분출 ({selectedRowKeys.length}개)
              </Button>
            )}
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={handleOpenCreateModal}
            >
              장비 등록
            </Button>
          </Space>
        )}
      </div>

      {/* 검색 필터 */}
      <Card style={{ marginBottom: 16 }}>
        <Space size="middle" wrap>
          <Select
            value={categoryFilter}
            onChange={setCategoryFilter}
            style={{ width: 150 }}
            placeholder="분류 선택"
          >
            <Select.Option value="ALL">전체</Select.Option>
            {categoryOptions.map(opt => (
              <Select.Option key={opt.value} value={opt.value}>{opt.label}</Select.Option>
            ))}
          </Select>
          <Input
            placeholder="장비번호, 구매자 검색"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            style={{ width: 250 }}
            allowClear
          />
          <span style={{ color: '#999' }}>총 {filteredEquipments.length}개</span>
        </Space>
      </Card>

      <Card>
        <Table
          dataSource={filteredEquipments}
          columns={columns}
          rowKey="id"
          loading={loading}
          pagination={{ pageSize: 10 }}
          rowSelection={isAdminOrManager ? rowSelection : undefined}
        />
      </Card>

      {/* 장비 등록 모달 */}
      <Modal
        title="장비 등록"
        open={isCreateModalVisible}
        onCancel={() => {
          setIsCreateModalVisible(false);
          createForm.resetFields();
        }}
        onOk={() => createForm.submit()}
        confirmLoading={submitting}
        width={600}
      >
        <Form
          form={createForm}
          layout="vertical"
          onFinish={handleCreateEquipment}
        >
          <Form.Item
            label="분류"
            name="category"
            rules={[{ required: true, message: '분류를 선택해주세요' }]}
          >
            <Select placeholder="분류 선택" options={categoryOptions} />
          </Form.Item>

          <Form.Item label="제조사" name="manufacturer">
            <Input placeholder="제조사" />
          </Form.Item>

          <Form.Item label="상품명" name="modelName">
            <Input placeholder="상품명" />
          </Form.Item>

          <Form.Item label="구매자" name="purchaser">
            <Input placeholder="구매자" />
          </Form.Item>

          <Form.Item label="구입날짜" name="purchaseDate">
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
        </Form>
      </Modal>

      {/* 장비 분출 모달 */}
      <Modal
        title={`장비 분출 - ${selectedEquipment?.equipmentNumber}`}
        open={isIssueModalVisible}
        onCancel={() => {
          setIsIssueModalVisible(false);
          issueForm.resetFields();
          setSelectedEquipment(null);
        }}
        onOk={() => issueForm.submit()}
        confirmLoading={submitting}
        width={600}
      >
        <Form
          form={issueForm}
          layout="vertical"
          onFinish={handleIssueEquipment}
        >
          <Form.Item
            label="사용자"
            name="userId"
            rules={[{ required: true, message: '사용자를 선택해주세요' }]}
          >
            <Select placeholder="사용자 선택" showSearch filterOption={(input, option) =>
              String(option?.label ?? '').toLowerCase().includes(input.toLowerCase())
            }>
              {users.map(user => (
                <Select.Option key={user.id} value={user.id} label={user.name}>
                  {user.name} ({user.position}) - {user.departmentName}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item
            label="분출 날짜"
            name="issueDate"
            rules={[{ required: true, message: '분출 날짜를 선택해주세요' }]}
          >
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>

          <Form.Item label="분출 사유" name="reason">
            <Input.TextArea rows={3} placeholder="분출 사유를 입력해주세요" />
          </Form.Item>

          <Form.Item label="비고" name="notes">
            <Input.TextArea rows={2} placeholder="비고 (선택사항)" />
          </Form.Item>
        </Form>
      </Modal>

      {/* 일괄 분출 모달 */}
      <Modal
        title={`일괄 분출 - ${selectedRowKeys.length}개 장비`}
        open={isBulkIssueModalVisible}
        onCancel={() => {
          setIsBulkIssueModalVisible(false);
          bulkIssueForm.resetFields();
        }}
        onOk={() => bulkIssueForm.submit()}
        confirmLoading={submitting}
        width={600}
      >
        <Form
          form={bulkIssueForm}
          layout="vertical"
          onFinish={handleBulkIssueEquipments}
        >
          <Form.Item
            label="사용자"
            name="userId"
            rules={[{ required: true, message: '사용자를 선택해주세요' }]}
          >
            <Select placeholder="사용자 선택" showSearch filterOption={(input, option) =>
              String(option?.label ?? '').toLowerCase().includes(input.toLowerCase())
            }>
              {users.map(user => (
                <Select.Option key={user.id} value={user.id} label={user.name}>
                  {user.name} ({user.position}) - {user.departmentName}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item
            label="분출 날짜"
            name="issueDate"
            rules={[{ required: true, message: '분출 날짜를 선택해주세요' }]}
          >
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>

          <Form.Item label="분출 사유" name="reason">
            <Input.TextArea rows={3} placeholder="분출 사유를 입력해주세요" />
          </Form.Item>

          <Form.Item label="비고" name="notes">
            <Input.TextArea rows={2} placeholder="비고 (선택사항)" />
          </Form.Item>
        </Form>
      </Modal>

      {/* 장비 폐기 모달 */}
      <Modal
        title={`장비 폐기 - ${selectedEquipment?.equipmentNumber}`}
        open={isDisposeModalVisible}
        onCancel={() => {
          setIsDisposeModalVisible(false);
          disposeForm.resetFields();
          setSelectedEquipment(null);
        }}
        onOk={() => disposeForm.submit()}
        confirmLoading={submitting}
        width={600}
      >
        <Form
          form={disposeForm}
          layout="vertical"
          onFinish={handleDisposeEquipment}
        >
          <Form.Item
            label="폐기 날짜"
            name="disposeDate"
            rules={[{ required: true, message: '폐기 날짜를 선택해주세요' }]}
          >
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>

          <Form.Item label="폐기 사유" name="reason">
            <Input.TextArea rows={3} placeholder="폐기 사유를 입력해주세요" />
          </Form.Item>

          <Form.Item label="비고" name="notes">
            <Input.TextArea rows={2} placeholder="비고 (선택사항)" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

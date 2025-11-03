import { useEffect, useState } from 'react';
import { Table, Card, Button, Modal, Form, DatePicker, Input, message, Space, Tag, Select } from 'antd';
import { RollbackOutlined, DownloadOutlined } from '@ant-design/icons';
import { equipmentService } from '@/services/equipmentService';
import { Equipment, EquipmentReturnRequest } from '@/types';
import { useAuthStore } from '@/store/authStore';
import dayjs, { Dayjs } from 'dayjs';
import type { TableRowSelection } from 'antd/es/table/interface';

const { RangePicker } = DatePicker;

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

export default function EquipmentIssuedPage() {
  const { user: currentUser } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [equipments, setEquipments] = useState<Equipment[]>([]);
  const [filteredEquipments, setFilteredEquipments] = useState<Equipment[]>([]);
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);

  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [searchText, setSearchText] = useState<string>('');
  const [dateRange, setDateRange] = useState<[Dayjs, Dayjs] | null>(null);

  const [isReturnModalVisible, setIsReturnModalVisible] = useState(false);
  const [isBulkReturnModalVisible, setIsBulkReturnModalVisible] = useState(false);
  const [selectedEquipment, setSelectedEquipment] = useState<Equipment | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [returnForm] = Form.useForm();
  const [bulkReturnForm] = Form.useForm();

  const isAdminOrManager = currentUser?.role === 'ADMIN' || currentUser?.role === 'MANAGER';

  useEffect(() => {
    loadEquipments();
  }, []);

  useEffect(() => {
    // 필터링 로직
    let filtered = [...equipments];

    // 분류 필터
    if (categoryFilter !== 'ALL') {
      filtered = filtered.filter(eq => eq.category === categoryFilter);
    }

    // 검색어 필터 (장비번호, 현재 사용자)
    if (searchText) {
      const search = searchText.toLowerCase();
      filtered = filtered.filter(eq =>
        eq.equipmentNumber?.toLowerCase().includes(search) ||
        eq.currentUserName?.toLowerCase().includes(search)
      );
    }

    // 날짜 범위 필터
    if (dateRange) {
      filtered = filtered.filter(eq => {
        if (!eq.issueDate) return false;
        const issueDate = dayjs(eq.issueDate);
        return (issueDate.isAfter(dateRange[0], 'day') || issueDate.isSame(dateRange[0], 'day')) &&
               (issueDate.isBefore(dateRange[1], 'day') || issueDate.isSame(dateRange[1], 'day'));
      });
    }

    setFilteredEquipments(filtered);
  }, [equipments, categoryFilter, searchText, dateRange]);

  const loadEquipments = async () => {
    try {
      const data = await equipmentService.getIssuedEquipments();
      setEquipments(data);
    } catch (error) {
      message.error('출고 목록을 불러오는데 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenReturnModal = (equipment: Equipment) => {
    setSelectedEquipment(equipment);
    setIsReturnModalVisible(true);
    returnForm.resetFields();
    returnForm.setFieldsValue({ returnDate: dayjs() });
  };

  const handleReturnEquipment = async (values: any) => {
    if (!selectedEquipment) return;

    setSubmitting(true);
    try {
      const request: EquipmentReturnRequest = {
        returnDate: values.returnDate.format('YYYY-MM-DD'),
        notes: values.notes,
      };
      await equipmentService.returnEquipment(selectedEquipment.id, request);
      message.success('장비가 성공적으로 반납되었습니다.');
      setIsReturnModalVisible(false);
      returnForm.resetFields();
      setSelectedEquipment(null);
      loadEquipments();
    } catch (error: any) {
      message.error(error.response?.data?.message || '장비 반납에 실패했습니다.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenBulkReturnModal = () => {
    if (selectedRowKeys.length === 0) {
      message.warning('반납할 장비를 선택해주세요.');
      return;
    }
    setIsBulkReturnModalVisible(true);
    bulkReturnForm.resetFields();
    bulkReturnForm.setFieldsValue({ returnDate: dayjs() });
  };

  const handleBulkReturnEquipments = async (values: any) => {
    setSubmitting(true);
    try {
      const request = {
        equipmentIds: selectedRowKeys.map(key => Number(key)),
        returnDate: values.returnDate.format('YYYY-MM-DD'),
        notes: values.notes,
      };
      await equipmentService.bulkReturnEquipments(request);
      message.success(`${selectedRowKeys.length}개의 장비가 성공적으로 반납되었습니다.`);
      setIsBulkReturnModalVisible(false);
      bulkReturnForm.resetFields();
      setSelectedRowKeys([]);
      loadEquipments();
    } catch (error: any) {
      message.error(error.response?.data?.message || '일괄 반납에 실패했습니다.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportExcel = async () => {
    try {
      const blob = await equipmentService.exportEquipmentsToExcel('ISSUED');
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `분출현황_${new Date().toISOString().split('T')[0]}.xlsx`;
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
      title: '현재 사용자',
      dataIndex: 'currentUserName',
      key: 'currentUserName',
      width: 120,
      render: (text: string) => <Tag color="orange">{text}</Tag>,
    },
    {
      title: '출고 날짜',
      dataIndex: 'issueDate',
      key: 'issueDate',
      width: 120,
      sorter: (a: Equipment, b: Equipment) => {
        if (!a.issueDate) return 1;
        if (!b.issueDate) return -1;
        return new Date(a.issueDate).getTime() - new Date(b.issueDate).getTime();
      },
      defaultSortOrder: 'descend' as const,
      render: (text: string) => text || '-',
    },
    {
      title: '상태',
      dataIndex: 'statusDisplayName',
      key: 'statusDisplayName',
      width: 80,
      render: (text: string) => <Tag color="orange">{text}</Tag>,
    },
    {
      title: '작업',
      key: 'action',
      width: 100,
      render: (_: any, record: Equipment) => {
        if (!isAdminOrManager) return null;

        return (
          <Space size="small">
            <Button
              type="link"
              size="small"
              icon={<RollbackOutlined />}
              onClick={() => handleOpenReturnModal(record)}
            >
              반납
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
        <h1>출고 현황</h1>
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
                icon={<RollbackOutlined />}
                onClick={handleOpenBulkReturnModal}
              >
                일괄 반납 ({selectedRowKeys.length}개)
              </Button>
            )}
          </Space>
        )}
      </div>

      <Card style={{ marginBottom: 16 }}>
        <Space size="middle" wrap>
          <Select
            value={categoryFilter}
            onChange={setCategoryFilter}
            style={{ width: 150 }}
          >
            <Select.Option value="ALL">전체</Select.Option>
            {categoryOptions.map(opt => (
              <Select.Option key={opt.value} value={opt.value}>{opt.label}</Select.Option>
            ))}
          </Select>

          <Input
            placeholder="장비번호, 이용자 검색"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            style={{ width: 250 }}
            allowClear
          />

          <RangePicker
            value={dateRange}
            onChange={(dates) => {
              if (dates && dates[0] && dates[1]) {
                setDateRange([dates[0], dates[1]]);
              } else {
                setDateRange(null);
              }
            }}
            style={{ width: 280 }}
            placeholder={['출고 시작일', '출고 종료일']}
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

      {/* 장비 반납 모달 */}
      <Modal
        title={`장비 반납 - ${selectedEquipment?.equipmentNumber}`}
        open={isReturnModalVisible}
        onCancel={() => {
          setIsReturnModalVisible(false);
          returnForm.resetFields();
          setSelectedEquipment(null);
        }}
        onOk={() => returnForm.submit()}
        confirmLoading={submitting}
        width={600}
      >
        <div style={{ marginBottom: 16 }}>
          <p><strong>사용자:</strong> {selectedEquipment?.currentUserName}</p>
          <p><strong>상품명:</strong> {selectedEquipment?.modelName}</p>
        </div>

        <Form
          form={returnForm}
          layout="vertical"
          onFinish={handleReturnEquipment}
        >
          <Form.Item
            label="반납 날짜"
            name="returnDate"
            rules={[{ required: true, message: '반납 날짜를 선택해주세요' }]}
          >
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>

          <Form.Item label="비고" name="notes">
            <Input.TextArea rows={3} placeholder="비고 (선택사항)" />
          </Form.Item>
        </Form>
      </Modal>

      {/* 일괄 반납 모달 */}
      <Modal
        title={`일괄 반납 - ${selectedRowKeys.length}개 장비`}
        open={isBulkReturnModalVisible}
        onCancel={() => {
          setIsBulkReturnModalVisible(false);
          bulkReturnForm.resetFields();
        }}
        onOk={() => bulkReturnForm.submit()}
        confirmLoading={submitting}
        width={600}
      >
        <Form
          form={bulkReturnForm}
          layout="vertical"
          onFinish={handleBulkReturnEquipments}
        >
          <Form.Item
            label="반납 날짜"
            name="returnDate"
            rules={[{ required: true, message: '반납 날짜를 선택해주세요' }]}
          >
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>

          <Form.Item label="비고" name="notes">
            <Input.TextArea rows={3} placeholder="비고 (선택사항)" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

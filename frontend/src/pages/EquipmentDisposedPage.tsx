import { useEffect, useState } from 'react';
import { Table, Card, message, Tag, Select, Input, Space, Button } from 'antd';
import { DownloadOutlined } from '@ant-design/icons';
import { equipmentService } from '@/services/equipmentService';
import { Equipment } from '@/types';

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

export default function EquipmentDisposedPage() {
  const [loading, setLoading] = useState(true);
  const [equipments, setEquipments] = useState<Equipment[]>([]);
  const [filteredEquipments, setFilteredEquipments] = useState<Equipment[]>([]);

  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [searchText, setSearchText] = useState<string>('');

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
      const data = await equipmentService.getDisposedEquipments();
      setEquipments(data);
    } catch (error) {
      message.error('폐기 목록을 불러오는데 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const handleExportExcel = async () => {
    try {
      const blob = await equipmentService.exportEquipmentsToExcel('DISPOSED');
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `폐기현황_${new Date().toISOString().split('T')[0]}.xlsx`;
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
    },
    {
      title: '상태',
      dataIndex: 'statusDisplayName',
      key: 'statusDisplayName',
      width: 80,
      render: (text: string) => <Tag color="red">{text}</Tag>,
    },
    {
      title: '폐기일',
      dataIndex: 'updatedAt',
      key: 'updatedAt',
      width: 180,
      sorter: (a: Equipment, b: Equipment) => {
        if (!a.updatedAt) return 1;
        if (!b.updatedAt) return -1;
        return new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
      },
      defaultSortOrder: 'descend' as const,
      render: (text: string) => new Date(text).toLocaleString('ko-KR'),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h1>폐기 현황</h1>
        <Button
          icon={<DownloadOutlined />}
          onClick={handleExportExcel}
        >
          엑셀 내보내기
        </Button>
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
        />
      </Card>
    </div>
  );
}

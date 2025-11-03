import { useEffect, useState } from 'react';
import { Table, Card, message, Tag, Space, Select, Input, DatePicker, Button } from 'antd';
import { DownloadOutlined } from '@ant-design/icons';
import { equipmentService } from '@/services/equipmentService';
import { EquipmentHistory } from '@/types';
import dayjs from 'dayjs';

const { RangePicker } = DatePicker;

export default function EquipmentHistoryPage() {
  const [loading, setLoading] = useState(true);
  const [history, setHistory] = useState<EquipmentHistory[]>([]);

  // 검색 필터
  const [actionTypeFilter, setActionTypeFilter] = useState<string>('');
  const [searchKeyword, setSearchKeyword] = useState<string>('');
  const [dateRange, setDateRange] = useState<[dayjs.Dayjs, dayjs.Dayjs] | null>(null);

  // 실시간 검색 - 필터가 변경될 때마다 자동 검색
  useEffect(() => {
    searchHistory();
  }, [actionTypeFilter, searchKeyword, dateRange]);

  const searchHistory = async () => {
    setLoading(true);
    try {
      const params: any = {};

      if (actionTypeFilter) {
        params.actionType = actionTypeFilter;
      }
      if (searchKeyword && searchKeyword.trim()) {
        params.searchKeyword = searchKeyword.trim();
      }
      if (dateRange) {
        params.startDate = dateRange[0].format('YYYY-MM-DD');
        params.endDate = dateRange[1].format('YYYY-MM-DD');
      }

      const data = await equipmentService.searchHistory(params);
      setHistory(data);
    } catch (error) {
      console.error('검색 에러:', error);
      message.error('검색에 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const handleExportExcel = async () => {
    try {
      const params: any = {};

      if (actionTypeFilter) {
        params.actionType = actionTypeFilter;
      }
      if (searchKeyword && searchKeyword.trim()) {
        params.searchKeyword = searchKeyword.trim();
      }
      if (dateRange) {
        params.startDate = dateRange[0].format('YYYY-MM-DD');
        params.endDate = dateRange[1].format('YYYY-MM-DD');
      }

      const blob = await equipmentService.exportHistoryToExcel(params);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `장비기록_${new Date().toISOString().split('T')[0]}.xlsx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      message.success('엑셀 파일이 다운로드되었습니다.');
    } catch (error) {
      message.error('엑셀 내보내기에 실패했습니다.');
    }
  };

  const getActionTypeColor = (actionType: string) => {
    switch (actionType) {
      case 'ISSUE':
        return 'blue';
      case 'RETURN':
        return 'green';
      case 'DISPOSE':
        return 'red';
      default:
        return 'default';
    }
  };

  const columns = [
    {
      title: '액션',
      dataIndex: 'actionTypeDisplayName',
      key: 'actionTypeDisplayName',
      width: 80,
      render: (text: string, record: EquipmentHistory) => (
        <Tag color={getActionTypeColor(record.actionType)}>{text}</Tag>
      ),
    },
    {
      title: '장비번호',
      dataIndex: 'equipmentNumber',
      key: 'equipmentNumber',
      width: 120,
    },
    {
      title: '상품명',
      dataIndex: 'equipmentModelName',
      key: 'equipmentModelName',
      width: 200,
    },
    {
      title: '사용자',
      dataIndex: 'userName',
      key: 'userName',
      width: 100,
    },
    {
      title: '실행 날짜',
      dataIndex: 'actionDate',
      key: 'actionDate',
      width: 120,
    },
    {
      title: '사유',
      dataIndex: 'reason',
      key: 'reason',
      width: 250,
      ellipsis: true,
    },
    {
      title: '비고',
      dataIndex: 'notes',
      key: 'notes',
      width: 200,
      ellipsis: true,
    },
    {
      title: '등록일시',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 180,
      render: (text: string) => new Date(text).toLocaleString('ko-KR'),
    },
    {
      title: '등록자',
      dataIndex: 'createdBy',
      key: 'createdBy',
      width: 100,
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h1>분출/반납 기록</h1>
        <Button
          icon={<DownloadOutlined />}
          onClick={handleExportExcel}
        >
          엑셀 내보내기
        </Button>
      </div>

      {/* 검색 필터 */}
      <Card style={{ marginBottom: 16 }}>
        <Space size="middle" wrap style={{ width: '100%' }}>
          <Select
            value={actionTypeFilter}
            onChange={setActionTypeFilter}
            style={{ width: 120 }}
            placeholder="액션 선택"
            allowClear
          >
            <Select.Option value="">전체</Select.Option>
            <Select.Option value="ISSUE">분출</Select.Option>
            <Select.Option value="RETURN">반납</Select.Option>
            <Select.Option value="DISPOSE">폐기</Select.Option>
          </Select>
          <Input
            placeholder="사용자명 또는 장비번호 검색"
            value={searchKeyword}
            onChange={(e) => setSearchKeyword(e.target.value)}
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
            placeholder={['시작일', '종료일']}
            style={{ width: 250 }}
            allowClear
          />
          <span style={{ color: '#999' }}>총 {history.length}개</span>
        </Space>
      </Card>

      <Card>
        <Table
          dataSource={history}
          columns={columns}
          rowKey="id"
          loading={loading}
          pagination={{ pageSize: 15 }}
          scroll={{ x: 1400 }}
        />
      </Card>
    </div>
  );
}

import { useState, useEffect } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { Layout as AntLayout, Menu, Avatar, Dropdown, Modal, Descriptions, Tag, Upload, message, Badge, List, Empty, Button, Spin } from 'antd';
import {
  DashboardOutlined,
  TeamOutlined,
  FileTextOutlined,
  ApartmentOutlined,
  UserOutlined,
  LogoutOutlined,
  ToolOutlined,
  SettingOutlined,
  CameraOutlined,
  BellOutlined,
  DeleteOutlined,
  CheckOutlined,
} from '@ant-design/icons';
import { useAuthStore } from '@/store/authStore';
import { authService } from '@/services/authService';
import { userService } from '@/services/userService';
import { notificationService } from '@/services/notificationService';
import type { Notification } from '@/types';

const { Header, Sider, Content } = AntLayout;

export default function Layout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, clearAuth, updateUser } = useAuthStore();
  const [collapsed, setCollapsed] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationDropdownOpen, setNotificationDropdownOpen] = useState(false);
  const [loadingNotifications, setLoadingNotifications] = useState(false);

  // 현재 경로에 따라 열려있어야 할 메뉴 키 결정
  const getOpenKeys = () => {
    const path = location.pathname;
    if (path.startsWith('/approvals')) return ['approval'];
    if (path.startsWith('/equipments')) return ['admin', 'equipment'];
    if (path.startsWith('/users')) return ['admin'];
    return [];
  };

  // 알람 데이터 로드
  const loadNotifications = async () => {
    try {
      setLoadingNotifications(true);
      const [notiList, count] = await Promise.all([
        notificationService.getMyNotifications(),
        notificationService.getUnreadCount(),
      ]);
      setNotifications(notiList);
      setUnreadCount(count);
    } catch (error: any) {
      // 403 에러는 알림 기능이 비활성화된 경우이므로 조용히 처리
      if (error?.response?.status !== 403) {
        console.error('Failed to load notifications:', error);
      }
      // 에러 발생 시 빈 배열과 0으로 초기화
      setNotifications([]);
      setUnreadCount(0);
    } finally {
      setLoadingNotifications(false);
    }
  };

  // 초기 로드 및 주기적 갱신
  useEffect(() => {
    loadNotifications();
    const interval = setInterval(loadNotifications, 30000); // 30초마다 갱신
    return () => clearInterval(interval);
  }, []);

  // 알람 읽음 처리
  const handleNotificationClick = async (notification: Notification) => {
    try {
      if (!notification.isRead) {
        await notificationService.markAsRead(notification.id);
        await loadNotifications();
      }
      // 알람 클릭 시 해당 페이지로 이동
      if (notification.referenceType === 'APPROVAL' && notification.referenceId) {
        navigate(`/approvals/${notification.referenceId}`);
        setNotificationDropdownOpen(false);
      }
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
      message.error('알람 처리에 실패했습니다.');
    }
  };

  // 모두 읽음 처리
  const handleMarkAllAsRead = async () => {
    try {
      await notificationService.markAllAsRead();
      await loadNotifications();
      message.success('모든 알람을 읽음 처리했습니다.');
    } catch (error) {
      console.error('Failed to mark all as read:', error);
      message.error('알람 처리에 실패했습니다.');
    }
  };

  // 알람 삭제
  const handleDeleteNotification = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await notificationService.deleteNotification(id);
      await loadNotifications();
      message.success('알람이 삭제되었습니다.');
    } catch (error) {
      console.error('Failed to delete notification:', error);
      message.error('알람 삭제에 실패했습니다.');
    }
  };

  const handleLogout = () => {
    authService.logout();
    clearAuth();
    navigate('/login');
  };

  const handleProfileClick = () => {
    setProfileModalOpen(true);
  };

  const handleProfileImageUpload = async (file: File) => {
    try {
      setUploading(true);
      // 1. 파일 업로드
      const imagePath = await userService.uploadProfileImage(file);
      // 2. 사용자 프로필 이미지 경로 업데이트
      await userService.updateMyProfileImage(imagePath);
      // 3. 현재 사용자 정보 다시 불러오기 (최신 정보 반영)
      const currentUser = await userService.getCurrentUser();
      updateUser(currentUser);
      message.success('프로필 사진이 업데이트되었습니다.');
    } catch (error) {
      console.error('Failed to upload profile image:', error);
      message.error('프로필 사진 업로드에 실패했습니다.');
    } finally {
      setUploading(false);
    }
  };

  const beforeUpload = (file: File) => {
    const isImage = file.type.startsWith('image/');
    if (!isImage) {
      message.error('이미지 파일만 업로드 가능합니다.');
      return false;
    }
    const isLt5M = file.size / 1024 / 1024 < 5;
    if (!isLt5M) {
      message.error('이미지는 5MB 이하만 업로드 가능합니다.');
      return false;
    }
    handleProfileImageUpload(file);
    return false; // prevent default upload behavior
  };

  const getProfileImageUrl = (profileImagePath?: string) => {
    if (!profileImagePath) return undefined;
    // API 베이스 URL을 사용하여 이미지 경로 생성
    // 캐시 방지를 위해 타임스탬프 추가
    return `/api/files${profileImagePath}?t=${Date.now()}`;
  };

  const menuItems = [
    {
      key: '/',
      icon: <DashboardOutlined />,
      label: '대시보드',
    },
    {
      key: '/organization',
      icon: <ApartmentOutlined />,
      label: '조직도',
    },
    {
      key: 'approval',
      icon: <FileTextOutlined />,
      label: '전자결재',
      children: [
        {
          key: '/approvals/new',
          label: '기안하기',
        },
        {
          key: '/approvals/pending',
          label: '내가 받은 결재',
        },
        {
          key: '/approvals/my-drafts',
          label: '올린 결재',
        },
      ],
    },
    ...(user?.role === 'ADMIN' ? [{
      key: 'admin',
      icon: <SettingOutlined />,
      label: '관리자 메뉴',
      children: [
        {
          key: '/users',
          icon: <TeamOutlined />,
          label: '사용자 관리',
        },
        {
          key: '/approvals/management',
          icon: <FileTextOutlined />,
          label: '문서 관리',
        },
        {
          key: 'equipment',
          icon: <ToolOutlined />,
          label: '장비 관리',
          children: [
            {
              key: '/equipments/stock',
              label: '재고 현황',
            },
            {
              key: '/equipments/issued',
              label: '출고 현황',
            },
            {
              key: '/equipments/disposed',
              label: '폐기 현황',
            },
            {
              key: '/equipments/history',
              label: '분출/반납 기록',
            },
          ],
        },
      ],
    }] : []),
  ];

  const userMenuItems = [
    {
      key: 'profile',
      icon: <UserOutlined />,
      label: '내 정보',
      onClick: handleProfileClick,
    },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: '로그아웃',
      onClick: handleLogout,
    },
  ];

  const getRoleName = (role: string) => {
    switch (role) {
      case 'ADMIN':
        return '관리자';
      case 'MANAGER':
        return '부서장';
      case 'EMPLOYEE':
        return '사용자';
      default:
        return role;
    }
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'ADMIN':
        return 'red';
      case 'MANAGER':
        return 'blue';
      case 'EMPLOYEE':
        return 'green';
      default:
        return 'default';
    }
  };

  return (
    <AntLayout style={{ minHeight: '100vh' }}>
      <style>{`
        @media print {
          .no-print {
            display: none !important;
          }
        }
      `}</style>
      <Sider className="no-print" collapsible collapsed={collapsed} onCollapse={setCollapsed}>
        <div style={{
          height: 64,
          margin: 16,
          color: 'white',
          fontSize: collapsed ? 14 : 18,
          fontWeight: 'bold',
          textAlign: 'center',
          lineHeight: '32px'
        }}>
          {collapsed ? 'DZTW' : 'DZTW 그룹웨어'}
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[location.pathname]}
          defaultOpenKeys={getOpenKeys()}
          items={menuItems}
          onClick={({ key }) => navigate(key)}
        />
      </Sider>
      <AntLayout>
        <Header className="no-print" style={{
          padding: '0 24px',
          background: '#fff',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div />
          <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
            {/* 알람 드롭다운 */}
            <Dropdown
              open={notificationDropdownOpen}
              onOpenChange={setNotificationDropdownOpen}
              popupRender={() => (
                <div style={{
                  width: 360,
                  maxHeight: 480,
                  background: '#fff',
                  borderRadius: 8,
                  boxShadow: '0 3px 6px -4px rgba(0,0,0,.12), 0 6px 16px 0 rgba(0,0,0,.08)',
                }}>
                  <div style={{
                    padding: '12px 16px',
                    borderBottom: '1px solid #f0f0f0',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}>
                    <span style={{ fontWeight: 'bold' }}>알람</span>
                    {unreadCount > 0 && (
                      <Button
                        type="link"
                        size="small"
                        icon={<CheckOutlined />}
                        onClick={handleMarkAllAsRead}
                      >
                        모두 읽음
                      </Button>
                    )}
                  </div>
                  <div style={{ maxHeight: 400, overflowY: 'auto' }}>
                    {loadingNotifications ? (
                      <div style={{ padding: 40, textAlign: 'center' }}>
                        <Spin />
                      </div>
                    ) : notifications.length === 0 ? (
                      <Empty
                        image={Empty.PRESENTED_IMAGE_SIMPLE}
                        description="알람이 없습니다"
                        style={{ padding: 40 }}
                      />
                    ) : (
                      <List
                        dataSource={notifications}
                        renderItem={(item) => (
                          <List.Item
                            key={item.id}
                            style={{
                              padding: '12px 16px',
                              cursor: 'pointer',
                              background: item.isRead ? '#fff' : '#e6f7ff',
                            }}
                            onClick={() => handleNotificationClick(item)}
                            extra={
                              <Button
                                type="text"
                                size="small"
                                icon={<DeleteOutlined />}
                                onClick={(e) => handleDeleteNotification(item.id, e)}
                              />
                            }
                          >
                            <List.Item.Meta
                              title={
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                  {!item.isRead && <Badge status="processing" />}
                                  <span style={{ fontWeight: item.isRead ? 'normal' : 'bold' }}>
                                    {item.title}
                                  </span>
                                </div>
                              }
                              description={
                                <div>
                                  <div>{item.message}</div>
                                  <div style={{ fontSize: 12, color: '#999', marginTop: 4 }}>
                                    {new Date(item.createdAt).toLocaleString('ko-KR')}
                                  </div>
                                </div>
                              }
                            />
                          </List.Item>
                        )}
                      />
                    )}
                  </div>
                </div>
              )}
              trigger={['click']}
              placement="bottomRight"
            >
              <Badge count={unreadCount} offset={[-4, 4]}>
                <BellOutlined style={{ fontSize: 20, cursor: 'pointer' }} />
              </Badge>
            </Dropdown>

            {/* 사용자 메뉴 드롭다운 */}
            <Dropdown menu={{ items: userMenuItems }} placement="bottomRight">
              <div style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8 }}>
                {user?.profileImagePath ? (
                  <Avatar src={getProfileImageUrl(user.profileImagePath)} />
                ) : (
                  <Avatar icon={<UserOutlined />} />
                )}
                <span>{user?.name || '사용자'} ({user?.position})</span>
              </div>
            </Dropdown>
          </div>
        </Header>
        <Content style={{ margin: '24px 16px', padding: 24, background: '#fff' }}>
          <Outlet />
        </Content>
      </AntLayout>

      {/* 내 정보 모달 */}
      <Modal
        title="내 정보"
        open={profileModalOpen}
        onCancel={() => setProfileModalOpen(false)}
        footer={null}
        width={600}
      >
        {/* 프로필 이미지 */}
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 24, marginTop: 16 }}>
          <div style={{ position: 'relative' }}>
            {user?.profileImagePath ? (
              <Avatar
                size={120}
                src={getProfileImageUrl(user.profileImagePath)}
              />
            ) : (
              <Avatar
                size={120}
                icon={<UserOutlined />}
              />
            )}
            <Upload
              beforeUpload={beforeUpload}
              showUploadList={false}
              disabled={uploading}
            >
              <div
                style={{
                  position: 'absolute',
                  bottom: 0,
                  right: 0,
                  background: '#1890ff',
                  borderRadius: '50%',
                  width: 36,
                  height: 36,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  border: '2px solid white',
                }}
              >
                <CameraOutlined style={{ color: 'white', fontSize: 18 }} />
              </div>
            </Upload>
          </div>
        </div>

        <Descriptions bordered column={1}>
          <Descriptions.Item label="이름">
            {user?.name}
          </Descriptions.Item>
          <Descriptions.Item label="아이디">
            {user?.username}
          </Descriptions.Item>
          <Descriptions.Item label="사번">
            {user?.employeeNumber}
          </Descriptions.Item>
          <Descriptions.Item label="직급">
            {user?.position}
          </Descriptions.Item>
          <Descriptions.Item label="부서">
            {user?.departmentName}
          </Descriptions.Item>
          <Descriptions.Item label="이메일">
            {user?.email || '-'}
          </Descriptions.Item>
          <Descriptions.Item label="권한">
            <Tag color={getRoleColor(user?.role || '')}>
              {getRoleName(user?.role || '')}
            </Tag>
          </Descriptions.Item>
          <Descriptions.Item label="상태">
            <Tag color={user?.active ? 'success' : 'error'}>
              {user?.active ? '활성' : '비활성'}
            </Tag>
          </Descriptions.Item>
        </Descriptions>
      </Modal>
    </AntLayout>
  );
}

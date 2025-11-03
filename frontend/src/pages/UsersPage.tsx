import { useEffect, useState } from 'react';
import { Table, Card, Tag, Spin, message, Button, Modal, Form, Input, Select, Popconfirm, Space } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import { userService } from '@/services/userService';
import { departmentService } from '@/services/departmentService';
import { User, Department, UserCreateRequest, UserUpdateRequest } from '@/types';
import { useAuthStore } from '@/store/authStore';

export default function UsersPage() {
  const { user: currentUser } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<User[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [isEditModalVisible, setIsEditModalVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [, setNextEmployeeNumber] = useState<string>('');
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [form] = Form.useForm();
  const [editForm] = Form.useForm();

  useEffect(() => {
    loadUsers();
    loadDepartments();
  }, []);

  const loadUsers = async () => {
    try {
      const data = await userService.getAllUsers();
      setUsers(data);
    } catch (error) {
      message.error('사용자 목록을 불러오는데 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const loadDepartments = async () => {
    try {
      const data = await departmentService.getAllDepartments();
      setDepartments(data);
    } catch (error) {
      message.error('부서 목록을 불러오는데 실패했습니다.');
    }
  };

  const loadNextEmployeeNumber = async () => {
    try {
      const nextNumber = await userService.getNextEmployeeNumber();
      setNextEmployeeNumber(nextNumber);
      form.setFieldsValue({ employeeNumber: nextNumber });
    } catch (error) {
      message.error('다음 사번을 불러오는데 실패했습니다.');
    }
  };

  const handleOpenModal = async () => {
    setIsModalVisible(true);
    await loadNextEmployeeNumber();
  };

  const handleCreateUser = async (values: UserCreateRequest) => {
    setSubmitting(true);
    try {
      await userService.createUser({
        ...values,
        active: true,
      });
      message.success('사용자가 성공적으로 등록되었습니다.');
      setIsModalVisible(false);
      form.resetFields();
      loadUsers();
    } catch (error: any) {
      message.error(error.response?.data?.message || '사용자 등록에 실패했습니다.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditUser = (user: User) => {
    setEditingUser(user);
    const dept = departments.find(d => d.name === user.departmentName);
    editForm.setFieldsValue({
      email: user.email,
      position: user.position,
      departmentId: dept?.id,
      role: user.role,
      active: user.active,
    });
    setIsEditModalVisible(true);
  };

  const handleUpdateUser = async (values: UserUpdateRequest) => {
    if (!editingUser) return;

    setSubmitting(true);
    try {
      await userService.updateUser(editingUser.id, values);
      message.success('사용자 정보가 성공적으로 수정되었습니다.');
      setIsEditModalVisible(false);
      editForm.resetFields();
      setEditingUser(null);
      loadUsers();
    } catch (error: any) {
      message.error(error.response?.data?.message || '사용자 수정에 실패했습니다.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteUser = async (id: number, username: string) => {
    if (username === 'admin') {
      message.error('관리자 계정은 삭제할 수 없습니다.');
      return;
    }

    try {
      await userService.deleteUser(id);
      message.success('사용자가 성공적으로 삭제되었습니다.');
      loadUsers();
    } catch (error: any) {
      message.error(error.response?.data?.message || '사용자 삭제에 실패했습니다.');
    }
  };

  const columns = [
    {
      title: '사번',
      dataIndex: 'employeeNumber',
      key: 'employeeNumber',
    },
    {
      title: '이름',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: '아이디',
      dataIndex: 'username',
      key: 'username',
    },
    {
      title: '부서',
      dataIndex: 'departmentName',
      key: 'departmentName',
    },
    {
      title: '직급',
      dataIndex: 'position',
      key: 'position',
    },
    {
      title: '이메일',
      dataIndex: 'email',
      key: 'email',
    },
    {
      title: '권한',
      dataIndex: 'role',
      key: 'role',
      render: (role: string) => {
        const colors: Record<string, string> = {
          ADMIN: 'red',
          MANAGER: 'blue',
          EMPLOYEE: 'green',
        };
        const labels: Record<string, string> = {
          ADMIN: '관리자',
          MANAGER: '부서장',
          EMPLOYEE: '사원',
        };
        return <Tag color={colors[role]}>{labels[role]}</Tag>;
      },
    },
    {
      title: '상태',
      dataIndex: 'active',
      key: 'active',
      render: (active: boolean) => (
        <Tag color={active ? 'green' : 'red'}>
          {active ? '활성' : '비활성'}
        </Tag>
      ),
    },
    {
      title: '작업',
      key: 'action',
      render: (_: any, record: User) => {
        if (currentUser?.role !== 'ADMIN') return null;

        return (
          <Space size="middle">
            <Button
              type="link"
              icon={<EditOutlined />}
              onClick={() => handleEditUser(record)}
            >
              수정
            </Button>
            {record.username !== 'admin' && (
              <Popconfirm
                title="사용자 삭제"
                description={`${record.name} 사용자를 삭제하시겠습니까?`}
                onConfirm={() => handleDeleteUser(record.id, record.username)}
                okText="삭제"
                cancelText="취소"
                okButtonProps={{ danger: true }}
              >
                <Button
                  type="link"
                  danger
                  icon={<DeleteOutlined />}
                >
                  삭제
                </Button>
              </Popconfirm>
            )}
          </Space>
        );
      },
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1>사용자 관리</h1>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={handleOpenModal}
        >
          사용자 등록
        </Button>
      </div>

      <Card style={{ marginTop: 24 }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: 40 }}>
            <Spin size="large" />
          </div>
        ) : (
          <Table
            dataSource={users}
            columns={columns}
            rowKey="id"
            pagination={{ pageSize: 10 }}
          />
        )}
      </Card>

      <Modal
        title="사용자 등록"
        open={isModalVisible}
        onCancel={() => {
          setIsModalVisible(false);
          form.resetFields();
        }}
        onOk={() => form.submit()}
        confirmLoading={submitting}
        width={600}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleCreateUser}
          initialValues={{ role: 'EMPLOYEE' }}
        >
          <Form.Item
            label="아이디"
            name="username"
            rules={[{ required: true, message: '아이디를 입력해주세요' }]}
          >
            <Input placeholder="아이디" />
          </Form.Item>

          <Form.Item
            label="이름"
            name="name"
            rules={[{ required: true, message: '이름을 입력해주세요' }]}
          >
            <Input placeholder="이름" />
          </Form.Item>

          <Form.Item
            label="비밀번호"
            name="password"
            rules={[{ required: true, message: '비밀번호를 입력해주세요' }]}
          >
            <Input.Password placeholder="비밀번호" />
          </Form.Item>

          <Form.Item
            label="이메일"
            name="email"
          >
            <Input placeholder="이메일 (선택)" />
          </Form.Item>

          <Form.Item
            label="사번"
            name="employeeNumber"
          >
            <Input placeholder="사번" />
          </Form.Item>

          <Form.Item
            label="직급"
            name="position"
          >
            <Input placeholder="직급 (선택)" />
          </Form.Item>

          <Form.Item
            label="부서"
            name="departmentId"
            rules={[{ required: true, message: '부서를 선택해주세요' }]}
          >
            <Select placeholder="부서 선택">
              {departments.map(dept => (
                <Select.Option key={dept.id} value={dept.id}>
                  {dept.name}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item
            label="권한"
            name="role"
            rules={[{ required: true, message: '권한을 선택해주세요' }]}
          >
            <Select>
              <Select.Option value="EMPLOYEE">사용자</Select.Option>
              <Select.Option value="MANAGER">부서장</Select.Option>
              <Select.Option value="ADMIN">관리자</Select.Option>
            </Select>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="사용자 수정"
        open={isEditModalVisible}
        onCancel={() => {
          setIsEditModalVisible(false);
          editForm.resetFields();
          setEditingUser(null);
        }}
        onOk={() => editForm.submit()}
        confirmLoading={submitting}
        width={600}
      >
        <Form
          form={editForm}
          layout="vertical"
          onFinish={handleUpdateUser}
        >
          <Form.Item
            label="이메일"
            name="email"
          >
            <Input placeholder="이메일 (선택)" />
          </Form.Item>

          <Form.Item
            label="직급"
            name="position"
          >
            <Input placeholder="직급 (선택)" />
          </Form.Item>

          <Form.Item
            label="부서"
            name="departmentId"
            rules={[{ required: true, message: '부서를 선택해주세요' }]}
          >
            <Select placeholder="부서 선택">
              {departments.map(dept => (
                <Select.Option key={dept.id} value={dept.id}>
                  {dept.name}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item
            label="권한"
            name="role"
            rules={[{ required: true, message: '권한을 선택해주세요' }]}
          >
            <Select>
              <Select.Option value="EMPLOYEE">사용자</Select.Option>
              <Select.Option value="MANAGER">부서장</Select.Option>
              <Select.Option value="ADMIN">관리자</Select.Option>
            </Select>
          </Form.Item>

          <Form.Item
            label="상태"
            name="active"
            rules={[{ required: true, message: '상태를 선택해주세요' }]}
          >
            <Select>
              <Select.Option value={true}>활성</Select.Option>
              <Select.Option value={false}>비활성</Select.Option>
            </Select>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

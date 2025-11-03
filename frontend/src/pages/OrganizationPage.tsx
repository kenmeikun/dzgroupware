import { useEffect, useState } from 'react';
import { Card, Tree, Spin, message, Button, Modal, Form, Input, Select, Dropdown } from 'antd';
import { UserOutlined, TeamOutlined, PlusOutlined, EditOutlined, DeleteOutlined, MoreOutlined } from '@ant-design/icons';
import { departmentService } from '@/services/departmentService';
import { userService } from '@/services/userService';
import { Department, User, DepartmentCreateRequest, DepartmentUpdateRequest } from '@/types';
import { useAuthStore } from '@/store/authStore';

export default function OrganizationPage() {
  const { user: currentUser } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [isCreateModalVisible, setIsCreateModalVisible] = useState(false);
  const [isEditModalVisible, setIsEditModalVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [editingDepartment, setEditingDepartment] = useState<Department | null>(null);
  const [createForm] = Form.useForm();
  const [editForm] = Form.useForm();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [deptData, userData] = await Promise.all([
        departmentService.getAllDepartments(),
        userService.getAllUsers()
      ]);
      setDepartments(deptData);
      setUsers(userData);
    } catch (error) {
      message.error('조직도를 불러오는데 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateDepartment = async (values: DepartmentCreateRequest) => {
    setSubmitting(true);
    try {
      await departmentService.createDepartment(values);
      message.success('부서가 성공적으로 추가되었습니다.');
      setIsCreateModalVisible(false);
      createForm.resetFields();
      loadData();
    } catch (error: any) {
      message.error(error.response?.data?.message || '부서 추가에 실패했습니다.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditDepartment = (dept: Department) => {
    setEditingDepartment(dept);
    editForm.setFieldsValue({
      name: dept.name,
      description: dept.description,
      parentId: dept.parentId,
      active: dept.active,
    });
    setIsEditModalVisible(true);
  };

  const handleUpdateDepartment = async (values: DepartmentUpdateRequest) => {
    if (!editingDepartment) return;

    setSubmitting(true);
    try {
      await departmentService.updateDepartment(editingDepartment.id, values);
      message.success('부서 정보가 성공적으로 수정되었습니다.');
      setIsEditModalVisible(false);
      editForm.resetFields();
      setEditingDepartment(null);
      loadData();
    } catch (error: any) {
      message.error(error.response?.data?.message || '부서 수정에 실패했습니다.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteDepartment = async (id: number) => {
    try {
      await departmentService.deleteDepartment(id);
      message.success('부서가 성공적으로 삭제되었습니다.');
      loadData();
    } catch (error: any) {
      message.error(error.response?.data?.message || '부서 삭제에 실패했습니다.');
    }
  };

  const buildTreeData = () => {
    const rootDepts = departments.filter(d => !d.parentId);

    const buildNode = (dept: Department): any => {
      // 하위 부서들
      const childDepts = departments
        .filter(d => d.parentId === dept.id)
        .map(buildNode);

      // 해당 부서의 사용자들
      const deptUsers = users
        .filter(u => u.departmentName === dept.name)
        .map(user => ({
          title: (
            <span>
              <UserOutlined style={{ marginRight: 8 }} />
              {user.name} ({user.position || '직급없음'})
            </span>
          ),
          key: `user-${user.id}`,
          isLeaf: true,
        }));

      const menuItems = currentUser?.role === 'ADMIN' ? [
        {
          key: 'edit',
          label: '수정',
          icon: <EditOutlined />,
          onClick: () => handleEditDepartment(dept),
        },
        {
          key: 'delete',
          label: '삭제',
          icon: <DeleteOutlined />,
          danger: true,
          onClick: () => {
            Modal.confirm({
              title: '부서 삭제',
              content: `"${dept.name}" 부서를 삭제하시겠습니까?`,
              okText: '삭제',
              cancelText: '취소',
              okButtonProps: { danger: true },
              onOk: () => handleDeleteDepartment(dept.id),
            });
          },
        },
      ] : [];

      return {
        title: (
          <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span>
              <TeamOutlined style={{ marginRight: 8 }} />
              <strong>{dept.name}</strong>
            </span>
            {currentUser?.role === 'ADMIN' && (
              <Dropdown menu={{ items: menuItems }} trigger={['click']}>
                <Button
                  type="text"
                  size="small"
                  icon={<MoreOutlined />}
                  onClick={(e) => e.stopPropagation()}
                />
              </Dropdown>
            )}
          </span>
        ),
        key: `dept-${dept.id}`,
        children: [...childDepts, ...deptUsers]
      };
    };

    return rootDepts.map(buildNode);
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1>조직도</h1>
        {currentUser?.role === 'ADMIN' && (
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => setIsCreateModalVisible(true)}
          >
            부서 추가
          </Button>
        )}
      </div>

      <Card style={{ marginTop: 24 }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: 40 }}>
            <Spin size="large" />
          </div>
        ) : (
          <Tree
            showLine
            defaultExpandAll
            treeData={buildTreeData()}
          />
        )}
      </Card>

      <Modal
        title="부서 추가"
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
          onFinish={handleCreateDepartment}
        >
          <Form.Item
            label="부서명"
            name="name"
            rules={[{ required: true, message: '부서명을 입력해주세요' }]}
          >
            <Input placeholder="부서명" />
          </Form.Item>

          <Form.Item
            label="설명"
            name="description"
          >
            <Input.TextArea placeholder="부서 설명 (선택)" rows={3} />
          </Form.Item>

          <Form.Item
            label="상위 부서"
            name="parentId"
          >
            <Select placeholder="상위 부서 선택 (선택)" allowClear>
              {departments.map(dept => (
                <Select.Option key={dept.id} value={dept.id}>
                  {dept.name}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="부서 수정"
        open={isEditModalVisible}
        onCancel={() => {
          setIsEditModalVisible(false);
          editForm.resetFields();
          setEditingDepartment(null);
        }}
        onOk={() => editForm.submit()}
        confirmLoading={submitting}
        width={600}
      >
        <Form
          form={editForm}
          layout="vertical"
          onFinish={handleUpdateDepartment}
        >
          <Form.Item
            label="부서명"
            name="name"
            rules={[{ required: true, message: '부서명을 입력해주세요' }]}
          >
            <Input placeholder="부서명" />
          </Form.Item>

          <Form.Item
            label="설명"
            name="description"
          >
            <Input.TextArea placeholder="부서 설명 (선택)" rows={3} />
          </Form.Item>

          <Form.Item
            label="상위 부서"
            name="parentId"
          >
            <Select placeholder="상위 부서 선택 (선택)" allowClear>
              {departments
                .filter(dept => editingDepartment && dept.id !== editingDepartment.id)
                .map(dept => (
                  <Select.Option key={dept.id} value={dept.id}>
                    {dept.name}
                  </Select.Option>
                ))}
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

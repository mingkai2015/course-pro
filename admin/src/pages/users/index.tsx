import { useRef, useState } from 'react';
import { ActionType, ProColumns, ProTable } from '@ant-design/pro-components';
import {
  Button,
  Descriptions,
  Drawer,
  Form,
  Input,
  InputNumber,
  message,
  Modal,
  Popconfirm,
  Tag,
} from 'antd';
import { getUsers, getUser, updateUserRole, adjustWallet } from '@/services/api';

const roleColor: Record<string, string> = {
  ADMIN: 'red',
  USER: 'blue',
};

export default function UsersPage() {
  const actionRef = useRef<ActionType>();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerUser, setDrawerUser] = useState<API.User | null>(null);
  const [drawerLoading, setDrawerLoading] = useState(false);

  const [walletModalOpen, setWalletModalOpen] = useState(false);
  const [walletUserId, setWalletUserId] = useState<number | null>(null);
  const [walletForm] = Form.useForm();

  const openDrawer = async (userId: number) => {
    setDrawerOpen(true);
    setDrawerLoading(true);
    try {
      const user = await getUser(userId);
      setDrawerUser(user);
    } catch {
      message.error('获取用户详情失败');
    } finally {
      setDrawerLoading(false);
    }
  };

  const handleRoleToggle = async (record: API.User) => {
    const newRole = record.role === 'ADMIN' ? 'USER' : 'ADMIN';
    try {
      await updateUserRole(record.id, newRole);
      message.success(`已将角色更改为 ${newRole}`);
      actionRef.current?.reload();
    } catch {
      message.error('角色修改失败');
    }
  };

  const handleWalletAdjust = async (values: { amountYuan: number; note: string }) => {
    if (!walletUserId) return;
    try {
      await adjustWallet(walletUserId, {
        amountMinor: Math.round(values.amountYuan * 100),
        note: values.note,
      });
      message.success('钱包调整成功');
      setWalletModalOpen(false);
      walletForm.resetFields();
      actionRef.current?.reload();
    } catch {
      message.error('调账失败');
    }
  };

  const formatBalance = (balance?: number) => {
    if (balance == null) return '-';
    return `CAD$ ${(balance / 100).toFixed(2)}`;
  };

  const columns: ProColumns<API.User>[] = [
    { title: 'ID', dataIndex: 'id', width: 60, search: false },
    { title: '邮箱', dataIndex: 'email', ellipsis: true },
    {
      title: '角色',
      dataIndex: 'role',
      search: false,
      render: (_, record) => (
        <Tag color={roleColor[record.role] ?? 'default'}>{record.role}</Tag>
      ),
    },
    {
      title: '钱包余额',
      dataIndex: 'walletBalance',
      search: false,
      render: (_, record) => formatBalance(record.walletBalance),
    },
    { title: '注册时间', dataIndex: 'createdAt', valueType: 'dateTime', search: false },
    {
      title: '操作',
      valueType: 'option',
      width: 200,
      render: (_, record) => [
        <a key="detail" onClick={() => openDrawer(record.id)}>
          详情
        </a>,
        <Popconfirm
          key="role"
          title={`确认将角色切换为 ${record.role === 'ADMIN' ? 'USER' : 'ADMIN'}？`}
          onConfirm={() => handleRoleToggle(record)}
        >
          <a>{record.role === 'ADMIN' ? '降为用户' : '升为管理员'}</a>
        </Popconfirm>,
        <a
          key="wallet"
          onClick={() => {
            setWalletUserId(record.id);
            walletForm.resetFields();
            setWalletModalOpen(true);
          }}
        >
          调账
        </a>,
      ],
    },
  ];

  return (
    <>
      <ProTable<API.User>
        actionRef={actionRef}
        columns={columns}
        rowKey="id"
        request={async (params) => {
          const { current, pageSize, email } = params;
          const result = await getUsers({ page: (current ?? 1) - 1, size: pageSize, email });
          return {
            data: result?.data ?? [],
            total: result?.total ?? 0,
            success: true,
          };
        }}
        headerTitle="用户管理"
      />

      {/* 用户详情 Drawer */}
      <Drawer
        title="用户详情"
        open={drawerOpen}
        onClose={() => {
          setDrawerOpen(false);
          setDrawerUser(null);
        }}
        width={480}
        loading={drawerLoading}
      >
        {drawerUser && (
          <Descriptions column={1} bordered size="small">
            <Descriptions.Item label="ID">{drawerUser.id}</Descriptions.Item>
            <Descriptions.Item label="邮箱">{drawerUser.email}</Descriptions.Item>
            <Descriptions.Item label="角色">
              <Tag color={roleColor[drawerUser.role] ?? 'default'}>{drawerUser.role}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="钱包余额">
              {formatBalance(drawerUser.walletBalance)}
            </Descriptions.Item>
            <Descriptions.Item label="注册时间">
              {drawerUser.createdAt
                ? new Date(drawerUser.createdAt).toLocaleString()
                : '-'}
            </Descriptions.Item>
          </Descriptions>
        )}
      </Drawer>

      {/* 调账 Modal */}
      <Modal
        title="钱包调账"
        open={walletModalOpen}
        onCancel={() => {
          setWalletModalOpen(false);
          walletForm.resetFields();
        }}
        onOk={() => walletForm.submit()}
        destroyOnClose
      >
        <Form form={walletForm} layout="vertical" onFinish={handleWalletAdjust}>
          <Form.Item
            name="amountYuan"
            label="调整金额（CAD，正数为充值，负数为扣款）"
            rules={[{ required: true, message: '请输入调整金额' }]}
          >
            <InputNumber
              style={{ width: '100%' }}
              precision={2}
              placeholder="例：10.00"
            />
          </Form.Item>
          <Form.Item
            name="note"
            label="备注"
            rules={[{ required: true, message: '请输入备注' }]}
          >
            <Input.TextArea rows={3} placeholder="调账原因" />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}

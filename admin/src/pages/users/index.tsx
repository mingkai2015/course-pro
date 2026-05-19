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
      message.error('Failed to load user details');
    } finally {
      setDrawerLoading(false);
    }
  };

  const handleRoleToggle = async (record: API.User) => {
    const newRole = record.role === 'ADMIN' ? 'USER' : 'ADMIN';
    try {
      await updateUserRole(record.id, newRole);
      message.success(`Role updated to ${newRole}`);
      actionRef.current?.reload();
    } catch {
      message.error('Failed to update role');
    }
  };

  const handleWalletAdjust = async (values: { amountYuan: number; note: string }) => {
    if (!walletUserId) return;
    try {
      await adjustWallet(walletUserId, {
        amountMinor: Math.round(values.amountYuan * 100),
        note: values.note,
      });
      message.success('Wallet adjustment saved');
      setWalletModalOpen(false);
      walletForm.resetFields();
      actionRef.current?.reload();
    } catch {
      message.error('Wallet adjustment failed');
    }
  };

  const formatBalance = (balance?: number) => {
    if (balance == null) return '-';
    return `CAD$ ${(balance / 100).toFixed(2)}`;
  };

  const columns: ProColumns<API.User>[] = [
    { title: 'ID', dataIndex: 'id', width: 60, search: false },
    { title: 'Email', dataIndex: 'email', ellipsis: true },
    {
      title: 'Role',
      dataIndex: 'role',
      search: false,
      render: (_, record) => (
        <Tag color={roleColor[record.role] ?? 'default'}>{record.role}</Tag>
      ),
    },
    {
      title: 'Wallet balance',
      dataIndex: 'walletBalance',
      search: false,
      render: (_, record) => formatBalance(record.walletBalance),
    },
    { title: 'Registered', dataIndex: 'createdAt', valueType: 'dateTime', search: false },
    {
      title: 'Actions',
      valueType: 'option',
      width: 200,
      render: (_, record) => [
        <a key="detail" onClick={() => openDrawer(record.id)}>
          Details
        </a>,
        <Popconfirm
          key="role"
          title={`Change role to ${record.role === 'ADMIN' ? 'USER' : 'ADMIN'}?`}
          onConfirm={() => handleRoleToggle(record)}
        >
          <a>{record.role === 'ADMIN' ? 'Demote to user' : 'Promote to admin'}</a>
        </Popconfirm>,
        <a
          key="wallet"
          onClick={() => {
            setWalletUserId(record.id);
            walletForm.resetFields();
            setWalletModalOpen(true);
          }}
        >
          Adjust wallet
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
        headerTitle="Users"
      />

      {/* User detail drawer */}
      <Drawer
        title="User details"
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
            <Descriptions.Item label="Email">{drawerUser.email}</Descriptions.Item>
            <Descriptions.Item label="Role">
              <Tag color={roleColor[drawerUser.role] ?? 'default'}>{drawerUser.role}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="Wallet balance">
              {formatBalance(drawerUser.walletBalance)}
            </Descriptions.Item>
            <Descriptions.Item label="Registered">
              {drawerUser.createdAt
                ? new Date(drawerUser.createdAt).toLocaleString()
                : '-'}
            </Descriptions.Item>
          </Descriptions>
        )}
      </Drawer>

      {/* Wallet adjustment modal */}
      <Modal
        title="Adjust wallet"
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
            label="Adjustment (CAD: positive credits, negative debits)"
            rules={[{ required: true, message: 'Enter adjustment amount' }]}
          >
            <InputNumber
              style={{ width: '100%' }}
              precision={2}
              placeholder="e.g. 10.00"
            />
          </Form.Item>
          <Form.Item
            name="note"
            label="Note"
            rules={[{ required: true, message: 'Please enter a note' }]}
          >
            <Input.TextArea rows={3} placeholder="Reason for adjustment" />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}

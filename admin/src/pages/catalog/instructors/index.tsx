import { useEffect, useRef, useState } from 'react';
import { ActionType, ProColumns, ProTable } from '@ant-design/pro-components';
import { ModalForm, ProFormText, ProFormTextArea } from '@ant-design/pro-components';
import { Avatar, Button, message, Popconfirm } from 'antd';
import { PlusOutlined, UserOutlined } from '@ant-design/icons';
import { getInstructors, createInstructor, updateInstructor, deleteInstructor } from '@/services/api';

export default function InstructorsPage() {
  const actionRef = useRef<ActionType>();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingInstructor, setEditingInstructor] = useState<API.Instructor | null>(null);
  const [data, setData] = useState<API.Instructor[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchData = () => {
    setLoading(true);
    getInstructors()
      .then((result) => setData(Array.isArray(result) ? result : []))
      .catch(() => message.error('获取讲师列表失败'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchData();
  }, []);

  const columns: ProColumns<API.Instructor>[] = [
    { title: 'ID', dataIndex: 'id', width: 60 },
    {
      title: '头像',
      dataIndex: 'avatarUrl',
      width: 70,
      render: (_, record) =>
        record.avatarUrl ? (
          <Avatar src={record.avatarUrl} />
        ) : (
          <Avatar icon={<UserOutlined />} />
        ),
    },
    { title: '讲师名称', dataIndex: 'name' },
    { title: '简介', dataIndex: 'bio', ellipsis: true },
    {
      title: '操作',
      valueType: 'option',
      width: 140,
      render: (_, record) => [
        <a
          key="edit"
          onClick={() => {
            setEditingInstructor(record);
            setModalOpen(true);
          }}
        >
          编辑
        </a>,
        <Popconfirm
          key="delete"
          title="确认删除该讲师？"
          onConfirm={async () => {
            try {
              await deleteInstructor(record.id);
              message.success('删除成功');
              fetchData();
            } catch {
              message.error('删除失败');
            }
          }}
        >
          <a style={{ color: '#ff4d4f' }}>删除</a>
        </Popconfirm>,
      ],
    },
  ];

  return (
    <>
      <ProTable<API.Instructor>
        actionRef={actionRef}
        columns={columns}
        rowKey="id"
        dataSource={data}
        loading={loading}
        search={false}
        toolBarRender={() => [
          <Button
            key="create"
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => {
              setEditingInstructor(null);
              setModalOpen(true);
            }}
          >
            新建讲师
          </Button>,
        ]}
        headerTitle="讲师管理"
      />

      <ModalForm
        title={editingInstructor ? '编辑讲师' : '新建讲师'}
        open={modalOpen}
        initialValues={editingInstructor ?? {}}
        onOpenChange={(open) => {
          setModalOpen(open);
          if (!open) setEditingInstructor(null);
        }}
        onFinish={async (values) => {
          try {
            if (editingInstructor) {
              await updateInstructor(editingInstructor.id, values);
              message.success('更新成功');
            } else {
              await createInstructor(values);
              message.success('创建成功');
            }
            fetchData();
            return true;
          } catch {
            message.error('操作失败');
            return false;
          }
        }}
      >
        <ProFormText name="name" label="讲师名称" rules={[{ required: true }]} />
        <ProFormTextArea name="bio" label="简介" />
        <ProFormText name="avatarUrl" label="头像 URL" />
      </ModalForm>
    </>
  );
}

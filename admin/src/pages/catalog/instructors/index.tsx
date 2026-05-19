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
      .catch(() => message.error('Failed to load instructors'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchData();
  }, []);

  const columns: ProColumns<API.Instructor>[] = [
    { title: 'ID', dataIndex: 'id', width: 60 },
    {
      title: 'Avatar',
      dataIndex: 'avatarUrl',
      width: 70,
      render: (_, record) =>
        record.avatarUrl ? (
          <Avatar src={record.avatarUrl} />
        ) : (
          <Avatar icon={<UserOutlined />} />
        ),
    },
    { title: 'Name', dataIndex: 'name' },
    { title: 'Bio', dataIndex: 'bio', ellipsis: true },
    {
      title: 'Actions',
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
          Edit
        </a>,
        <Popconfirm
          key="delete"
          title="Delete this instructor?"
          onConfirm={async () => {
            try {
              await deleteInstructor(record.id);
              message.success('Deleted');
              fetchData();
            } catch {
              message.error('Delete failed');
            }
          }}
        >
          <a style={{ color: '#ff4d4f' }}>Delete</a>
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
            New instructor
          </Button>,
        ]}
        headerTitle="Instructors"
      />

      <ModalForm
        title={editingInstructor ? 'Edit instructor' : 'New instructor'}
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
              message.success('Updated');
            } else {
              await createInstructor(values);
              message.success('Created');
            }
            fetchData();
            return true;
          } catch {
            message.error('Request failed');
            return false;
          }
        }}
      >
        <ProFormText name="name" label="Name" rules={[{ required: true }]} />
        <ProFormTextArea name="bio" label="Bio" />
        <ProFormText name="avatarUrl" label="Avatar URL" />
      </ModalForm>
    </>
  );
}

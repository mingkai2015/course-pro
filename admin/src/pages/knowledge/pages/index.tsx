import { useRef, useState } from 'react';
import { ActionType, ProColumns, ProTable } from '@ant-design/pro-components';
import {
  ModalForm,
  ProFormText,
  ProFormTextArea,
  ProFormSelect,
} from '@ant-design/pro-components';
import { Button, message, Popconfirm, Tag } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import {
  getKnowledgePages,
  createKnowledgePage,
  updateKnowledgePage,
  deleteKnowledgePage,
} from '@/services/api';

export default function KnowledgePagesPage() {
  const actionRef = useRef<ActionType>();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPage, setEditingPage] = useState<API.KnowledgePage | null>(null);

  const columns: ProColumns<API.KnowledgePage>[] = [
    { title: 'ID', dataIndex: 'id', width: 60, search: false },
    { title: 'Slug', dataIndex: 'slug', copyable: true },
    { title: 'Title', dataIndex: 'title', ellipsis: true },
    {
      title: 'Content module',
      dataIndex: 'contentModule',
      search: false,
    },
    {
      title: 'Visibility',
      dataIndex: 'visibility',
      search: false,
      render: (_, record) => (
        <Tag color={record.visibility === 'PUBLIC' ? 'green' : 'orange'}>
          {record.visibility === 'PUBLIC' ? 'Public' : 'Private'}
        </Tag>
      ),
    },
    {
      title: 'Published',
      dataIndex: 'publishedAt',
      search: false,
      valueType: 'dateTime',
    },
    {
      title: 'Actions',
      valueType: 'option',
      width: 140,
      render: (_, record) => [
        <a
          key="edit"
          onClick={() => {
            setEditingPage(record);
            setModalOpen(true);
          }}
        >
          Edit
        </a>,
        <Popconfirm
          key="delete"
          title="Delete this page?"
          onConfirm={async () => {
            try {
              await deleteKnowledgePage(record.id);
              message.success('Deleted');
              actionRef.current?.reload();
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
      <ProTable<API.KnowledgePage>
        actionRef={actionRef}
        columns={columns}
        rowKey="id"
        request={async (params) => {
          const { current, pageSize, slug, title } = params;
          const result = await getKnowledgePages({ page: (current ?? 1) - 1, size: pageSize, slug, title });
          return {
            data: result?.data ?? [],
            total: result?.total ?? 0,
            success: true,
          };
        }}
        toolBarRender={() => [
          <Button
            key="create"
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => {
              setEditingPage(null);
              setModalOpen(true);
            }}
          >
            New page
          </Button>,
        ]}
        headerTitle="Site pages"
      />

      <ModalForm
        title={editingPage ? 'Edit page' : 'New page'}
        open={modalOpen}
        initialValues={editingPage ?? {}}
        onOpenChange={(open) => {
          setModalOpen(open);
          if (!open) setEditingPage(null);
        }}
        onFinish={async (values) => {
          try {
            if (editingPage) {
              await updateKnowledgePage(editingPage.id, values);
              message.success('Updated');
            } else {
              await createKnowledgePage(values);
              message.success('Created');
            }
            actionRef.current?.reload();
            return true;
          } catch {
            message.error('Request failed');
            return false;
          }
        }}
      >
        <ProFormText name="slug" label="Slug" rules={[{ required: true }]} />
        <ProFormText name="title" label="Title" rules={[{ required: true }]} />
        <ProFormTextArea name="content" label="Body" fieldProps={{ rows: 8 }} />
        <ProFormSelect
          name="contentModule"
          label="Content module"
          options={[
            { label: 'Home', value: 'HOME' },
            { label: 'About', value: 'ABOUT' },
            { label: 'FAQ', value: 'FAQ' },
            { label: 'Policy', value: 'POLICY' },
            { label: 'Other', value: 'OTHER' },
          ]}
        />
        <ProFormSelect
          name="visibility"
          label="Visibility"
          options={[
            { label: 'Public', value: 'PUBLIC' },
            { label: 'Private', value: 'PRIVATE' },
          ]}
        />
      </ModalForm>
    </>
  );
}

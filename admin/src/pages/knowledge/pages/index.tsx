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
    { title: '标题', dataIndex: 'title', ellipsis: true },
    {
      title: '内容模块',
      dataIndex: 'contentModule',
      search: false,
    },
    {
      title: '可见性',
      dataIndex: 'visibility',
      search: false,
      render: (_, record) => (
        <Tag color={record.visibility === 'PUBLIC' ? 'green' : 'orange'}>
          {record.visibility === 'PUBLIC' ? '公开' : '私有'}
        </Tag>
      ),
    },
    {
      title: '发布时间',
      dataIndex: 'publishedAt',
      search: false,
      valueType: 'dateTime',
    },
    {
      title: '操作',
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
          编辑
        </a>,
        <Popconfirm
          key="delete"
          title="确认删除该页面？"
          onConfirm={async () => {
            try {
              await deleteKnowledgePage(record.id);
              message.success('删除成功');
              actionRef.current?.reload();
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
            新建页面
          </Button>,
        ]}
        headerTitle="内容页面管理"
      />

      <ModalForm
        title={editingPage ? '编辑页面' : '新建页面'}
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
              message.success('更新成功');
            } else {
              await createKnowledgePage(values);
              message.success('创建成功');
            }
            actionRef.current?.reload();
            return true;
          } catch {
            message.error('操作失败');
            return false;
          }
        }}
      >
        <ProFormText name="slug" label="Slug" rules={[{ required: true }]} />
        <ProFormText name="title" label="标题" rules={[{ required: true }]} />
        <ProFormTextArea name="content" label="内容" fieldProps={{ rows: 8 }} />
        <ProFormSelect
          name="contentModule"
          label="内容模块"
          options={[
            { label: '首页', value: 'HOME' },
            { label: '关于', value: 'ABOUT' },
            { label: 'FAQ', value: 'FAQ' },
            { label: '政策', value: 'POLICY' },
            { label: '其他', value: 'OTHER' },
          ]}
        />
        <ProFormSelect
          name="visibility"
          label="可见性"
          options={[
            { label: '公开', value: 'PUBLIC' },
            { label: '私有', value: 'PRIVATE' },
          ]}
        />
      </ModalForm>
    </>
  );
}

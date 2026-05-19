import { useRef, useState } from 'react';
import { ActionType, ProColumns, ProTable } from '@ant-design/pro-components';
import { Badge, Button, message, Popconfirm, Select, Space, Upload } from 'antd';
import {
  UploadOutlined,
  SyncOutlined,
} from '@ant-design/icons';
import type { UploadProps } from 'antd';
import { getDocuments, deleteDocument, reindexAll, reindexDocument, uploadDocuments } from '@/services/api';

const statusConfig: Record<
  string,
  { status: 'processing' | 'success' | 'error' | 'warning' | 'default'; text: string }
> = {
  uploaded: { status: 'processing', text: 'Uploaded' },
  indexing: { status: 'warning', text: 'Indexing' },
  indexed: { status: 'success', text: 'Indexed' },
  error: { status: 'error', text: 'Error' },
};

export default function DocumentsPage() {
  const actionRef = useRef<ActionType>();
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [reindexingAll, setReindexingAll] = useState(false);

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return '-';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  };

  const columns: ProColumns<API.Document>[] = [
    { title: 'ID', dataIndex: 'id', width: 60, search: false },
    { title: 'File name', dataIndex: 'originalName', ellipsis: true },
    { title: 'Category', dataIndex: 'category', search: false },
    {
      title: 'Size',
      dataIndex: 'fileSize',
      search: false,
      render: (_, record) => formatFileSize(record.fileSize),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      search: false,
      render: (_, record) => {
        const cfg = statusConfig[record.status ?? ''];
        if (!cfg) return record.status ?? '-';
        return <Badge status={cfg.status} text={cfg.text} />;
      },
    },
    { title: 'Uploaded', dataIndex: 'uploadedAt', search: false, valueType: 'dateTime' },
    {
      title: 'Actions',
      valueType: 'option',
      width: 160,
      render: (_, record) => [
        <a
          key="reindex"
          onClick={async () => {
            try {
              await reindexDocument(record.id);
              message.success('Reindex job queued');
              actionRef.current?.reload();
            } catch {
              message.error('Request failed');
            }
          }}
        >
          Reindex
        </a>,
        <Popconfirm
          key="delete"
          title="Delete this document?"
          onConfirm={async () => {
            try {
              await deleteDocument(record.id);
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

  const uploadProps: UploadProps = {
    name: 'files',
    multiple: true,
    showUploadList: false,
    customRequest: async ({ file, onSuccess, onError }) => {
      const formData = new FormData();
      formData.append('files', file as File);
      try {
        await uploadDocuments(formData, selectedCategory || 'general');
        message.success(`${(file as File).name} uploaded`);
        actionRef.current?.reload();
        onSuccess?.({});
      } catch {
        message.error(`${(file as File).name} upload failed`);
        onError?.(new Error('Upload failed'));
      }
    },
  };

  return (
    <ProTable<API.Document>
      actionRef={actionRef}
      columns={columns}
      rowKey="id"
      request={async (params) => {
        const { current, pageSize } = params;
        const result = await getDocuments({ page: (current ?? 1) - 1, size: pageSize });
        return {
          data: result?.data ?? [],
          total: result?.total ?? 0,
          success: true,
        };
      }}
      search={false}
      headerTitle="Documents"
      toolBarRender={() => [
        <Space key="toolbar">
          <Select
            placeholder="Category"
            allowClear
            style={{ width: 160 }}
            onChange={(val) => setSelectedCategory(val ?? '')}
            options={[
              { label: 'General', value: 'general' },
              { label: 'Course', value: 'course' },
              { label: 'Policy', value: 'policy' },
              { label: 'Other', value: 'other' },
            ]}
          />
          <Upload {...uploadProps}>
            <Button icon={<UploadOutlined />} type="primary">
              Upload
            </Button>
          </Upload>
          <Popconfirm
            title="Rebuild the full search index? This may take a while."
            onConfirm={async () => {
              setReindexingAll(true);
              try {
                await reindexAll();
                message.success('Full reindex queued');
              } catch {
                message.error('Request failed');
              } finally {
                setReindexingAll(false);
              }
            }}
          >
            <Button icon={<SyncOutlined spin={reindexingAll} />}>Rebuild index</Button>
          </Popconfirm>
        </Space>,
      ]}
    />
  );
}

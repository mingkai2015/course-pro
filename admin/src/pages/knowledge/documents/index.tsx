import { useRef, useState } from 'react';
import { ActionType, ProColumns, ProTable } from '@ant-design/pro-components';
import { Badge, Button, message, Popconfirm, Select, Space, Upload } from 'antd';
import {
  UploadOutlined,
  ReloadOutlined,
  SyncOutlined,
} from '@ant-design/icons';
import type { UploadProps } from 'antd';
import { getDocuments, deleteDocument, reindexAll, reindexDocument, uploadDocuments } from '@/services/api';

const ACCESS_TOKEN_KEY = 'course-shop-auth';

const statusConfig: Record<
  string,
  { status: 'processing' | 'success' | 'error' | 'warning' | 'default'; text: string }
> = {
  uploaded: { status: 'processing', text: '已上传' },
  indexing: { status: 'warning', text: '索引中' },
  indexed: { status: 'success', text: '已索引' },
  error: { status: 'error', text: '错误' },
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
    { title: '文件名', dataIndex: 'originalName', ellipsis: true },
    { title: '分类', dataIndex: 'category', search: false },
    {
      title: '文件大小',
      dataIndex: 'fileSize',
      search: false,
      render: (_, record) => formatFileSize(record.fileSize),
    },
    {
      title: '状态',
      dataIndex: 'status',
      search: false,
      render: (_, record) => {
        const cfg = statusConfig[record.status ?? ''];
        if (!cfg) return record.status ?? '-';
        return <Badge status={cfg.status} text={cfg.text} />;
      },
    },
    { title: '上传时间', dataIndex: 'uploadedAt', search: false, valueType: 'dateTime' },
    {
      title: '操作',
      valueType: 'option',
      width: 160,
      render: (_, record) => [
        <a
          key="reindex"
          onClick={async () => {
            try {
              await reindexDocument(record.id);
              message.success('重新索引任务已提交');
              actionRef.current?.reload();
            } catch {
              message.error('操作失败');
            }
          }}
        >
          重新索引
        </a>,
        <Popconfirm
          key="delete"
          title="确认删除该文档？"
          onConfirm={async () => {
            try {
              await deleteDocument(record.id);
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

  const uploadProps: UploadProps = {
    name: 'files',
    multiple: true,
    showUploadList: false,
    customRequest: async ({ file, onSuccess, onError }) => {
      const formData = new FormData();
      formData.append('files', file as File);
      try {
        await uploadDocuments(formData, selectedCategory || 'general');
        message.success(`${(file as File).name} 上传成功`);
        actionRef.current?.reload();
        onSuccess?.({});
      } catch {
        message.error(`${(file as File).name} 上传失败`);
        onError?.(new Error('上传失败'));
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
      headerTitle="文档管理"
      toolBarRender={() => [
        <Space key="toolbar">
          <Select
            placeholder="选择分类"
            allowClear
            style={{ width: 160 }}
            onChange={(val) => setSelectedCategory(val ?? '')}
            options={[
              { label: '通用', value: 'general' },
              { label: '课程', value: 'course' },
              { label: '政策', value: 'policy' },
              { label: '其他', value: 'other' },
            ]}
          />
          <Upload {...uploadProps}>
            <Button icon={<UploadOutlined />} type="primary">
              上传文档
            </Button>
          </Upload>
          <Popconfirm
            title="确认全量重建索引？这可能需要一段时间。"
            onConfirm={async () => {
              setReindexingAll(true);
              try {
                await reindexAll();
                message.success('全量重建索引任务已提交');
              } catch {
                message.error('操作失败');
              } finally {
                setReindexingAll(false);
              }
            }}
          >
            <Button icon={<SyncOutlined spin={reindexingAll} />}>全量重建索引</Button>
          </Popconfirm>
        </Space>,
      ]}
    />
  );
}

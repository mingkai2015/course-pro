import { useEffect, useState } from 'react';
import { Button, message, Modal, Popconfirm, Table, Form, Input, Select } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { getCategories, createCategory, updateCategory, deleteCategory } from '@/services/api';

export default function CategoriesPage() {
  const [data, setData] = useState<API.Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<API.Category | null>(null);
  const [form] = Form.useForm();

  const fetchData = () => {
    setLoading(true);
    getCategories()
      .then((result) => setData(Array.isArray(result) ? result : []))
      .catch(() => message.error('Failed to load categories'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchData();
  }, []);

  const flatCategories = (cats: API.Category[]): API.Category[] => {
    const result: API.Category[] = [];
    const traverse = (list: API.Category[]) => {
      list.forEach((c) => {
        result.push(c);
        if (c.children) traverse(c.children);
      });
    };
    traverse(cats);
    return result;
  };

  const flat = flatCategories(data);

  const columns = [
    { title: 'ID', dataIndex: 'id', width: 60 },
    { title: 'Name', dataIndex: 'name' },
    {
      title: 'Parent',
      dataIndex: 'parentId',
      render: (parentId?: number) => {
        if (!parentId) return '-';
        const parent = flat.find((c) => c.id === parentId);
        return parent?.name ?? parentId;
      },
    },
    {
      title: 'Actions',
      width: 140,
      render: (_: any, record: API.Category) => (
        <>
          <a
            onClick={() => {
              setEditingCategory(record);
              form.setFieldsValue(record);
              setModalOpen(true);
            }}
            style={{ marginRight: 12 }}
          >
            Edit
          </a>
          <Popconfirm
            title="Delete this category?"
            onConfirm={async () => {
              try {
                await deleteCategory(record.id);
                message.success('Deleted');
                fetchData();
              } catch {
                message.error('Delete failed');
              }
            }}
          >
            <a style={{ color: '#ff4d4f' }}>Delete</a>
          </Popconfirm>
        </>
      ),
    },
  ];

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      if (editingCategory) {
        await updateCategory(editingCategory.id, values);
        message.success('Updated');
      } else {
        await createCategory(values);
        message.success('Created');
      }
      setModalOpen(false);
      setEditingCategory(null);
      form.resetFields();
      fetchData();
    } catch {
      message.error('Request failed');
    }
  };

  return (
    <div style={{ padding: 24 }}>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between' }}>
        <h3 style={{ margin: 0 }}>Categories</h3>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => {
            setEditingCategory(null);
            form.resetFields();
            setModalOpen(true);
          }}
        >
          New category
        </Button>
      </div>

      <Table
        dataSource={flat}
        columns={columns}
        rowKey="id"
        loading={loading}
        pagination={{ pageSize: 20 }}
      />

      <Modal
        title={editingCategory ? 'Edit category' : 'New category'}
        open={modalOpen}
        onOk={handleSubmit}
        onCancel={() => {
          setModalOpen(false);
          setEditingCategory(null);
          form.resetFields();
        }}
      >
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="Category name" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="parentId" label="Parent category (optional)">
            <Select
              allowClear
              options={flat
                .filter((c) => !editingCategory || c.id !== editingCategory.id)
                .map((c) => ({ label: c.name, value: c.id }))}
            />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

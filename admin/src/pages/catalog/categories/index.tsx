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
      .catch(() => message.error('获取分类失败'))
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
    { title: '分类名称', dataIndex: 'name' },
    {
      title: '父分类',
      dataIndex: 'parentId',
      render: (parentId?: number) => {
        if (!parentId) return '-';
        const parent = flat.find((c) => c.id === parentId);
        return parent?.name ?? parentId;
      },
    },
    {
      title: '操作',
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
            编辑
          </a>
          <Popconfirm
            title="确认删除该分类？"
            onConfirm={async () => {
              try {
                await deleteCategory(record.id);
                message.success('删除成功');
                fetchData();
              } catch {
                message.error('删除失败');
              }
            }}
          >
            <a style={{ color: '#ff4d4f' }}>删除</a>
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
        message.success('更新成功');
      } else {
        await createCategory(values);
        message.success('创建成功');
      }
      setModalOpen(false);
      setEditingCategory(null);
      form.resetFields();
      fetchData();
    } catch {
      message.error('操作失败');
    }
  };

  return (
    <div style={{ padding: 24 }}>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between' }}>
        <h3 style={{ margin: 0 }}>分类管理</h3>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => {
            setEditingCategory(null);
            form.resetFields();
            setModalOpen(true);
          }}
        >
          新建分类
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
        title={editingCategory ? '编辑分类' : '新建分类'}
        open={modalOpen}
        onOk={handleSubmit}
        onCancel={() => {
          setModalOpen(false);
          setEditingCategory(null);
          form.resetFields();
        }}
      >
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="分类名称" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="parentId" label="父分类（可选）">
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

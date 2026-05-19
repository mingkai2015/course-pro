import { useEffect, useRef, useState } from 'react';
import { ActionType, ProColumns, ProTable } from '@ant-design/pro-components';
import {
  ModalForm,
  ProFormText,
  ProFormTextArea,
  ProFormSelect,
  ProFormDigit,
} from '@ant-design/pro-components';
import { Button, message, Popconfirm, Tag } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import {
  getCourses,
  createCourse,
  updateCourse,
  deleteCourse,
  getCategories,
  getInstructors,
} from '@/services/api';

const difficultyMap: Record<string, { text: string; color: string }> = {
  BEGINNER: { text: '入门', color: 'green' },
  INTERMEDIATE: { text: '中级', color: 'orange' },
  ADVANCED: { text: '高级', color: 'red' },
};

const statusMap: Record<string, { text: string; color: string }> = {
  DRAFT: { text: '草稿', color: 'default' },
  PUBLISHED: { text: '已发布', color: 'success' },
  ARCHIVED: { text: '已归档', color: 'warning' },
};

export default function CoursesPage() {
  const actionRef = useRef<ActionType>();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<API.Course | null>(null);
  const [categories, setCategories] = useState<API.Category[]>([]);
  const [instructors, setInstructors] = useState<API.Instructor[]>([]);

  useEffect(() => {
    getCategories().then((data) => setCategories(Array.isArray(data) ? data : []));
    getInstructors().then((data) => setInstructors(Array.isArray(data) ? data : []));
  }, []);

  const columns: ProColumns<API.Course>[] = [
    { title: 'ID', dataIndex: 'id', width: 60, search: false },
    { title: '课程名称', dataIndex: 'title', ellipsis: true },
    { title: '分类', dataIndex: 'categoryName', search: false },
    { title: '讲师', dataIndex: 'instructorName', search: false },
    {
      title: '难度',
      dataIndex: 'difficulty',
      search: false,
      render: (_, record) => {
        const d = difficultyMap[record.difficulty ?? ''];
        return d ? <Tag color={d.color}>{d.text}</Tag> : '-';
      },
    },
    {
      title: '状态',
      dataIndex: 'status',
      search: false,
      render: (_, record) => {
        const s = statusMap[record.status ?? ''];
        return s ? <Tag color={s.color}>{s.text}</Tag> : '-';
      },
    },
    { title: '创建时间', dataIndex: 'createdAt', search: false, valueType: 'dateTime' },
    {
      title: '操作',
      valueType: 'option',
      width: 140,
      render: (_, record) => [
        <a
          key="edit"
          onClick={() => {
            setEditingCourse(record);
            setModalOpen(true);
          }}
        >
          编辑
        </a>,
        <Popconfirm
          key="delete"
          title="确认删除该课程？"
          onConfirm={async () => {
            try {
              await deleteCourse(record.id);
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
      <ProTable<API.Course>
        actionRef={actionRef}
        columns={columns}
        rowKey="id"
        request={async (params) => {
          const { current, pageSize, title } = params;
          const result = await getCourses({ page: (current ?? 1) - 1, size: pageSize, title });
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
              setEditingCourse(null);
              setModalOpen(true);
            }}
          >
            新建课程
          </Button>,
        ]}
        headerTitle="课程管理"
      />

      <ModalForm
        title={editingCourse ? '编辑课程' : '新建课程'}
        open={modalOpen}
        initialValues={editingCourse ?? {}}
        onOpenChange={(open) => {
          setModalOpen(open);
          if (!open) setEditingCourse(null);
        }}
        onFinish={async (values) => {
          try {
            if (editingCourse) {
              await updateCourse(editingCourse.id, values);
              message.success('更新成功');
            } else {
              await createCourse(values);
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
        <ProFormText name="title" label="课程名称" rules={[{ required: true }]} />
        <ProFormText name="subtitle" label="副标题" />
        <ProFormTextArea name="description" label="课程描述" />
        <ProFormSelect
          name="categoryId"
          label="分类"
          options={categories.map((c) => ({ label: c.name, value: c.id }))}
        />
        <ProFormSelect
          name="instructorId"
          label="讲师"
          options={instructors.map((i) => ({ label: i.name, value: i.id }))}
        />
        <ProFormSelect
          name="difficulty"
          label="难度"
          options={[
            { label: '入门', value: 'BEGINNER' },
            { label: '中级', value: 'INTERMEDIATE' },
            { label: '高级', value: 'ADVANCED' },
          ]}
        />
        <ProFormDigit name="durationHours" label="课时（小时）" min={0} />
        <ProFormSelect
          name="status"
          label="状态"
          options={[
            { label: '草稿', value: 'DRAFT' },
            { label: '已发布', value: 'PUBLISHED' },
            { label: '已归档', value: 'ARCHIVED' },
          ]}
        />
      </ModalForm>
    </>
  );
}

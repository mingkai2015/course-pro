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
  BEGINNER: { text: 'Intro', color: 'green' },
  INTERMEDIATE: { text: 'Intermediate', color: 'orange' },
  ADVANCED: { text: 'Advanced', color: 'red' },
};

const statusMap: Record<string, { text: string; color: string }> = {
  DRAFT: { text: 'Draft', color: 'default' },
  PUBLISHED: { text: 'Published', color: 'success' },
  ARCHIVED: { text: 'Archived', color: 'warning' },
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
    { title: 'Title', dataIndex: 'title', ellipsis: true },
    { title: 'Category', dataIndex: 'categoryName', search: false },
    { title: 'Instructor', dataIndex: 'instructorName', search: false },
    {
      title: 'Level',
      dataIndex: 'difficulty',
      search: false,
      render: (_, record) => {
        const d = difficultyMap[record.difficulty ?? ''];
        return d ? <Tag color={d.color}>{d.text}</Tag> : '-';
      },
    },
    {
      title: 'Status',
      dataIndex: 'status',
      search: false,
      render: (_, record) => {
        const s = statusMap[record.status ?? ''];
        return s ? <Tag color={s.color}>{s.text}</Tag> : '-';
      },
    },
    { title: 'Created', dataIndex: 'createdAt', search: false, valueType: 'dateTime' },
    {
      title: 'Actions',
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
          Edit
        </a>,
        <Popconfirm
          key="delete"
          title="Delete this course?"
          onConfirm={async () => {
            try {
              await deleteCourse(record.id);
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
            New course
          </Button>,
        ]}
        headerTitle="Courses"
      />

      <ModalForm
        title={editingCourse ? 'Edit course' : 'New course'}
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
              message.success('Updated');
            } else {
              await createCourse(values);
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
        <ProFormText name="title" label="Title" rules={[{ required: true }]} />
        <ProFormText name="subtitle" label="Subtitle" />
        <ProFormTextArea name="description" label="Description" />
        <ProFormSelect
          name="categoryId"
          label="Category"
          options={categories.map((c) => ({ label: c.name, value: c.id }))}
        />
        <ProFormSelect
          name="instructorId"
          label="Instructor"
          options={instructors.map((i) => ({ label: i.name, value: i.id }))}
        />
        <ProFormSelect
          name="difficulty"
          label="Level"
          options={[
            { label: 'Intro', value: 'BEGINNER' },
            { label: 'Intermediate', value: 'INTERMEDIATE' },
            { label: 'Advanced', value: 'ADVANCED' },
          ]}
        />
        <ProFormDigit name="durationHours" label="Duration (hours)" min={0} />
        <ProFormSelect
          name="status"
          label="Status"
          options={[
            { label: 'Draft', value: 'DRAFT' },
            { label: 'Published', value: 'PUBLISHED' },
            { label: 'Archived', value: 'ARCHIVED' },
          ]}
        />
      </ModalForm>
    </>
  );
}

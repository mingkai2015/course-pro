import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Typography,
  Table,
  Tag,
  Button,
  Space,
  Modal,
  Form,
  Input,
  Radio,
  Select,
  message,
  Spin,
  Card,
} from 'antd';
import { CheckOutlined, CloseOutlined } from '@ant-design/icons';
import { api } from '../../services/api';

const { Title, Text } = Typography;

interface LeaveDto {
  id: number;
  enrollmentId: number;
  userId: number;
  studentEmail: string;
  courseTitle: string;
  cohortName: string | null;
  leaveDate: string;
  reason: string;
  status: string;
  adminNote: string | null;
  createdAt: string;
}

const statusColors: Record<string, string> = {
  PENDING: 'gold',
  APPROVED: 'green',
  REJECTED: 'red',
};

const statusLabels: Record<string, string> = {
  PENDING: 'Pending',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
};

export function LeavesPage() {
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [reviewTarget, setReviewTarget] = useState<LeaveDto | null>(null);
  const [form] = Form.useForm();
  const queryClient = useQueryClient();
  const [messageApi, contextHolder] = message.useMessage();

  const { data: leaves, isLoading } = useQuery({
    queryKey: ['instructor', 'leaves', statusFilter],
    queryFn: () =>
      api
        .get<LeaveDto[]>('/instructor/leaves', {
          params: statusFilter ? { status: statusFilter } : {},
        })
        .then((r) => r.data),
  });

  const reviewMutation = useMutation({
    mutationFn: ({ id, action, note }: { id: number; action: string; note: string }) =>
      api.post(`/instructor/leaves/${id}/review`, { action, note }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['instructor', 'leaves'] });
    },
  });

  const handleReview = async (values: { action: string; note: string }) => {
    if (!reviewTarget) return;
    try {
      await reviewMutation.mutateAsync({
        id: reviewTarget.id,
        action: values.action,
        note: values.note ?? '',
      });
      messageApi.success(values.action === 'APPROVED' ? 'Leave approved' : 'Leave denied');
      setReviewTarget(null);
      form.resetFields();
    } catch {
      messageApi.error('Something went wrong. Try again.');
    }
  };

  const columns = [
    {
      title: 'Student',
      dataIndex: 'studentEmail',
      render: (email: string) => <Text>{email}</Text>,
    },
    {
      title: 'Course / cohort',
      render: (_: unknown, r: LeaveDto) => (
        <div>
          <Text>{r.courseTitle}</Text>
          {r.cohortName && (
            <>
              <br />
              <Text type="secondary" style={{ fontSize: 12 }}>
                {r.cohortName}
              </Text>
            </>
          )}
        </div>
      ),
    },
    {
      title: 'Leave date',
      dataIndex: 'leaveDate',
      width: 120,
    },
    {
      title: 'Reason',
      dataIndex: 'reason',
      ellipsis: true,
      width: 200,
    },
    {
      title: 'Status',
      dataIndex: 'status',
      width: 100,
      render: (s: string) => (
        <Tag color={statusColors[s] ?? 'default'}>
          {statusLabels[s] ?? s}
        </Tag>
      ),
    },
    {
      title: 'Actions',
      width: 140,
      render: (_: unknown, r: LeaveDto) =>
        r.status === 'PENDING' ? (
          <Space size="small">
            <Button
              type="primary"
              size="small"
              icon={<CheckOutlined />}
              onClick={() => {
                setReviewTarget(r);
                form.setFieldValue('action', 'APPROVED');
              }}
            >
              Approve
            </Button>
            <Button
              danger
              size="small"
              icon={<CloseOutlined />}
              onClick={() => {
                setReviewTarget(r);
                form.setFieldValue('action', 'REJECTED');
              }}
            >
              Deny
            </Button>
          </Space>
        ) : (
          <Text type="secondary" style={{ fontSize: 12 }}>
            {r.adminNote ?? '—'}
          </Text>
        ),
    },
  ];

  return (
    <div>
      {contextHolder}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 20,
        }}
      >
        <Title level={4} style={{ margin: 0 }}>
          Leave approvals
        </Title>
        <Select
          style={{ width: 140 }}
          value={statusFilter || 'all'}
          onChange={(v) => setStatusFilter(v === 'all' ? '' : v)}
          options={[
            { value: 'all', label: 'All statuses' },
            { value: 'PENDING', label: 'Pending' },
            { value: 'APPROVED', label: 'Approved' },
            { value: 'REJECTED', label: 'Rejected' },
          ]}
        />
      </div>

      <Card>
        {isLoading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}>
            <Spin />
          </div>
        ) : (
          <Table
            dataSource={leaves}
            columns={columns}
            rowKey="id"
            pagination={{ pageSize: 20 }}
            locale={{ emptyText: 'No leave requests' }}
          />
        )}
      </Card>

      <Modal
        title={
          reviewTarget
            ? `Review leave — ${reviewTarget.studentEmail} (${reviewTarget.leaveDate})`
            : ''
        }
        open={!!reviewTarget}
        onCancel={() => {
          setReviewTarget(null);
          form.resetFields();
        }}
        footer={null}
        width={480}
      >
        {reviewTarget && (
          <div style={{ marginBottom: 16, padding: '12px 16px', background: '#f9f9f9', borderRadius: 8 }}>
            <Text type="secondary">Reason: </Text>
            <Text>{reviewTarget.reason}</Text>
          </div>
        )}

        <Form form={form} layout="vertical" onFinish={handleReview}>
          <Form.Item name="action" label="Decision" rules={[{ required: true }]}>
            <Radio.Group>
              <Radio.Button value="APPROVED">Approve</Radio.Button>
              <Radio.Button value="REJECTED">Deny</Radio.Button>
            </Radio.Group>
          </Form.Item>

          <Form.Item name="note" label="Note to student (optional)">
            <Input.TextArea rows={3} placeholder="Add context if helpful" />
          </Form.Item>

          <Form.Item style={{ marginBottom: 0, textAlign: 'right' }}>
            <Space>
              <Button
                onClick={() => {
                  setReviewTarget(null);
                  form.resetFields();
                }}
              >
                Cancel
              </Button>
              <Button
                type="primary"
                htmlType="submit"
                loading={reviewMutation.isPending}
              >
                Submit
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

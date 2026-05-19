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
  PENDING: '待审批',
  APPROVED: '已批准',
  REJECTED: '已拒绝',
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
      messageApi.success(values.action === 'APPROVED' ? '已批准请假' : '已拒绝请假');
      setReviewTarget(null);
      form.resetFields();
    } catch {
      messageApi.error('操作失败，请重试');
    }
  };

  const columns = [
    {
      title: '学员',
      dataIndex: 'studentEmail',
      render: (email: string) => <Text>{email}</Text>,
    },
    {
      title: '课程 / 班期',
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
      title: '请假日期',
      dataIndex: 'leaveDate',
      width: 120,
    },
    {
      title: '原因',
      dataIndex: 'reason',
      ellipsis: true,
      width: 200,
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 100,
      render: (s: string) => (
        <Tag color={statusColors[s] ?? 'default'}>
          {statusLabels[s] ?? s}
        </Tag>
      ),
    },
    {
      title: '操作',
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
              批准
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
              拒绝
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
          请假审批
        </Title>
        <Select
          style={{ width: 140 }}
          value={statusFilter || 'all'}
          onChange={(v) => setStatusFilter(v === 'all' ? '' : v)}
          options={[
            { value: 'all', label: '全部状态' },
            { value: 'PENDING', label: '待审批' },
            { value: 'APPROVED', label: '已批准' },
            { value: 'REJECTED', label: '已拒绝' },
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
            locale={{ emptyText: '暂无请假申请' }}
          />
        )}
      </Card>

      <Modal
        title={
          reviewTarget
            ? `审批请假 — ${reviewTarget.studentEmail} (${reviewTarget.leaveDate})`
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
            <Text type="secondary">请假原因：</Text>
            <Text>{reviewTarget.reason}</Text>
          </div>
        )}

        <Form form={form} layout="vertical" onFinish={handleReview}>
          <Form.Item name="action" label="审批结果" rules={[{ required: true }]}>
            <Radio.Group>
              <Radio.Button value="APPROVED">批准</Radio.Button>
              <Radio.Button value="REJECTED">拒绝</Radio.Button>
            </Radio.Group>
          </Form.Item>

          <Form.Item name="note" label="审批备注（可选）">
            <Input.TextArea rows={3} placeholder="如有说明，请填写" />
          </Form.Item>

          <Form.Item style={{ marginBottom: 0, textAlign: 'right' }}>
            <Space>
              <Button
                onClick={() => {
                  setReviewTarget(null);
                  form.resetFields();
                }}
              >
                取消
              </Button>
              <Button
                type="primary"
                htmlType="submit"
                loading={reviewMutation.isPending}
              >
                确认提交
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

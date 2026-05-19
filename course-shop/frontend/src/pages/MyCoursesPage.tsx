import { useState } from 'react';
import dayjs, { type Dayjs } from 'dayjs';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Tabs,
  Card,
  Tag,
  Progress,
  Spin,
  Empty,
  Button,
  Modal,
  Form,
  DatePicker,
  Input,
  Select,
  Table,
  Typography,
  Space,
  Row,
  Col,
  Calendar,
  Badge,
  Statistic,
  Alert,
  Tooltip,
} from 'antd';
import {
  BookOutlined,
  CalendarOutlined,
  ClockCircleOutlined,
  PlusOutlined,
  SendOutlined,
} from '@ant-design/icons';
import { api } from '../services/api';
import type { Enrollment, LeaveRequest } from '../types/domain';

const { Title, Text } = Typography;
const { TextArea } = Input;

// --- Status badges ---
function EnrollmentStatusTag({ status }: { status: Enrollment['status'] }) {
  const map = {
    ACTIVE: { color: 'success', text: 'Active' },
    CANCELLED: { color: 'default', text: 'Cancelled' },
    REFUNDED: { color: 'error', text: 'Refunded' },
  } as const;
  const { color, text } = map[status] ?? { color: 'default', text: status };
  return <Tag color={color}>{text}</Tag>;
}

function LeaveStatusTag({ status }: { status: LeaveRequest['status'] }) {
  const map = {
    PENDING: { color: 'processing', text: 'Pending' },
    APPROVED: { color: 'success', text: 'Approved' },
    REJECTED: { color: 'error', text: 'Rejected' },
  } as const;
  const { color, text } = map[status] ?? { color: 'default', text: status };
  return <Tag color={color}>{text}</Tag>;
}

// --- Enrollments tab ---
function EnrollmentList({
  enrollments,
  onLeave,
}: {
  enrollments: Enrollment[];
  onLeave: (enrollment: Enrollment) => void;
}) {
  if (enrollments.length === 0) {
    return (
      <Empty description="You have no enrollments yet" image={Empty.PRESENTED_IMAGE_SIMPLE}>
        <Link to="/">
          <Button type="primary">Browse courses</Button>
        </Link>
      </Empty>
    );
  }

  return (
    <Row gutter={[16, 16]}>
      {enrollments.map((e) => {
        const lessonPct = e.totalLessons > 0 ? Math.round((e.attendedLessons / e.totalLessons) * 100) : 0;
        return (
          <Col key={e.id} xs={24} lg={12}>
            <Card
              style={{ borderRadius: 12, height: '100%' }}
              styles={{ body: { padding: 20 } }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <EnrollmentStatusTag status={e.status} />
                  <div style={{ fontWeight: 700, fontSize: 16, color: '#0f172a', marginTop: 6 }}>
                    {e.courseTitle}
                  </div>
                  <Text type="secondary" style={{ fontSize: 13 }}>{e.productTitle}</Text>
                </div>
                {e.status === 'ACTIVE' && e.cohortId && (
                  <Button
                    size="small"
                    icon={<CalendarOutlined />}
                    onClick={() => onLeave(e)}
                    style={{ marginLeft: 8, flexShrink: 0 }}
                  >
                    Request leave
                  </Button>
                )}
              </div>

              {/* Cohort info */}
              {e.cohortName && (
                <Space style={{ marginBottom: 12 }}>
                  <Text type="secondary" style={{ fontSize: 13 }}>
                    <ClockCircleOutlined style={{ marginRight: 4 }} />
                    {e.cohortName}
                  </Text>
                  {e.cohortStartsAt && e.cohortEndsAt && (
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      {e.cohortStartsAt} ~ {e.cohortEndsAt}
                    </Text>
                  )}
                </Space>
              )}

              {/* Lesson progress */}
              {e.totalLessons > 0 ? (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                    <Text style={{ fontSize: 13 }}>Lessons</Text>
                    <Space size={16}>
                      <Statistic
                        value={e.attendedLessons}
                        suffix={`/ ${e.totalLessons}`}
                        valueStyle={{ fontSize: 13, color: '#1677ff' }}
                        title={<Text style={{ fontSize: 11 }}>Completed</Text>}
                      />
                      <Tooltip title="Lessons remaining">
                        <Tag color="blue">{e.remainingLessons} left</Tag>
                      </Tooltip>
                    </Space>
                  </div>
                  <Progress
                    percent={lessonPct}
                    strokeColor="#1677ff"
                    trailColor="#e2e8f0"
                    size="small"
                    format={(pct) => `${pct}%`}
                  />
                </div>
              ) : (
                <Text type="secondary" style={{ fontSize: 12 }}>
                  Enrolled on {new Date(e.createdAt).toLocaleDateString('en-US')}
                </Text>
              )}
            </Card>
          </Col>
        );
      })}
    </Row>
  );
}

// --- Calendar tab ---
function CourseCalendar({ enrollments }: { enrollments: Enrollment[] }) {
  const dateMap = new Map<string, string[]>();
  for (const e of enrollments) {
    if (!e.cohortStartsAt || !e.cohortEndsAt) continue;
    const start = dayjs(e.cohortStartsAt);
    const end = dayjs(e.cohortEndsAt);
    let cur = start;
    while (cur.isBefore(end) || cur.isSame(end, 'day')) {
      const key = cur.format('YYYY-MM-DD');
      const label = e.courseTitle;
      dateMap.set(key, [...(dateMap.get(key) ?? []), label]);
      cur = cur.add(1, 'day');
    }
  }

  const cellRender = (value: Dayjs) => {
    const key = value.format('YYYY-MM-DD');
    const labels = dateMap.get(key);
    if (!labels?.length) return null;
    return (
      <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
        {labels.slice(0, 2).map((label, i) => (
          <li key={i}>
            <Badge
              color="#1677ff"
              text={<Text style={{ fontSize: 10 }}>{label.slice(0, 8)}</Text>}
            />
          </li>
        ))}
        {labels.length > 2 && (
          <li>
            <Text type="secondary" style={{ fontSize: 10 }}>+{labels.length - 2} more</Text>
          </li>
        )}
      </ul>
    );
  };

  if (enrollments.filter((e) => e.cohortStartsAt).length === 0) {
    return (
      <Alert
        message="No calendar data yet"
        description="Only in-person cohorts with start and end dates appear here. Self-paced offerings are hidden."
        type="info"
        showIcon
        style={{ marginBottom: 16 }}
      />
    );
  }

  return (
    <Card style={{ borderRadius: 12 }}>
      <div style={{ marginBottom: 12 }}>
        <Text type="secondary" style={{ fontSize: 13 }}>Highlighted days are when cohorts meet. Tap a date for details.</Text>
      </div>
      <Calendar cellRender={cellRender} />
    </Card>
  );
}

// --- Leave history tab ---
function LeaveTab({ enrollments }: { enrollments: Enrollment[] }) {
  const qc = useQueryClient();
  const [form] = Form.useForm();
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedEnrollmentId, setSelectedEnrollmentId] = useState<number | null>(null);

  const { data: leaves, isLoading } = useQuery({
    queryKey: ['me', 'leaves'],
    queryFn: async () => {
      const res = await api.get<LeaveRequest[]>('/me/leaves');
      return res.data;
    },
  });

  const createLeave = useMutation({
    mutationFn: async (values: { enrollmentId: number; leaveDate: Dayjs; reason: string }) => {
      await api.post('/me/leaves', {
        enrollmentId: values.enrollmentId,
        leaveDate: values.leaveDate.format('YYYY-MM-DD'),
        reason: values.reason,
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['me', 'leaves'] });
      setModalOpen(false);
      form.resetFields();
    },
  });

  const activeEnrollments = enrollments.filter((e) => e.status === 'ACTIVE' && e.cohortId);

  const columns = [
    {
      title: 'Course',
      dataIndex: 'courseTitle',
      key: 'courseTitle',
      render: (text: string, record: LeaveRequest) => (
        <div>
          <div style={{ fontWeight: 500 }}>{text}</div>
          {record.cohortName && <Text type="secondary" style={{ fontSize: 12 }}>{record.cohortName}</Text>}
        </div>
      ),
    },
    {
      title: 'Leave date',
      dataIndex: 'leaveDate',
      key: 'leaveDate',
      render: (d: string) => dayjs(d).format('MMM D, YYYY'),
      width: 140,
    },
    {
      title: 'Reason',
      dataIndex: 'reason',
      key: 'reason',
      ellipsis: true,
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (s: LeaveRequest['status']) => <LeaveStatusTag status={s} />,
    },
    {
      title: 'Staff note',
      dataIndex: 'adminNote',
      key: 'adminNote',
      render: (note: string | null) => note ? <Text type="secondary">{note}</Text> : <Text type="secondary">—</Text>,
    },
    {
      title: 'Submitted',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 120,
      render: (d: string) => dayjs(d).format('MM-DD HH:mm'),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div>
          <Title level={5} style={{ margin: 0 }}>Leave requests</Title>
          <Text type="secondary" style={{ fontSize: 13 }}>In-person cohorts only. Submit at least one day ahead.</Text>
        </div>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => setModalOpen(true)}
          disabled={activeEnrollments.length === 0}
        >
          Request leave
        </Button>
      </div>

      {activeEnrollments.length === 0 && (
        <Alert
          message="No cohorts eligible for leave"
          description="Only active in-person cohorts can request leave."
          type="info"
          showIcon
          style={{ marginBottom: 16 }}
        />
      )}

      <Table
        dataSource={leaves ?? []}
        columns={columns}
        rowKey="id"
        loading={isLoading}
        locale={{ emptyText: <Empty description="No leave requests yet" image={Empty.PRESENTED_IMAGE_SIMPLE} /> }}
        pagination={{ pageSize: 10, hideOnSinglePage: true }}
        scroll={{ x: 700 }}
      />

      <Modal
        title="Request leave"
        open={modalOpen}
        onCancel={() => { setModalOpen(false); form.resetFields(); }}
        footer={null}
        destroyOnClose
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={(values) => createLeave.mutate({
            enrollmentId: selectedEnrollmentId ?? values.enrollmentId,
            leaveDate: values.leaveDate,
            reason: values.reason,
          })}
          initialValues={{ enrollmentId: selectedEnrollmentId ?? activeEnrollments[0]?.id }}
        >
          <Form.Item label="Course" name="enrollmentId" rules={[{ required: true, message: 'Select a course' }]}>
            <Select
              options={activeEnrollments.map((e) => ({
                value: e.id,
                label: `${e.courseTitle}${e.cohortName ? ` · ${e.cohortName}` : ''}`,
              }))}
              onChange={(v) => setSelectedEnrollmentId(v)}
            />
          </Form.Item>
          <Form.Item label="Leave date" name="leaveDate" rules={[{ required: true, message: 'Pick a date' }]}>
            <DatePicker style={{ width: '100%' }} disabledDate={(d) => d.isBefore(dayjs(), 'day')} />
          </Form.Item>
          <Form.Item
            label="Reason"
            name="reason"
            rules={[{ required: true, message: 'Enter a reason' }, { min: 5, message: 'Use at least 5 characters' }]}
          >
            <TextArea rows={3} placeholder="Explain why you need leave (e.g. trip, illness)" showCount maxLength={200} />
          </Form.Item>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <Button onClick={() => { setModalOpen(false); form.resetFields(); }}>Cancel</Button>
            <Button
              type="primary"
              htmlType="submit"
              loading={createLeave.isPending}
              icon={<SendOutlined />}
            >
              Submit
            </Button>
          </div>
          {createLeave.isError && (
            <Alert message="Submit failed. Try again shortly." type="error" showIcon style={{ marginTop: 8 }} />
          )}
        </Form>
      </Modal>
    </div>
  );
}

// --- Page shell ---
export function MyCoursesPage() {
  const [leaveModalTarget, setLeaveModalTarget] = useState<Enrollment | null>(null);
  const qc = useQueryClient();
  const [leaveForm] = Form.useForm();

  const { data, isLoading, error } = useQuery({
    queryKey: ['me', 'enrollments'],
    queryFn: async () => {
      const res = await api.get<{ items: Enrollment[] }>('/me/enrollments');
      return res.data.items ?? [];
    },
  });

  const createLeaveFromCard = useMutation({
    mutationFn: async (values: { leaveDate: Dayjs; reason: string }) => {
      if (!leaveModalTarget) return;
      await api.post('/me/leaves', {
        enrollmentId: leaveModalTarget.id,
        leaveDate: values.leaveDate.format('YYYY-MM-DD'),
        reason: values.reason,
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['me', 'leaves'] });
      setLeaveModalTarget(null);
      leaveForm.resetFields();
    },
  });

  if (isLoading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}>
        <Spin size="large" tip="Loading enrollments…" />
      </div>
    );
  }

  if (error) {
    return <Alert message="Could not load this page. Refresh and try again." type="error" showIcon />;
  }

  const enrollments = data ?? [];

  const tabItems = [
    {
      key: 'courses',
      label: (
        <span>
          <BookOutlined /> My enrollments
          {enrollments.length > 0 && (
            <Tag color="green" style={{ marginLeft: 6, fontSize: 11 }}>{enrollments.length}</Tag>
          )}
        </span>
      ),
      children: (
        <EnrollmentList
          enrollments={enrollments}
          onLeave={(e) => { setLeaveModalTarget(e); leaveForm.resetFields(); }}
        />
      ),
    },
    {
      key: 'calendar',
      label: <span><CalendarOutlined /> Calendar</span>,
      children: <CourseCalendar enrollments={enrollments} />,
    },
    {
      key: 'leaves',
      label: <span><ClockCircleOutlined /> Leave history</span>,
      children: <LeaveTab enrollments={enrollments} />,
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <Title level={4} style={{ margin: 0 }}>My courses</Title>
        <Text type="secondary">Enrollments, schedule, and leave requests</Text>
      </div>

      <Tabs items={tabItems} size="large" />

      <Modal
        title={`Leave request — ${leaveModalTarget?.courseTitle ?? ''}`}
        open={!!leaveModalTarget}
        onCancel={() => { setLeaveModalTarget(null); leaveForm.resetFields(); }}
        footer={null}
        destroyOnClose
      >
        {leaveModalTarget && (
          <Form
            form={leaveForm}
            layout="vertical"
            onFinish={(values) => createLeaveFromCard.mutate(values)}
          >
            <Text type="secondary" style={{ display: 'block', marginBottom: 16 }}>
              {leaveModalTarget.cohortName}
            </Text>
            <Form.Item label="Leave date" name="leaveDate" rules={[{ required: true, message: 'Pick a date' }]}>
              <DatePicker style={{ width: '100%' }} disabledDate={(d) => d.isBefore(dayjs(), 'day')} />
            </Form.Item>
            <Form.Item
              label="Reason"
              name="reason"
              rules={[{ required: true, message: 'Enter a reason' }, { min: 5, message: 'Use at least 5 characters' }]}
            >
              <Input.TextArea rows={3} placeholder="Briefly explain why you need leave" showCount maxLength={200} />
            </Form.Item>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <Button onClick={() => { setLeaveModalTarget(null); leaveForm.resetFields(); }}>Cancel</Button>
              <Button type="primary" htmlType="submit" loading={createLeaveFromCard.isPending} icon={<SendOutlined />}>
                Submit
              </Button>
            </div>
            {createLeaveFromCard.isError && (
              <Alert message="Submit failed. Try again shortly." type="error" showIcon style={{ marginTop: 8 }} />
            )}
          </Form>
        )}
      </Modal>
    </div>
  );
}

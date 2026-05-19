import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import dayjs, { type Dayjs } from 'dayjs';
import isBetween from 'dayjs/plugin/isBetween';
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

dayjs.extend(isBetween);

const { Title, Text } = Typography;
const { TextArea } = Input;

// ── 状态标签 ────────────────────────────────────────────────
function EnrollmentStatusTag({ status }: { status: Enrollment['status'] }) {
  const map = {
    ACTIVE: { color: 'success', text: '进行中' },
    CANCELLED: { color: 'default', text: '已取消' },
    REFUNDED: { color: 'error', text: '已退款' },
  } as const;
  const { color, text } = map[status] ?? { color: 'default', text: status };
  return <Tag color={color}>{text}</Tag>;
}

function LeaveStatusTag({ status }: { status: LeaveRequest['status'] }) {
  const map = {
    PENDING: { color: 'processing', text: '待审核' },
    APPROVED: { color: 'success', text: '已批准' },
    REJECTED: { color: 'error', text: '已拒绝' },
  } as const;
  const { color, text } = map[status] ?? { color: 'default', text: status };
  return <Tag color={color}>{text}</Tag>;
}

// ── 课程列表 Tab ─────────────────────────────────────────────
function EnrollmentList({
  enrollments,
  onLeave,
}: {
  enrollments: Enrollment[];
  onLeave: (enrollment: Enrollment) => void;
}) {
  if (enrollments.length === 0) {
    return (
      <Empty description="暂无已报课程" image={Empty.PRESENTED_IMAGE_SIMPLE}>
        <Link to="/">
          <Button type="primary">浏览课程</Button>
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
                    申请请假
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
                    <Text style={{ fontSize: 13 }}>课时进度</Text>
                    <Space size={16}>
                      <Statistic
                        value={e.attendedLessons}
                        suffix={`/ ${e.totalLessons}`}
                        valueStyle={{ fontSize: 13, color: '#1677ff' }}
                        title={<Text style={{ fontSize: 11 }}>已上</Text>}
                      />
                      <Tooltip title="剩余课时">
                        <Tag color="blue">{e.remainingLessons} 课时剩余</Tag>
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
                  报名时间：{new Date(e.createdAt).toLocaleDateString('zh-CN')}
                </Text>
              )}
            </Card>
          </Col>
        );
      })}
    </Row>
  );
}

// ── 课程日历 Tab ─────────────────────────────────────────────
function CourseCalendar({ enrollments }: { enrollments: Enrollment[] }) {
  // Build a map of date → courses active that day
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
            <Text type="secondary" style={{ fontSize: 10 }}>+{labels.length - 2} 更多</Text>
          </li>
        )}
      </ul>
    );
  };

  if (enrollments.filter((e) => e.cohortStartsAt).length === 0) {
    return (
      <Alert
        message="暂无课程日历数据"
        description="只有面授班级（有具体开始/结束日期的课程）才会显示在日历上。自学课程不显示。"
        type="info"
        showIcon
        style={{ marginBottom: 16 }}
      />
    );
  }

  return (
    <Card style={{ borderRadius: 12 }}>
      <div style={{ marginBottom: 12 }}>
        <Text type="secondary" style={{ fontSize: 13 }}>绿色标记为课程进行期间。点击日期可查看详情。</Text>
      </div>
      <Calendar cellRender={cellRender} />
    </Card>
  );
}

// ── 请假记录 Tab ─────────────────────────────────────────────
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
      title: '课程',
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
      title: '请假日期',
      dataIndex: 'leaveDate',
      key: 'leaveDate',
      render: (d: string) => dayjs(d).format('YYYY年MM月DD日'),
      width: 140,
    },
    {
      title: '请假原因',
      dataIndex: 'reason',
      key: 'reason',
      ellipsis: true,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (s: LeaveRequest['status']) => <LeaveStatusTag status={s} />,
    },
    {
      title: '教务备注',
      dataIndex: 'adminNote',
      key: 'adminNote',
      render: (note: string | null) => note ? <Text type="secondary">{note}</Text> : <Text type="secondary">—</Text>,
    },
    {
      title: '申请时间',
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
          <Title level={5} style={{ margin: 0 }}>请假申请记录</Title>
          <Text type="secondary" style={{ fontSize: 13 }}>仅面授班级可申请请假，请提前至少1天提交</Text>
        </div>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => setModalOpen(true)}
          disabled={activeEnrollments.length === 0}
        >
          申请请假
        </Button>
      </div>

      {activeEnrollments.length === 0 && (
        <Alert
          message="暂无可请假的课程"
          description="只有状态为「进行中」的面授班级才能申请请假。"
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
        locale={{ emptyText: <Empty description="暂无请假记录" image={Empty.PRESENTED_IMAGE_SIMPLE} /> }}
        pagination={{ pageSize: 10, hideOnSinglePage: true }}
        scroll={{ x: 700 }}
      />

      <Modal
        title="申请请假"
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
          <Form.Item label="选择课程" name="enrollmentId" rules={[{ required: true, message: '请选择课程' }]}>
            <Select
              options={activeEnrollments.map((e) => ({
                value: e.id,
                label: `${e.courseTitle}${e.cohortName ? ` · ${e.cohortName}` : ''}`,
              }))}
              onChange={(v) => setSelectedEnrollmentId(v)}
            />
          </Form.Item>
          <Form.Item label="请假日期" name="leaveDate" rules={[{ required: true, message: '请选择日期' }]}>
            <DatePicker style={{ width: '100%' }} disabledDate={(d) => d.isBefore(dayjs(), 'day')} />
          </Form.Item>
          <Form.Item
            label="请假原因"
            name="reason"
            rules={[{ required: true, message: '请填写请假原因' }, { min: 5, message: '至少5个字' }]}
          >
            <TextArea rows={3} placeholder="请说明请假原因（如：家庭事务、外出旅行等）" showCount maxLength={200} />
          </Form.Item>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <Button onClick={() => { setModalOpen(false); form.resetFields(); }}>取消</Button>
            <Button
              type="primary"
              htmlType="submit"
              loading={createLeave.isPending}
              icon={<SendOutlined />}
            >
              提交申请
            </Button>
          </div>
          {createLeave.isError && (
            <Alert message="提交失败，请稍后重试" type="error" showIcon style={{ marginTop: 8 }} />
          )}
        </Form>
      </Modal>
    </div>
  );
}

// ── 主页面 ───────────────────────────────────────────────────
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
        <Spin size="large" tip="正在加载我的课程…" />
      </div>
    );
  }

  if (error) {
    return <Alert message="加载失败，请刷新重试" type="error" showIcon />;
  }

  const enrollments = data ?? [];

  const tabItems = [
    {
      key: 'courses',
      label: (
        <span>
          <BookOutlined /> 我的课程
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
      label: <span><CalendarOutlined /> 课程日历</span>,
      children: <CourseCalendar enrollments={enrollments} />,
    },
    {
      key: 'leaves',
      label: <span><ClockCircleOutlined /> 请假记录</span>,
      children: <LeaveTab enrollments={enrollments} />,
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <Title level={4} style={{ margin: 0 }}>我的课程</Title>
        <Text type="secondary">查看已报名课程、课程日历、请假申请</Text>
      </div>

      <Tabs items={tabItems} size="large" />

      {/* Quick-leave modal triggered from course card */}
      <Modal
        title={`申请请假 — ${leaveModalTarget?.courseTitle ?? ''}`}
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
            <Form.Item label="请假日期" name="leaveDate" rules={[{ required: true, message: '请选择日期' }]}>
              <DatePicker style={{ width: '100%' }} disabledDate={(d) => d.isBefore(dayjs(), 'day')} />
            </Form.Item>
            <Form.Item
              label="请假原因"
              name="reason"
              rules={[{ required: true, message: '请填写请假原因' }, { min: 5, message: '至少5个字' }]}
            >
              <Input.TextArea rows={3} placeholder="请说明请假原因" showCount maxLength={200} />
            </Form.Item>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <Button onClick={() => { setLeaveModalTarget(null); leaveForm.resetFields(); }}>取消</Button>
              <Button type="primary" htmlType="submit" loading={createLeaveFromCard.isPending} icon={<SendOutlined />}>
                提交申请
              </Button>
            </div>
            {createLeaveFromCard.isError && (
              <Alert message="提交失败，请稍后重试" type="error" showIcon style={{ marginTop: 8 }} />
            )}
          </Form>
        )}
      </Modal>
    </div>
  );
}

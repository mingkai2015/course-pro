import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Drawer,
  Table,
  Select,
  Input,
  Button,
  Typography,
  message,
  Progress,
  Spin,
} from 'antd';
import { SaveOutlined } from '@ant-design/icons';
import { useState } from 'react';
import { api } from '../../services/api';

const { Text } = Typography;

interface LessonDto {
  lessonId: number;
  cohortId: number;
  cohortName: string;
  courseTitle: string;
  lessonNumber: number;
  totalLessons?: number;
}

interface RosterStudent {
  enrollmentId: number;
  userId: number;
  email: string;
  attendanceStatus: string | null;
  attendanceNote: string | null;
  totalLessons: number;
  attendedLessons: number;
}

interface Props {
  lesson: LessonDto;
  open: boolean;
  onClose: () => void;
}

const statusOptions = [
  { value: 'PRESENT', label: '出勤', color: 'green' },
  { value: 'ABSENT', label: '缺勤', color: 'red' },
  { value: 'LATE', label: '迟到', color: 'orange' },
  { value: 'LEAVE_APPROVED', label: '请假', color: 'blue' },
];

export function RosterDrawer({ lesson, open, onClose }: Props) {
  const queryClient = useQueryClient();
  const [edits, setEdits] = useState<Record<number, { status: string; note: string }>>({});
  const [messageApi, contextHolder] = message.useMessage();

  const { data: roster, isLoading } = useQuery({
    queryKey: ['instructor', 'roster', lesson.cohortId, lesson.lessonId],
    queryFn: () =>
      api
        .get<RosterStudent[]>(`/instructor/cohorts/${lesson.cohortId}/roster`, {
          params: { lessonId: lesson.lessonId },
        })
        .then((r) => r.data),
    enabled: open,
  });

  const markMutation = useMutation({
    mutationFn: (req: { enrollmentId: number; status: string; note: string }) =>
      api.post(`/instructor/lessons/${lesson.lessonId}/attendance`, req),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['instructor', 'roster', lesson.cohortId, lesson.lessonId],
      });
      queryClient.invalidateQueries({ queryKey: ['instructor', 'today-lessons'] });
    },
  });

  const handleSaveOne = async (enrollmentId: number) => {
    const edit = edits[enrollmentId];
    if (!edit?.status) {
      messageApi.warning('请先选择出勤状态');
      return;
    }
    try {
      await markMutation.mutateAsync({
        enrollmentId,
        status: edit.status,
        note: edit.note ?? '',
      });
      setEdits((prev) => {
        const next = { ...prev };
        delete next[enrollmentId];
        return next;
      });
      messageApi.success('已保存');
    } catch {
      messageApi.error('保存失败，请重试');
    }
  };

  const handleSaveAll = async () => {
    if (!roster) return;
    const rows = roster.map((s) => ({
      enrollmentId: s.enrollmentId,
      status: edits[s.enrollmentId]?.status ?? s.attendanceStatus ?? '',
      note: edits[s.enrollmentId]?.note ?? s.attendanceNote ?? '',
    }));
    const toSave = rows.filter((r) => r.status);
    if (!toSave.length) {
      messageApi.warning('没有需要保存的记录');
      return;
    }
    try {
      await api.post(`/instructor/lessons/${lesson.lessonId}/attendance/batch`, toSave);
      queryClient.invalidateQueries({
        queryKey: ['instructor', 'roster', lesson.cohortId, lesson.lessonId],
      });
      queryClient.invalidateQueries({ queryKey: ['instructor', 'today-lessons'] });
      setEdits({});
      messageApi.success(`已保存 ${toSave.length} 条记录`);
    } catch {
      messageApi.error('批量保存失败');
    }
  };

  const columns = [
    {
      title: '学员',
      dataIndex: 'email',
      render: (email: string, record: RosterStudent) => (
        <div>
          <Text>{email}</Text>
          <br />
          <Text type="secondary" style={{ fontSize: 12 }}>
            出勤 {record.attendedLessons}/{record.totalLessons} 课
          </Text>
          <Progress
            percent={
              record.totalLessons > 0
                ? Math.round((record.attendedLessons / record.totalLessons) * 100)
                : 0
            }
            size="small"
            style={{ marginTop: 2 }}
            showInfo={false}
            strokeColor="#1677ff"
          />
        </div>
      ),
    },
    {
      title: '状态',
      dataIndex: 'attendanceStatus',
      width: 140,
      render: (_: unknown, record: RosterStudent) => {
        const current = edits[record.enrollmentId]?.status ?? record.attendanceStatus ?? '';
        return (
          <Select
            style={{ width: '100%' }}
            value={current || undefined}
            placeholder="选择状态"
            options={statusOptions.map((o) => ({ value: o.value, label: o.label }))}
            onChange={(val) =>
              setEdits((prev) => ({
                ...prev,
                [record.enrollmentId]: {
                  status: val,
                  note: prev[record.enrollmentId]?.note ?? record.attendanceNote ?? '',
                },
              }))
            }
          />
        );
      },
    },
    {
      title: '备注',
      dataIndex: 'attendanceNote',
      width: 160,
      render: (_: unknown, record: RosterStudent) => {
        const current = edits[record.enrollmentId]?.note ?? record.attendanceNote ?? '';
        return (
          <Input
            value={current}
            placeholder="选填备注"
            onChange={(e) =>
              setEdits((prev) => ({
                ...prev,
                [record.enrollmentId]: {
                  status: prev[record.enrollmentId]?.status ?? record.attendanceStatus ?? '',
                  note: e.target.value,
                },
              }))
            }
          />
        );
      },
    },
    {
      title: '',
      width: 64,
      render: (_: unknown, record: RosterStudent) => {
        const isDirty = !!edits[record.enrollmentId];
        return (
          <Button
            type={isDirty ? 'primary' : 'text'}
            size="small"
            icon={<SaveOutlined />}
            onClick={() => handleSaveOne(record.enrollmentId)}
            loading={markMutation.isPending}
          />
        );
      },
    },
  ];

  const markedCount = roster?.filter((s) => {
    const edit = edits[s.enrollmentId];
    return edit ? !!edit.status : !!s.attendanceStatus;
  }).length ?? 0;

  return (
    <Drawer
      title={
        <div>
          <div>
            <Text strong>{lesson.courseTitle}</Text>
          </div>
          <div>
            <Text type="secondary" style={{ fontSize: 13 }}>
              {lesson.cohortName} · 第{lesson.lessonNumber}课花名册
            </Text>
          </div>
        </div>
      }
      width={720}
      open={open}
      onClose={onClose}
      extra={
        <Button
          type="primary"
          icon={<SaveOutlined />}
          onClick={handleSaveAll}
          loading={markMutation.isPending}
        >
          全部保存
        </Button>
      }
    >
      {contextHolder}

      {isLoading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}>
          <Spin />
        </div>
      ) : !roster?.length ? (
        <div style={{ textAlign: 'center', padding: 40, color: '#8c8c8c' }}>
          该班期暂无报名学员
        </div>
      ) : (
        <>
          <div style={{ marginBottom: 12 }}>
            <Text type="secondary">
              共 {roster.length} 位学员，已打卡 {markedCount} 位
            </Text>
          </div>
          <Table
            dataSource={roster}
            columns={columns}
            rowKey="enrollmentId"
            pagination={false}
            size="small"
          />
        </>
      )}
    </Drawer>
  );
}

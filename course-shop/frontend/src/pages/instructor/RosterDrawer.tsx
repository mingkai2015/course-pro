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
  { value: 'PRESENT', label: 'Present', color: 'green' },
  { value: 'ABSENT', label: 'Absent', color: 'red' },
  { value: 'LATE', label: 'Late', color: 'orange' },
  { value: 'LEAVE_APPROVED', label: 'Excused absence', color: 'blue' },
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
      messageApi.warning('Choose an attendance status first');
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
      messageApi.success('Saved');
    } catch {
      messageApi.error('Save failed—try again');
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
      messageApi.warning('Nothing new to save');
      return;
    }
    try {
      await api.post(`/instructor/lessons/${lesson.lessonId}/attendance/batch`, toSave);
      queryClient.invalidateQueries({
        queryKey: ['instructor', 'roster', lesson.cohortId, lesson.lessonId],
      });
      queryClient.invalidateQueries({ queryKey: ['instructor', 'today-lessons'] });
      setEdits({});
      messageApi.success(`Saved ${toSave.length} rows`);
    } catch {
      messageApi.error('Batch save failed');
    }
  };

  const columns = [
    {
      title: 'Student',
      dataIndex: 'email',
      render: (email: string, record: RosterStudent) => (
        <div>
          <Text>{email}</Text>
          <br />
          <Text type="secondary" style={{ fontSize: 12 }}>
            Attended {record.attendedLessons}/{record.totalLessons} lessons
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
      title: 'Status',
      dataIndex: 'attendanceStatus',
      width: 140,
      render: (_: unknown, record: RosterStudent) => {
        const current = edits[record.enrollmentId]?.status ?? record.attendanceStatus ?? '';
        return (
          <Select
            style={{ width: '100%' }}
            value={current || undefined}
            placeholder="Status"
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
      title: 'Note',
      dataIndex: 'attendanceNote',
      width: 160,
      render: (_: unknown, record: RosterStudent) => {
        const current = edits[record.enrollmentId]?.note ?? record.attendanceNote ?? '';
        return (
          <Input
            value={current}
            placeholder="Optional note"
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
              {lesson.cohortName} · Lesson {lesson.lessonNumber} roster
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
          Save all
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
          No enrolled students in this cohort
        </div>
      ) : (
        <>
          <div style={{ marginBottom: 12 }}>
            <Text type="secondary">
              {roster.length} students · {markedCount} marked present/absent for this lesson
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

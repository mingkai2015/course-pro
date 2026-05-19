import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Typography,
  Card,
  Row,
  Col,
  Tag,
  Button,
  Empty,
  Spin,
  Space,
} from 'antd';
import {
  ClockCircleOutlined,
  EnvironmentOutlined,
  TeamOutlined,
  CheckCircleOutlined,
} from '@ant-design/icons';
import { api } from '../../services/api';
import { RosterDrawer } from './RosterDrawer';

const { Title, Text } = Typography;

interface LessonDto {
  lessonId: number;
  cohortId: number;
  cohortName: string;
  courseTitle: string;
  lessonNumber: number;
  scheduledDate: string;
  startTime: string;
  endTime: string;
  topic: string | null;
  status: string;
  enrollmentCount: number;
  campusName: string | null;
  room: string | null;
}

const statusColors: Record<string, string> = {
  SCHEDULED: 'blue',
  COMPLETED: 'green',
  CANCELLED: 'red',
};

const statusLabels: Record<string, string> = {
  SCHEDULED: 'Scheduled',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
};

export function TodayLessonsPage() {
  const [rosterLesson, setRosterLesson] = useState<LessonDto | null>(null);

  const { data: lessons, isLoading } = useQuery({
    queryKey: ['instructor', 'today-lessons'],
    queryFn: () => api.get<LessonDto[]>('/instructor/lessons/today').then((r) => r.data),
  });

  if (isLoading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <Title level={4} style={{ margin: 0 }}>
          Today&apos;s lessons
        </Title>
        <Text type="secondary">
          {new Date().toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            weekday: 'long',
          })}
        </Text>
      </div>

      {!lessons?.length ? (
        <Card>
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description="No lessons scheduled for today"
          />
        </Card>
      ) : (
        <Row gutter={[16, 16]}>
          {lessons.map((lesson) => (
            <Col xs={24} md={12} xl={8} key={lesson.lessonId}>
              <Card
                style={{ height: '100%' }}
                styles={{ body: { display: 'flex', flexDirection: 'column', gap: 12 } }}
                title={
                  <Space>
                    <Tag color={statusColors[lesson.status] ?? 'default'}>
                      {statusLabels[lesson.status] ?? lesson.status}
                    </Tag>
                    <Text strong>Lesson {lesson.lessonNumber}</Text>
                  </Space>
                }
                extra={
                  <Button
                    type="primary"
                    size="small"
                    icon={<CheckCircleOutlined />}
                    onClick={() => setRosterLesson(lesson)}
                  >
                    Attendance
                  </Button>
                }
              >
                <div>
                  <Text strong style={{ fontSize: 15 }}>{lesson.courseTitle}</Text>
                  <br />
                  <Text type="secondary">{lesson.cohortName}</Text>
                </div>

                {lesson.topic && (
                  <Text>📖 {lesson.topic}</Text>
                )}

                <Space direction="vertical" size={4}>
                  <Space size={4}>
                    <ClockCircleOutlined style={{ color: '#1677ff' }} />
                    <Text>
                      {lesson.startTime.slice(0, 5)} – {lesson.endTime.slice(0, 5)}
                    </Text>
                  </Space>

                  {(lesson.campusName || lesson.room) && (
                    <Space size={4}>
                      <EnvironmentOutlined style={{ color: '#1677ff' }} />
                      <Text>
                        {[lesson.campusName, lesson.room].filter(Boolean).join(' · ')}
                      </Text>
                    </Space>
                  )}

                  <Space size={4}>
                    <TeamOutlined style={{ color: '#1677ff' }} />
                    <Text>{lesson.enrollmentCount} students</Text>
                  </Space>
                </Space>
              </Card>
            </Col>
          ))}
        </Row>
      )}

      {rosterLesson && (
        <RosterDrawer
          lesson={rosterLesson}
          open={!!rosterLesson}
          onClose={() => setRosterLesson(null)}
        />
      )}
    </div>
  );
}

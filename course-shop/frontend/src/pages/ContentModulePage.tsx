import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Card, Row, Col, Typography, Spin, Alert, Space, List } from 'antd';
import { TeamOutlined, HomeOutlined, FileTextOutlined, RightOutlined } from '@ant-design/icons';
import {
  fetchCampuses,
  fetchContentModules,
  fetchInstructors,
  fetchKnowledgePages,
} from '../services/contentApi';

const { Title, Text } = Typography;

function moduleTitle(code: string, labelFromApi: string | undefined): string {
  if (labelFromApi) return labelFromApi;
  return (
    {
      CAMPUS: 'Campuses',
      FACULTY: 'Faculty',
      INSTITUTION_BRAND: 'About the school',
      HOME_SCHOOL_COMMS: 'Student services',
      ONTARIO_EDU: 'Pathways & resources',
    }[code] ?? code
  );
}

export function ContentModulePage() {
  const { moduleCode: raw } = useParams<{ moduleCode: string }>();
  const code = (raw ?? '').toUpperCase();

  const { data: modules } = useQuery({
    queryKey: ['knowledge', 'modules'],
    queryFn: fetchContentModules,
  });

  const meta = modules?.find((m) => m.code === code);
  const title = moduleTitle(code, meta?.label);

  const campusesQ = useQuery({
    queryKey: ['knowledge', 'campuses'],
    queryFn: fetchCampuses,
    enabled: code === 'CAMPUS',
  });

  const instructorsQ = useQuery({
    queryKey: ['knowledge', 'instructors'],
    queryFn: fetchInstructors,
    enabled: code === 'FACULTY',
  });

  const facultyPagesQ = useQuery({
    queryKey: ['knowledge', 'pages', 'FACULTY'],
    queryFn: () => fetchKnowledgePages('FACULTY'),
    enabled: code === 'FACULTY',
  });

  const pagesQ = useQuery({
    queryKey: ['knowledge', 'pages', code],
    queryFn: () => fetchKnowledgePages(code),
    enabled: code !== 'CAMPUS' && code !== 'FACULTY' && code.length > 0,
  });

  if (!code) {
    return <Text type="secondary">Missing module.</Text>;
  }

  if (code === 'CAMPUS') {
    if (campusesQ.isLoading) {
      return (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 80 }}>
          <Spin size="large" tip="Loading…" />
        </div>
      );
    }
    if (campusesQ.error) {
      return <Alert message="Could not load campuses." type="error" showIcon />;
    }
    const list = campusesQ.data ?? [];
    return (
      <div>
        <Space align="center" style={{ marginBottom: 20 }}>
          <HomeOutlined style={{ fontSize: 18, color: '#1677ff' }} />
          <Title level={4} style={{ margin: 0 }}>{title}</Title>
        </Space>
        {list.length === 0 ? (
          <Text type="secondary">No campus listings yet.</Text>
        ) : (
          <Row gutter={[16, 16]}>
            {list.map((c) => (
              <Col key={c.id} xs={24} sm={12}>
                <Link to={`/content/campus/${encodeURIComponent(c.slug)}`} style={{ textDecoration: 'none' }}>
                  <Card
                    hoverable
                    style={{ borderRadius: 12 }}
                    styles={{ body: { padding: '14px 18px' } }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Text strong>{c.displayName}</Text>
                      <RightOutlined style={{ color: '#94a3b8' }} />
                    </div>
                  </Card>
                </Link>
              </Col>
            ))}
          </Row>
        )}
      </div>
    );
  }

  if (code === 'FACULTY') {
    if (instructorsQ.isLoading || facultyPagesQ.isLoading) {
      return (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 80 }}>
          <Spin size="large" tip="Loading…" />
        </div>
      );
    }
    if (instructorsQ.error || facultyPagesQ.error) {
      return <Alert message="Could not load faculty content." type="error" showIcon />;
    }
    const instructors = instructorsQ.data ?? [];
    const pages = facultyPagesQ.data ?? [];
    return (
      <div>
        <Space align="center" style={{ marginBottom: 20 }}>
          <TeamOutlined style={{ fontSize: 18, color: '#1677ff' }} />
          <Title level={4} style={{ margin: 0 }}>{title}</Title>
        </Space>

        {instructors.length > 0 && (
          <div style={{ marginBottom: 24 }}>
            <Text type="secondary" style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: 1 }}>Faculty</Text>
            <Row gutter={[16, 12]} style={{ marginTop: 12 }}>
              {instructors.map((i) => (
                <Col key={i.id} xs={24} sm={12}>
                  <Link to={`/content/instructor/${i.id}`} style={{ textDecoration: 'none' }}>
                    <Card
                      hoverable
                      style={{ borderRadius: 10 }}
                      styles={{ body: { padding: '14px 18px' } }}
                    >
                      <Text strong style={{ display: 'block' }}>{i.name}</Text>
                      {i.bioPreview && (
                        <Text
                          type="secondary"
                          style={{
                            fontSize: 13,
                            display: '-webkit-box',
                            WebkitBoxOrient: 'vertical',
                            WebkitLineClamp: 2,
                            overflow: 'hidden',
                            marginTop: 4,
                          }}
                        >
                          {i.bioPreview}
                        </Text>
                      )}
                    </Card>
                  </Link>
                </Col>
              ))}
            </Row>
          </div>
        )}

        {pages.length > 0 && (
          <div>
            <Text type="secondary" style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: 1 }}>Articles</Text>
            <List
              style={{ marginTop: 12 }}
              dataSource={pages}
              renderItem={(p) => (
                <List.Item key={p.id} style={{ padding: '10px 0' }}>
                  <Link to={`/content/page/${encodeURIComponent(p.slug)}`} style={{ color: '#0f172a', textDecoration: 'none' }}>
                    <Space>
                      <FileTextOutlined style={{ color: '#1677ff' }} />
                      <Text style={{ fontSize: 14 }}>{p.title}</Text>
                    </Space>
                  </Link>
                </List.Item>
              )}
            />
          </div>
        )}
      </div>
    );
  }

  if (pagesQ.isLoading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: 80 }}>
        <Spin size="large" tip="Loading…" />
      </div>
    );
  }
  if (pagesQ.error) {
    return <Alert message={`This module is missing or empty (code: ${code}).`} type="warning" showIcon />;
  }

  const pageList = pagesQ.data ?? [];
  return (
    <div>
      <Title level={4} style={{ marginBottom: 20 }}>{title}</Title>
      {pageList.length === 0 ? (
        <Text type="secondary">No published articles under this hub yet.</Text>
      ) : (
        <List
          dataSource={pageList}
          renderItem={(p) => (
            <List.Item key={p.id} style={{ padding: '10px 0' }}>
              <Link to={`/content/page/${encodeURIComponent(p.slug)}`} style={{ color: '#0f172a', textDecoration: 'none' }}>
                <Space>
                  <FileTextOutlined style={{ color: '#1677ff' }} />
                  <Text style={{ fontSize: 14 }}>{p.title}</Text>
                </Space>
              </Link>
            </List.Item>
          )}
        />
      )}
    </div>
  );
}

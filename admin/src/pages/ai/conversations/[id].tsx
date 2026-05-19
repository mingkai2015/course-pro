import { useEffect, useState } from 'react';
import { useParams, history } from '@umijs/max';
import {
  Breadcrumb,
  Card,
  Col,
  Collapse,
  Row,
  Spin,
  Tag,
  Typography,
  message,
  Button,
} from 'antd';
import { ArrowLeftOutlined, CaretRightOutlined } from '@ant-design/icons';
import { getConversation, getConversationTraces } from '@/services/api';

const { Text } = Typography;

const stepStatusColor: Record<string, string> = {
  success: 'green',
  error: 'red',
  running: 'blue',
  pending: 'orange',
};

export default function ConversationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const conversationId = Number(id);

  const [loading, setLoading] = useState(true);
  const [messages, setMessages] = useState<API.ConversationMessage[]>([]);
  const [traces, setTraces] = useState<API.AgentTrace[]>([]);
  const [showTraces, setShowTraces] = useState(true);

  useEffect(() => {
    if (!conversationId) return;
    setLoading(true);
    Promise.all([
      getConversation(conversationId),
      getConversationTraces(conversationId),
    ])
      .then(([convResult, tracesResult]) => {
        setMessages(convResult?.messages ?? []);
        setTraces(Array.isArray(tracesResult) ? tracesResult : []);
      })
      .catch(() => message.error('Failed to load conversation'))
      .finally(() => setLoading(false));
  }, [conversationId]);

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 80 }}>
        <Spin size="large" />
      </div>
    );
  }

  const traceItems = traces.map((trace, idx) => ({
    key: String(trace.id ?? idx),
    label: `Trace #${idx + 1}`,
    children: (
      <div>
        {(trace.steps ?? []).map((step) => (
          <div
            key={step.id}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              padding: '6px 0',
              borderBottom: '1px solid #f0f0f0',
            }}
          >
            <Text type="secondary" style={{ width: 24, textAlign: 'right' }}>
              {step.stepOrder}
            </Text>
            <Tag color="blue">{step.nodeType}</Tag>
            <Text style={{ flex: 1 }}>{step.nodeName}</Text>
            {step.durationMs != null && (
              <Text type="secondary">{step.durationMs} ms</Text>
            )}
            <Tag color={stepStatusColor[step.status ?? ''] ?? 'default'}>
              {step.status ?? '-'}
            </Tag>
          </div>
        ))}
        {(!trace.steps || trace.steps.length === 0) && (
          <Text type="secondary">No step data</Text>
        )}
      </div>
    ),
  }));

  return (
    <div style={{ padding: 24 }}>
      <Breadcrumb
        style={{ marginBottom: 16 }}
        items={[
          {
            title: (
              <a onClick={() => history.push('/ai/conversations')}>Conversations</a>
            ),
          },
          { title: `Conversation #${conversationId}` },
        ]}
      />

      <Button
        icon={<ArrowLeftOutlined />}
        onClick={() => history.push('/ai/conversations')}
        style={{ marginBottom: 16 }}
      >
        Back to list
      </Button>

      <Row gutter={16}>
        {/* Left: messages */}
        <Col span={showTraces ? 14 : 24}>
          <Card
            title="Messages"
            style={{ height: 'calc(100vh - 200px)', overflow: 'auto' }}
          >
            {messages.length === 0 && (
              <Typography.Text type="secondary">No messages yet</Typography.Text>
            )}
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  style={{
                    display: 'flex',
                    justifyContent: isUser ? 'flex-end' : 'flex-start',
                    marginBottom: 16,
                  }}
                >
                  <div
                    style={{
                      maxWidth: '80%',
                      padding: '10px 14px',
                      borderRadius: 12,
                      background: isUser ? '#1677ff' : '#f0f0f0',
                      color: isUser ? '#fff' : 'rgba(0,0,0,0.85)',
                      borderBottomRightRadius: isUser ? 2 : 12,
                      borderBottomLeftRadius: isUser ? 12 : 2,
                    }}
                  >
                    <div style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                      {msg.content}
                    </div>
                    <div
                      style={{
                        fontSize: 11,
                        marginTop: 4,
                        opacity: 0.7,
                        textAlign: isUser ? 'right' : 'left',
                      }}
                    >
                      {msg.createdAt
                        ? new Date(msg.createdAt).toLocaleTimeString()
                        : ''}
                    </div>
                  </div>
                </div>
              );
            })}
          </Card>
        </Col>

        {/* Right: agent traces */}
        {showTraces && (
          <Col span={10}>
            <Card
              title="Agent Traces"
              style={{ height: 'calc(100vh - 200px)', overflow: 'auto' }}
              extra={
                <a onClick={() => setShowTraces(false)}>Collapse</a>
              }
            >
              {traces.length === 0 ? (
                <Typography.Text type="secondary">No trace data yet</Typography.Text>
              ) : (
                <Collapse
                  expandIcon={({ isActive }) => (
                    <CaretRightOutlined rotate={isActive ? 90 : 0} />
                  )}
                  items={traceItems}
                />
              )}
            </Card>
          </Col>
        )}

        {!showTraces && (
          <Col span={24} style={{ textAlign: 'right', marginTop: -8 }}>
            <Button size="small" onClick={() => setShowTraces(true)}>
              Show traces
            </Button>
          </Col>
        )}
      </Row>
    </div>
  );
}

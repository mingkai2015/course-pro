import { useMutation, useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import {
  Card,
  Statistic,
  Button,
  InputNumber,
  Alert,
  List,
  Tag,
  Typography,
  Row,
  Col,
  Space,
  Spin,
} from 'antd';
import {
  WalletOutlined,
  TransactionOutlined,
  CheckCircleOutlined,
  SafetyCertificateOutlined,
} from '@ant-design/icons';
import { api } from '../services/api';
import { formatCad } from '../lib/format';
import { ledgerTypeLabel } from '../lib/labels';

type WalletSummary = {
  currency: string;
  balanceMinor: number;
  recentLedger: {
    type: string;
    amountMinor: number;
    referenceType: string | null;
    referenceId: number | null;
    createdAt: string;
  }[];
};

const { Title, Text } = Typography;

export function WalletPage() {
  const [amount, setAmount] = useState<number>(500);
  const [notice, setNotice] = useState<{ type: 'success' | 'info'; msg: string } | null>(null);

  const walletQuery = useQuery({
    queryKey: ['me', 'wallet'],
    queryFn: async () => {
      const res = await api.get<WalletSummary>('/me/wallet/summary');
      return res.data;
    },
  });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('recharge') === 'ok') {
      setNotice({ type: 'success', msg: 'Top-up complete. Funds are in your wallet and ready for enrollment.' });
    } else if (params.get('recharge') === 'cancel') {
      setNotice({ type: 'info', msg: 'Top-up cancelled. Your balance is unchanged.' });
    }
  }, []);

  const recharge = useMutation({
    mutationFn: async () => {
      if (!Number.isFinite(amount) || amount <= 0) throw new Error('invalid');
      const amountMinor = Math.round(amount * 100);
      const res = await api.post<{ checkoutUrl: string }>('/wallet/recharges', { amountMinor });
      return res.data;
    },
    onSuccess: (data) => { window.location.href = data.checkoutUrl; },
  });

  if (walletQuery.isLoading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: 80 }}>
        <Spin size="large" tip="Loading wallet…" />
      </div>
    );
  }

  if (walletQuery.error || !walletQuery.data) {
    return <Alert message="Could not load your wallet. Make sure you are signed in." type="error" showIcon />;
  }

  const w = walletQuery.data;

  return (
    <div style={{ maxWidth: 720, margin: '0 auto' }}>
      <Title level={4} style={{ marginBottom: 4 }}>My wallet</Title>
      <Text type="secondary">Prepaid tuition for Future Excellence Academy courses</Text>

      {notice && (
        <Alert
          message={notice.msg}
          type={notice.type}
          showIcon
          icon={<CheckCircleOutlined />}
          closable
          onClose={() => setNotice(null)}
          style={{ marginTop: 16, borderRadius: 8 }}
        />
      )}

      {/* Balance card */}
      <Card
        style={{
          marginTop: 20,
          background: 'linear-gradient(135deg, #e6f4ff, #ffffff)',
          border: '1px solid #91caff',
          borderRadius: 16,
        }}
        styles={{ body: { padding: 24 } }}
      >
        <Space align="center" style={{ marginBottom: 8 }}>
          <WalletOutlined style={{ color: '#1677ff', fontSize: 20 }} />
          <Text style={{ color: '#1677ff', fontWeight: 500 }}>Balance</Text>
        </Space>
        <Statistic
          value={w.balanceMinor / 100}
          precision={2}
          prefix="CAD"
          valueStyle={{ fontSize: 36, fontWeight: 700, color: '#0f172a' }}
        />
        <Text type="secondary" style={{ fontSize: 12 }}>Canadian dollars (CAD)</Text>
      </Card>

      <Row gutter={16} style={{ marginTop: 16 }}>
        {/* Recharge */}
        <Col xs={24} sm={14}>
          <Card style={{ borderRadius: 12 }} styles={{ body: { padding: 20 } }}>
            <Title level={5} style={{ marginBottom: 16 }}>Add funds</Title>
            <Space.Compact style={{ width: '100%', marginBottom: 8 }}>
              <InputNumber
                style={{ flex: 1 }}
                min={50}
                step={50}
                value={amount}
                onChange={(v) => setAmount(v ?? 50)}
                addonBefore="CAD $"
                size="large"
              />
              <Button
                type="primary"
                size="large"
                loading={recharge.isPending}
                onClick={() => recharge.mutate()}
              >
                {recharge.isPending ? 'Redirecting…' : 'Checkout'}
              </Button>
            </Space.Compact>
            <Space>
              {[100, 300, 500, 1000].map((v) => (
                <Tag
                  key={v}
                  color={amount === v ? 'blue' : 'default'}
                  style={{ cursor: 'pointer' }}
                  onClick={() => setAmount(v)}
                >
                  ${v}
                </Tag>
              ))}
            </Space>
            <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
              <SafetyCertificateOutlined style={{ color: '#94a3b8', fontSize: 12 }} />
              <Text type="secondary" style={{ fontSize: 12 }}>Secure checkout via Stripe (Visa / Mastercard)</Text>
            </div>
            {recharge.isError && (
              <Alert message="Could not reach the payment provider. Try again shortly." type="error" style={{ marginTop: 10 }} showIcon />
            )}
          </Card>
        </Col>

        {/* Notes */}
        <Col xs={24} sm={10}>
          <Card style={{ borderRadius: 12, background: '#fafafa' }} styles={{ body: { padding: 20 } }}>
            <Title level={5} style={{ marginBottom: 12 }}>How this works</Title>
            <ul style={{ paddingLeft: 16, color: '#64748b', fontSize: 13, lineHeight: 2 }}>
              <li>Your balance pays course tuition</li>
              <li>Top-ups post immediately after payment</li>
              <li>Refunds available through the registrar</li>
            </ul>
          </Card>
        </Col>
      </Row>

      {/* Ledger */}
      <Card
        style={{ marginTop: 16, borderRadius: 12 }}
        title={
          <Space>
            <TransactionOutlined />
            <span>Activity</span>
          </Space>
        }
        styles={{ body: { padding: '0 20px 20px' } }}
      >
        {w.recentLedger.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 32 }}>
            <Text type="secondary">No transactions yet</Text>
          </div>
        ) : (
          <List
            dataSource={w.recentLedger}
            renderItem={(e, i) => (
              <List.Item
                key={`${e.type}-${e.createdAt}-${i}`}
                extra={
                  <Text
                    style={{
                      fontWeight: 600,
                      fontSize: 15,
                      color: e.amountMinor >= 0 ? '#1677ff' : '#dc2626',
                    }}
                  >
                    {e.amountMinor >= 0 ? '+' : '-'}{formatCad(Math.abs(e.amountMinor))}
                  </Text>
                }
              >
                <List.Item.Meta
                  title={<Text style={{ fontSize: 14 }}>{ledgerTypeLabel(e.type)}</Text>}
                  description={
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      {new Date(e.createdAt).toLocaleDateString('en-US', {
                        year: 'numeric', month: 'long', day: 'numeric',
                      })}
                    </Text>
                  }
                />
              </List.Item>
            )}
          />
        )}
      </Card>
    </div>
  );
}

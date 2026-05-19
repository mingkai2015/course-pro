import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate } from 'react-router-dom';
import { useEffect, useMemo, useState } from 'react';
import {
  Card,
  Button,
  Typography,
  Alert,
  Space,
  Divider,
  Result,
  Spin,
} from 'antd';
import {
  CheckCircleOutlined,
  WalletOutlined,
  LeftOutlined,
  SafetyCertificateOutlined,
} from '@ant-design/icons';
import { api } from '../services/api';
import { formatCad } from '../lib/format';

const { Title, Text, Paragraph } = Typography;

type Line = { productId: number; cohortId?: number; quantity: number };
type Preview = { currency: string; totalMinor: number };
type OrderRes = { id: number; requestId: string; status: string; totalMinor: number; currency: string };

export function CheckoutPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const qc = useQueryClient();
  const state = location.state as { productId: number; cohortId?: number } | null;

  const lines: Line[] = useMemo(() => {
    if (!state?.productId) return [];
    const l: Line = { productId: state.productId, quantity: 1 };
    if (state.cohortId != null) l.cohortId = state.cohortId;
    return [l];
  }, [state]);

  const [preview, setPreview] = useState<Preview | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const previewMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post<Preview>('/purchase/orders/preview', { lines });
      return res.data;
    },
    onSuccess: (d) => { setPreview(d); setErr(null); },
    onError: () => setErr('Could not calculate tuition. Go back to the course page and try again.'),
  });

  useEffect(() => {
    if (lines.length > 0) previewMutation.mutate();
  }, [lines]);

  const orderMutation = useMutation({
    mutationFn: async () => {
      const requestId = crypto.randomUUID();
      const res = await api.post<OrderRes>('/purchase/orders', { requestId, lines });
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['me', 'wallet'] });
      qc.invalidateQueries({ queryKey: ['me', 'enrollments'] });
      navigate('/my-courses');
    },
    onError: (e: unknown) => {
      const ax = e as { response?: { data?: { code?: string; message?: string } } };
      const code = ax.response?.data?.code;
      const msg = ax.response?.data?.message;
      if (code === 'WALLET_INSUFFICIENT_BALANCE') {
        setErr(msg ?? 'Insufficient wallet balance. Add funds under Wallet, then finish enrollment.');
      } else {
        setErr(msg ?? 'Could not submit. Try again later or contact the registrar.');
      }
    },
  });

  if (!state?.productId) {
    return (
      <Result
        status="warning"
        title="Nothing to enroll in"
        subTitle="Start enrollment from the course detail page."
        extra={
          <Button type="primary" onClick={() => navigate('/')}>
            Back to courses
          </Button>
        }
      />
    );
  }

  const showTopUpLink = err?.toLowerCase().includes('insufficient');

  return (
    <div style={{ maxWidth: 560, margin: '0 auto' }}>
      <Button
        type="text"
        icon={<LeftOutlined />}
        onClick={() => navigate(-1)}
        style={{ marginBottom: 16, paddingLeft: 0, color: '#64748b' }}
      >
        Back
      </Button>

      <Title level={4} style={{ marginBottom: 4 }}>Confirm enrollment · wallet debit</Title>
      <Paragraph type="secondary" style={{ marginBottom: 24 }}>
        We will debit your<Text strong> wallet balance </Text>
        for the amount below (no card details on this step). Seats are confirmed by the registrar.
      </Paragraph>

      {/* Payment summary card */}
      <Card
        style={{ borderRadius: 12, marginBottom: 16 }}
        styles={{ body: { padding: 24 } }}
      >
        <Space align="center" style={{ marginBottom: 16 }}>
          <WalletOutlined style={{ color: '#1677ff', fontSize: 18 }} />
          <Text strong style={{ fontSize: 15 }}>Debit summary</Text>
        </Space>

        {previewMutation.isPending ? (
          <div style={{ textAlign: 'center', padding: '24px 0' }}>
            <Spin tip="Calculating…" />
          </div>
        ) : preview ? (
          <>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '12px 0',
              }}
            >
              <Text type="secondary">Tuition due</Text>
              <Text style={{ fontSize: 24, fontWeight: 700, color: '#1677ff' }}>
                {formatCad(preview.totalMinor)}
              </Text>
            </div>
            <Divider style={{ margin: '8px 0' }} />
            <Text type="secondary" style={{ fontSize: 12 }}>Currency: {preview.currency}</Text>
          </>
        ) : null}
      </Card>

      {err && (
        <Alert
          message={err}
          type="error"
          showIcon
          closable
          onClose={() => setErr(null)}
          style={{ marginBottom: 16, borderRadius: 8 }}
          action={
            showTopUpLink ? (
              <Button size="small" type="link" onClick={() => navigate('/wallet')}>
                Add funds
              </Button>
            ) : undefined
          }
        />
      )}

      <Space direction="vertical" style={{ width: '100%' }} size={12}>
        <Button
          type="primary"
          size="large"
          block
          icon={<CheckCircleOutlined />}
          disabled={!preview || orderMutation.isPending}
          loading={orderMutation.isPending}
          onClick={() => orderMutation.mutate()}
        >
          {orderMutation.isPending ? 'Submitting…' : 'Confirm debit and enroll'}
        </Button>

        {!preview && !previewMutation.isPending && (
          <Button
            block
            onClick={() => previewMutation.mutate()}
            disabled={previewMutation.isPending}
          >
            Recalculate amount
          </Button>
        )}
      </Space>

      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 16, justifyContent: 'center' }}>
        <SafetyCertificateOutlined style={{ color: '#94a3b8', fontSize: 13 }} />
        <Text type="secondary" style={{ fontSize: 12 }}>Charges run only after you confirm; seats are registrar-confirmed.</Text>
      </div>
    </div>
  );
}

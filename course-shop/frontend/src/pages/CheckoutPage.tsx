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
    onError: () => setErr('无法计算应缴学费，请返回培训班页面重试。'),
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
        setErr(msg ?? '学费账户余额不足，请先到「学费账户」充值后再完成报名。');
      } else {
        setErr(msg ?? '提交失败，请稍后重试或联系教务。');
      }
    },
  });

  if (!state?.productId) {
    return (
      <Result
        status="warning"
        title="暂无报名信息"
        subTitle="请从培训班详情页重新进入报名流程"
        extra={
          <Button type="primary" onClick={() => navigate('/')}>
            返回培训班列表
          </Button>
        }
      />
    );
  }

  return (
    <div style={{ maxWidth: 560, margin: '0 auto' }}>
      <Button
        type="text"
        icon={<LeftOutlined />}
        onClick={() => navigate(-1)}
        style={{ marginBottom: 16, paddingLeft: 0, color: '#64748b' }}
      >
        返回修改
      </Button>

      <Title level={4} style={{ marginBottom: 4 }}>确认报名 · 学费抵扣</Title>
      <Paragraph type="secondary" style={{ marginBottom: 24 }}>
        将从您的<Text strong>学费账户余额</Text>中抵扣下方金额完成报名（本步骤不收集银行卡信息）。面授名额以教务确认为准。
      </Paragraph>

      {/* Payment summary card */}
      <Card
        style={{ borderRadius: 12, marginBottom: 16 }}
        styles={{ body: { padding: 24 } }}
      >
        <Space align="center" style={{ marginBottom: 16 }}>
          <WalletOutlined style={{ color: '#1677ff', fontSize: 18 }} />
          <Text strong style={{ fontSize: 15 }}>学费抵扣明细</Text>
        </Space>

        {previewMutation.isPending ? (
          <div style={{ textAlign: 'center', padding: '24px 0' }}>
            <Spin tip="计算中…" />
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
              <Text type="secondary">应付学费</Text>
              <Text style={{ fontSize: 24, fontWeight: 700, color: '#1677ff' }}>
                {formatCad(preview.totalMinor)}
              </Text>
            </div>
            <Divider style={{ margin: '8px 0' }} />
            <Text type="secondary" style={{ fontSize: 12 }}>币种：{preview.currency}</Text>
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
            err?.includes('余额不足') ? (
              <Button size="small" type="link" onClick={() => navigate('/wallet')}>
                去充值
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
          {orderMutation.isPending ? '提交中…' : '确认抵扣并完成报名'}
        </Button>

        {!preview && !previewMutation.isPending && (
          <Button
            block
            onClick={() => previewMutation.mutate()}
            disabled={previewMutation.isPending}
          >
            重新计算应缴金额
          </Button>
        )}
      </Space>

      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 16, justifyContent: 'center' }}>
        <SafetyCertificateOutlined style={{ color: '#94a3b8', fontSize: 13 }} />
        <Text type="secondary" style={{ fontSize: 12 }}>扣款仅在确认后执行，名额以教务确认为准</Text>
      </div>
    </div>
  );
}

import { useQuery } from '@tanstack/react-query';
import { api } from '../services/api';

export type WalletSummary = {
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

export function useMe() {
  const { data: wallet, isLoading: walletLoading } = useQuery({
    queryKey: ['me', 'wallet'],
    queryFn: async () => {
      const res = await api.get<WalletSummary>('/me/wallet/summary');
      return res.data;
    },
  });

  return { wallet, walletLoading };
}

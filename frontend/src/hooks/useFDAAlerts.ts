import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client';
import type { FDAAlertsResponse } from '../types/api';

export function useFDAAlerts(drugName: string, limit = 10) {
  return useQuery({
    queryKey: ['fda', 'alerts', drugName, limit],
    queryFn: () => {
      const q = drugName ? `?drug_name=${encodeURIComponent(drugName)}&limit=${limit}` : `?limit=${limit}`;
      return api.get<FDAAlertsResponse>(`/api/v1/fda/alerts${q}`);
    },
    staleTime: 600000, // 10 minutes
  });
}

import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client';
import type { FDARecallsResponse } from '../types/api';

export function useFDARecalls(drugName: string, limit = 10) {
  return useQuery({
    queryKey: ['fda', 'recalls', drugName, limit],
    queryFn: () => {
      const q = drugName ? `?drug_name=${encodeURIComponent(drugName)}&limit=${limit}` : `?limit=${limit}`;
      return api.get<FDARecallsResponse>(`/api/v1/fda/recalls${q}`);
    },
    staleTime: 600000, // 10 minutes
  });
}

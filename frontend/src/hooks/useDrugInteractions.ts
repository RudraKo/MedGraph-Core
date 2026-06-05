import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client';
import type { DrugInteractionsResponse } from '../types/api';

export function useDrugInteractions(id: string | undefined) {
  return useQuery({
    queryKey: ['interactions', id],
    queryFn: () => api.get<DrugInteractionsResponse>(`/api/v1/interactions/${id}`),
    enabled: !!id,
    staleTime: 300000, // 5 minutes
  });
}

import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client';
import type { DrugProfileResponse } from '../types/api';

export function useDrugProfile(id: string | undefined) {
  return useQuery({
    queryKey: ['drugs', 'profile', id],
    queryFn: () => api.get<DrugProfileResponse>(`/api/v1/drugs/${id}`),
    enabled: !!id,
    staleTime: 300000, // 5 minutes
  });
}

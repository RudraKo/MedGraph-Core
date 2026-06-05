import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client';
import type { DrugClassDistributionResponse } from '../types/api';

export function useDrugClasses() {
  return useQuery({
    queryKey: ['analytics', 'classes'],
    queryFn: () => api.get<DrugClassDistributionResponse>('/api/v1/analytics/drug-classes'),
    staleTime: 1800000, // 30 minutes
  });
}

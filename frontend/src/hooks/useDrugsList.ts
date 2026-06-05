import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client';
import type { DrugSearchResult } from '../types/api';

interface DrugsListResponse {
  success: boolean;
  count: number;
  drugs: DrugSearchResult[];
}

export function useDrugsList(page = 1, limit = 20) {
  return useQuery({
    queryKey: ['drugs', 'list', page, limit],
    queryFn: () => 
      api.get<DrugsListResponse>(`/api/v1/drugs?skip=${(page - 1) * limit}&limit=${limit}`),
    staleTime: 60000, // 1 minute
  });
}

import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client';
import type { DrugSearchResponse } from '../types/api';

export function useDrugSearch(query: string, limit = 20) {
  return useQuery({
    queryKey: ['drugs', 'search', query, limit],
    queryFn: () => 
      api.get<DrugSearchResponse>(`/api/v1/drugs/search?q=${encodeURIComponent(query)}&limit=${limit}`),
    enabled: query.trim().length > 0,
    staleTime: 30000, // 30 seconds
  });
}

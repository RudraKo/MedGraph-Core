import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client';
import type { AdverseEventsResponse } from '../types/api';

export function useAdverseEvents(drugId: string | undefined) {
  return useQuery({
    queryKey: ['analytics', 'adverse-events', drugId],
    queryFn: () => api.get<AdverseEventsResponse>(`/api/v1/analytics/adverse-events/${drugId}`),
    enabled: !!drugId,
    staleTime: 300000, // 5 minutes
  });
}

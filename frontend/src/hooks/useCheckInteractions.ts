import { useMutation } from '@tanstack/react-query';
import { api } from '../api/client';

export interface Interaction {
  drug_a: string;
  drug_b: string;
  severity: string;
  explanation: string;
  mechanism: string;
  recommendation: string;
  evidence_source: string;
}

export interface CheckInteractionsResponse {
  success: boolean;
  data: {
    interactions: Interaction[];
    risk_score: number;
    severity_summary: string;
    clinical_band: string;
    raw_weight: number;
    severity_counts: Record<string, number>;
    dominant_severity_driver: string;
    explanation: string;
  };
  error: string | null;
}

export function useCheckInteractions() {
  return useMutation({
    mutationFn: async (drugs: string[]) => {
      const response = await api.post<CheckInteractionsResponse>('/api/v1/check-interactions', {
        prescribed_drugs: drugs,
      });
      return response;
    },
  });
}

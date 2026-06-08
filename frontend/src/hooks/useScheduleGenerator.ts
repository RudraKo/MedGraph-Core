import { useMutation } from '@tanstack/react-query';
import { api } from '../api/client';

export interface MedicationDosage {
  drug_name: string;
  frequency: number;
}

export interface ScheduleItem {
  time: string;
  medications: string[];
}

export interface ScheduleResponse {
  success: boolean;
  data: {
    schedule: ScheduleItem[];
    notes: string;
  };
  error: string | null;
}

export function useScheduleGenerator() {
  return useMutation({
    mutationFn: async (dosages: MedicationDosage[]) => {
      const response = await api.post<ScheduleResponse>('/api/v1/schedule', { dosages });
      return response;
    },
  });
}

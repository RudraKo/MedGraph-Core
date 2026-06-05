export interface CompositionOut {
  component_name: string;
  amount: number | null;
  unit: string | null;
}

export interface SideEffectOut {
  side_effect_name: string;
  frequency: string | null;
}

export interface DrugSearchResult {
  id: string;
  brand_name: string;
  generic_name: string;
  drug_class: string | null;
  match_score: number;
}

export interface DrugSearchResponse {
  success: boolean;
  query: string;
  count: number;
  results: DrugSearchResult[];
}

export interface DrugProfileOut {
  id: string;
  brand_name: string;
  generic_name: string;
  drug_class: string | null;
  ndc_code: string | null;
  rxcui: string | null;
  compositions: CompositionOut[];
  side_effects: SideEffectOut[];
}

export interface DrugProfileResponse {
  success: boolean;
  data: DrugProfileOut;
}

export interface DrugSideEffectsResponse {
  success: boolean;
  drug_id: string;
  count: number;
  side_effects: SideEffectOut[];
}

export interface InteractionOut {
  drug_a_name: string;
  drug_b_name: string;
  severity: string;
  explanation: string;
}

export interface DrugInteractionsResponse {
  success: boolean;
  drug_id: string;
  count: number;
  interactions: InteractionOut[];
}

export interface CytoscapeNode {
  data: {
    id: string;
    label: string;
    type: 'requested' | 'discovered';
  };
}

export interface CytoscapeEdge {
  data: {
    id: string;
    source: string;
    target: string;
    severity: string;
    color: string;
    explanation: string;
  };
}

export interface CytoscapeGraph {
  nodes: CytoscapeNode[];
  edges: CytoscapeEdge[];
}

export interface InteractionGraphResponse {
  success: boolean;
  data: CytoscapeGraph;
}

export interface FDAAlert {
  drug_name: string;
  alert_type: string;
  alert_text: string;
  published_date: string | null;
}

export interface FDAAlertsResponse {
  success: boolean;
  query: string | null;
  count: number;
  alerts: FDAAlert[];
}

export interface FDARecall {
  recall_number: string;
  recall_class: string;
  manufacturer: string;
  reason: string;
  status: string;
  distribution_pattern: string | null;
  date_announced: string | null;
}

export interface FDARecallsResponse {
  success: boolean;
  query: string | null;
  count: number;
  recalls: FDARecall[];
}

export interface SideEffectBucket {
  side_effect_name: string;
  count: number;
}

export interface AdverseEventsResponse {
  success: boolean;
  drug_id: string;
  drug_name: string;
  total_events: number;
  distribution: SideEffectBucket[];
}

export interface DrugClassCount {
  drug_class: string;
  count: number;
}

export interface DrugClassDistributionResponse {
  success: boolean;
  total_classes: number;
  distribution: DrugClassCount[];
}

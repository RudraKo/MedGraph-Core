import React, { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Pill, AlertTriangle, ShieldAlert, Sparkles } from 'lucide-react';
import { StatCard } from '../components/ui/StatCard';
import { Tabs } from '../components/ui/Tabs';
import type { TabItem } from '../components/ui/Tabs';
import { DataTable } from '../components/ui/DataTable';
import type { Column } from '../components/ui/DataTable';
import { SeverityBadge } from '../components/ui/SeverityBadge';
import { SkeletonLoader } from '../components/ui/SkeletonLoader';
import { ErrorState } from '../components/ui/ErrorState';
import { useDrugProfile } from '../hooks/useDrugProfile';
import { useDrugInteractions } from '../hooks/useDrugInteractions';
import type { CompositionOut, SideEffectOut, InteractionOut } from '../types/api';


export const DrugProfilePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('compositions');

  const {
    data: profileData,
    isLoading: profileLoading,
    isError: profileIsError,
    error: profileError,
    refetch: refetchProfile,
  } = useDrugProfile(id);

  const {
    data: interactionData,
    isLoading: interactionLoading,
    isError: interactionIsError,
    error: interactionError,
    refetch: refetchInteractions,
  } = useDrugInteractions(id);

  if (profileLoading) {
    return (
      <div className="space-y-6">
        <div className="h-6 w-24 bg-slate-800 rounded animate-pulse" />
        <SkeletonLoader variant="profile" />
      </div>
    );
  }

  if (profileIsError || !profileData?.success) {
    return (
      <div className="space-y-6">
        <button
          onClick={() => navigate('/search')}
          className="inline-flex items-center space-x-2 text-slate-400 hover:text-slate-200"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Search</span>
        </button>
        <ErrorState
          title="Error loading drug profile"
          message={profileError instanceof Error ? profileError.message : 'Invalid drug ID or network issue.'}
          onRetry={refetchProfile}
        />
      </div>
    );
  }

  const drug = profileData.data;

  // Active compositions columns
  const compositionColumns: Column<CompositionOut>[] = [
    {
      header: 'Component / Active Ingredient',
      accessor: (c) => (
        <div className="flex items-center space-x-2.5">
          <Sparkles className="w-4 h-4 text-cyan-400" />
          <span>{c.component_name}</span>
        </div>
      ),
    },
    {
      header: 'Amount',
      accessor: (c) => (c.amount !== null ? c.amount : 'N/A'),
    },
    {
      header: 'Unit',
      accessor: (c) => (c.unit !== null ? c.unit : 'N/A'),
    },
  ];

  // Side effects columns
  const sideEffectColumns: Column<SideEffectOut>[] = [
    {
      header: 'Side Effect / Adverse Reaction',
      accessor: (s) => (
        <div className="flex items-center space-x-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-400" />
          <span>{s.side_effect_name}</span>
        </div>
      ),
    },
    {
      header: 'Frequency',
      accessor: (s) => s.frequency || 'Unspecified',
    },
  ];

  // Interactions columns
  const interactionColumns: Column<InteractionOut>[] = [
    {
      header: 'Interacting Drug',
      accessor: (i) => {
        // Highlight which drug is NOT this one
        const interactingDrugName =
          i.drug_a_name.toLowerCase() === drug.brand_name.toLowerCase() ||
          i.drug_a_name.toLowerCase() === drug.generic_name.toLowerCase()
            ? i.drug_b_name
            : i.drug_a_name;
        return (
          <div className="font-semibold text-cyan-400">
            {interactingDrugName}
          </div>
        );
      },
    },
    {
      header: 'Severity',
      accessor: (i) => <SeverityBadge severity={i.severity} />,
    },
    {
      header: 'Clinical Guidance / Explanation',
      accessor: (i) => <div className="text-slate-300 leading-relaxed text-xs sm:text-sm">{i.explanation}</div>,
    },
  ];

  const tabs: TabItem[] = [
    {
      id: 'compositions',
      label: `Active Components (${drug.compositions.length})`,
      content: (
        <DataTable
          columns={compositionColumns}
          data={drug.compositions}
          emptyMessage="No composition metrics recorded for this drug."
        />
      ),
    },
    {
      id: 'side_effects',
      label: `Adverse Effects (${drug.side_effects.length})`,
      content: (
        <DataTable
          columns={sideEffectColumns}
          data={drug.side_effects}
          emptyMessage="No adverse reaction records available."
        />
      ),
    },
    {
      id: 'interactions',
      label: `Drug Interactions (${interactionData?.count || 0})`,
      content: interactionLoading ? (
        <SkeletonLoader variant="text" count={3} />
      ) : interactionIsError ? (
        <ErrorState
          title="Interactions Error"
          message={interactionError instanceof Error ? interactionError.message : 'Could not fetch drug interactions.'}
          onRetry={refetchInteractions}
        />
      ) : (
        <DataTable
          columns={interactionColumns}
          data={interactionData?.interactions || []}
          emptyMessage="No matching drug-to-drug interactions recorded."
        />
      ),
    },
  ];

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Back to search link */}
      <div>
        <Link
          to="/search"
          className="inline-flex items-center space-x-2 text-slate-400 hover:text-slate-200 transition-colors text-sm font-semibold"
        >
          <ArrowLeft className="w-4.5 h-4.5" />
          <span>Back to Search</span>
        </Link>
      </div>

      {/* Profile Header */}
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6 pb-6 border-b border-slate-800">
        <div className="space-y-2">
          <span className="text-xs font-semibold tracking-wider text-cyan-400 uppercase">
            Drug Profile deep-dive
          </span>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-50 font-heading">
            {drug.brand_name}
          </h1>
          <p className="text-base text-slate-400 leading-normal italic font-medium">
            Generic Name: {drug.generic_name}
          </p>
        </div>
        
        {/* Quick IDs metadata */}
        <div className="flex flex-wrap gap-3">
          {drug.ndc_code && (
            <div className="px-3.5 py-1.5 bg-slate-800/80 rounded-lg border border-slate-700/50 text-xs text-slate-300">
              <span className="font-semibold text-slate-400 mr-1.5">NDC:</span>
              {drug.ndc_code}
            </div>
          )}
          {drug.rxcui && (
            <div className="px-3.5 py-1.5 bg-slate-800/80 rounded-lg border border-slate-700/50 text-xs text-slate-300">
              <span className="font-semibold text-slate-400 mr-1.5">RxCUI:</span>
              {drug.rxcui}
            </div>
          )}
        </div>
      </div>

      {/* KPI summaries */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <StatCard
          title="Active Ingredients"
          value={drug.compositions.length}
          icon={Pill}
          description="Synthesized compounds"
        />
        <StatCard
          title="Reported Contraindications"
          value={interactionData?.interactions.filter(i => i.severity.toLowerCase() === 'contraindicated').length || 0}
          icon={ShieldAlert}
          description="Strict avoidance required"
        />
        <StatCard
          title="Known Side Effects"
          value={drug.side_effects.length}
          icon={AlertTriangle}
          description="Symptom profiles in database"
        />
      </div>

      {/* Details tabs */}
      <Tabs
        tabs={tabs}
        activeTab={activeTab}
        onChange={setActiveTab}
      />
    </div>
  );
};

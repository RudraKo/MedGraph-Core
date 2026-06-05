import React, { useState } from 'react';
import { BarChart as RechartsBarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { BarChart, Search, AlertCircle, TrendingUp, Info } from 'lucide-react';
import { PageHeader } from '../components/layout/PageHeader';
import { Card } from '../components/ui/Card';
import { StatCard } from '../components/ui/StatCard';
import { SearchBar } from '../components/ui/SearchBar';
import { SkeletonLoader } from '../components/ui/SkeletonLoader';
import { ErrorState } from '../components/ui/ErrorState';
import { EmptyState } from '../components/ui/EmptyState';
import { useDrugClasses } from '../hooks/useDrugClasses';
import { useDrugSearch } from '../hooks/useDrugSearch';
import { useAdverseEvents } from '../hooks/useAdverseEvents';
import type { DrugSearchResult } from '../types/api';

export const AnalyticsPage: React.FC = () => {
  const [aeSearch, setAeSearch] = useState('');
  const [selectedDrug, setSelectedDrug] = useState<DrugSearchResult | null>(null);

  // Hook for Drug Classes
  const {
    data: classesData,
    isLoading: classesLoading,
    isError: classesIsError,
    error: classesError,
    refetch: refetchClasses,
  } = useDrugClasses();

  // Hook for Search suggestions in Adverse Event Explorer
  const {
    data: searchSuggestions,
  } = useDrugSearch(aeSearch, 5);

  // Hook for Adverse Events of selected drug
  const {
    data: aeData,
    isLoading: aeLoading,
    isError: aeIsError,
    error: aeError,
    refetch: refetchAe,
  } = useAdverseEvents(selectedDrug?.id);

  // Setup colours for chart bars
  const CHART_COLORS = ['#06b6d4', '#0891b2', '#0e7490', '#155e75', '#1e40af', '#3b82f6', '#60a5fa', '#818cf8', '#6366f1', '#4f46e5'];

  return (
    <div className="space-y-8 animate-fade-in">
      <PageHeader
        title="Pharmaceutical Analytics"
        description="Aggregate intelligence visualizing molecular class distribution and clinical adverse events reported across healthcare networks."
      />

      {/* 1. Drug Class Distribution */}
      <section className="space-y-4">
        <h3 className="text-lg font-bold text-slate-200 tracking-tight flex items-center space-x-2">
          <TrendingUp className="w-5 h-5 text-cyan-400" />
          <span>Therapeutic Class Distribution</span>
        </h3>

        {classesLoading ? (
          <SkeletonLoader variant="chart" />
        ) : classesIsError ? (
          <ErrorState
            title="Failed to load drug classes"
            message={classesError instanceof Error ? classesError.message : 'Error retrieving analytics data.'}
            onRetry={refetchClasses}
          />
        ) : !classesData?.distribution || classesData.distribution.length === 0 ? (
          <EmptyState
            icon={BarChart}
            title="No Class Distribution Data"
            description="The system has no drug class analytics records in its database."
          />
        ) : (
          <Card variant="glass" className="p-6">
            <p className="text-xs text-slate-400 mb-6 leading-relaxed max-w-lg">
              Showing the relative density of the top 10 drug categories currently recorded in the database.
            </p>
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RechartsBarChart
                  data={classesData.distribution.slice(0, 10)}
                  layout="vertical"
                  margin={{ top: 5, right: 30, left: 100, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={false} />
                  <XAxis type="number" stroke="#94a3b8" fontSize={11} />
                  <YAxis
                    dataKey="drug_class"
                    type="category"
                    stroke="#94a3b8"
                    fontSize={11}
                    width={90}
                    tickFormatter={(val) => (val && val.length > 15 ? `${val.slice(0, 15)}...` : val)}
                  />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px' }}
                    labelStyle={{ color: '#f8fafc', fontWeight: 'bold' }}
                    itemStyle={{ color: '#06b6d4' }}
                  />
                  <Bar dataKey="count" radius={[0, 4, 4, 0]} barSize={16}>
                    {classesData.distribution.slice(0, 10).map((_, idx) => (
                      <Cell key={`cell-${idx}`} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Bar>
                </RechartsBarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        )}
      </section>

      {/* 2. Adverse Event Explorer */}
      <section className="space-y-6 pt-6 border-t border-slate-800">
        <div className="space-y-1.5">
          <h3 className="text-lg font-bold text-slate-200 tracking-tight flex items-center space-x-2">
            <AlertCircle className="w-5 h-5 text-amber-500" />
            <span>Adverse Reaction Frequency Explorer</span>
          </h3>
          <p className="text-sm text-slate-400 leading-normal max-w-2xl font-medium">
            Search for any pharmaceutical drug below to extract its aggregate reported adverse reaction counts and relative side-effect frequencies.
          </p>
        </div>

        {/* Explorer Search with autocomplete dropdown list */}
        <div className="relative max-w-xl">
          <SearchBar
            value={aeSearch}
            onChange={(val) => {
              setAeSearch(val);
              if (!val) setSelectedDrug(null);
            }}
            placeholder="Type a drug name to view adverse events..."
          />

          {/* Autocomplete dropdown */}
          {aeSearch.trim() && !selectedDrug && searchSuggestions && searchSuggestions.results.length > 0 && (
            <div className="absolute z-20 w-full mt-2 bg-slate-950 border border-slate-800 rounded-xl shadow-2xl divide-y divide-slate-850 overflow-hidden">
              {searchSuggestions.results.map((drug) => (
                <button
                  key={drug.id}
                  onClick={() => {
                    setSelectedDrug(drug);
                    setAeSearch(`${drug.brand_name} (${drug.generic_name})`);
                  }}
                  className="w-full text-left px-5 py-3.5 hover:bg-cyan-500/10 text-sm font-semibold transition-colors flex items-center justify-between"
                >
                  <div>
                    <span className="text-slate-100">{drug.brand_name}</span>
                    <span className="text-slate-400 italic text-xs ml-2">({drug.generic_name})</span>
                  </div>
                  <span className="text-[10px] text-cyan-400 uppercase tracking-widest font-semibold">
                    Select
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Explorer result visualizations */}
        {selectedDrug ? (
          aeLoading ? (
            <SkeletonLoader variant="chart" />
          ) : aeIsError ? (
            <ErrorState
              title="Failed to retrieve adverse events"
              message={aeError instanceof Error ? aeError.message : 'Error syncing adverse event histogram.'}
              onRetry={refetchAe}
            />
          ) : !aeData?.distribution || aeData.distribution.length === 0 ? (
            <EmptyState
              icon={Info}
              title="No Adverse Reaction Logged"
              description={`There are no historical adverse event records in our database for ${selectedDrug.brand_name}.`}
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in">
              {/* Stat metric */}
              <div className="lg:col-span-1 space-y-6">
                <StatCard
                  title="Total Adverse Incidents"
                  value={aeData.total_events}
                  icon={AlertCircle}
                  description={`Reported cases for ${aeData.drug_name}`}
                  className="bg-amber-500/5 border-amber-500/10"
                />
                
                <Card variant="glass" className="p-5 space-y-4">
                  <h4 className="text-sm font-bold text-slate-300 uppercase tracking-wider flex items-center space-x-1.5">
                    <Info className="w-4 h-4 text-cyan-400" />
                    <span>Clinical Profile Summary</span>
                  </h4>
                  <div className="space-y-3 text-xs sm:text-sm text-slate-400 leading-relaxed font-medium">
                    <p>
                      The chart visualizes the relative occurrences of side-effect manifestations for <span className="text-slate-200 font-semibold">{aeData.drug_name}</span>.
                    </p>
                    <p>
                      Incidents are calculated by matching reports against indexed MedDRA MedDRA-terms. Higher counts represent more frequently cited patient concerns.
                    </p>
                  </div>
                </Card>
              </div>

              {/* Side effects bar chart */}
              <Card variant="default" className="lg:col-span-2 p-6 border-slate-800">
                <h4 className="text-sm font-bold text-slate-300 uppercase tracking-wider mb-6">
                  Top 10 Adverse Reactions by Frequency
                </h4>
                <div className="h-80 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <RechartsBarChart
                      data={aeData.distribution.slice(0, 10)}
                      margin={{ top: 10, right: 10, left: 0, bottom: 20 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                      <XAxis
                        dataKey="side_effect_name"
                        stroke="#94a3b8"
                        fontSize={10}
                        tickLine={false}
                        angle={-25}
                        textAnchor="end"
                        height={60}
                      />
                      <YAxis stroke="#94a3b8" fontSize={11} />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px' }}
                        labelStyle={{ color: '#f8fafc', fontWeight: 'bold' }}
                        itemStyle={{ color: '#eab308' }}
                      />
                      <Bar dataKey="count" fill="#eab308" radius={[4, 4, 0, 0]} barSize={24}>
                        {aeData.distribution.slice(0, 10).map((_, idx) => (
                          <Cell key={`cell-${idx}`} fill={CHART_COLORS[(idx + 2) % CHART_COLORS.length]} />
                        ))}
                      </Bar>
                    </RechartsBarChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            </div>
          )
        ) : (
          <EmptyState
            icon={Search}
            title="Search for clinical reports"
            description="Type and select a pharmaceutical above to initialize the Adverse Reactions Explorer. Visualized side effect histograms will appear instantly."
          />
        )}
      </section>
    </div>
  );
};

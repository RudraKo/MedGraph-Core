import React, { useState } from 'react';
import { ShieldAlert, Calendar, Factory, FileWarning } from 'lucide-react';
import { PageHeader } from '../components/layout/PageHeader';
import { SearchBar } from '../components/ui/SearchBar';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Tabs } from '../components/ui/Tabs';
import type { TabItem } from '../components/ui/Tabs';
import { DataTable } from '../components/ui/DataTable';
import type { Column } from '../components/ui/DataTable';
import { SkeletonLoader } from '../components/ui/SkeletonLoader';
import { ErrorState } from '../components/ui/ErrorState';
import { EmptyState } from '../components/ui/EmptyState';
import { useFDAAlerts } from '../hooks/useFDAAlerts';
import { useFDARecalls } from '../hooks/useFDARecalls';
import type { FDAAlert, FDARecall } from '../types/api';


export const FDAPage: React.FC = () => {
  const [filterQuery, setFilterQuery] = useState('');
  const [activeTab, setActiveTab] = useState('alerts');

  const {
    data: alertsData,
    isLoading: alertsLoading,
    isError: alertsIsError,
    error: alertsError,
    refetch: refetchAlerts,
  } = useFDAAlerts(filterQuery);

  const {
    data: recallsData,
    isLoading: recallsLoading,
    isError: recallsIsError,
    error: recallsError,
    refetch: refetchRecalls,
  } = useFDARecalls(filterQuery);

  // Recalls columns for DataTable
  const recallColumns: Column<FDARecall>[] = [
    {
      header: 'Recall # / Date',
      accessor: (r) => (
        <div className="space-y-1">
          <div className="font-semibold text-cyan-400">{r.recall_number}</div>
          <div className="flex items-center space-x-1 text-xs text-slate-400">
            <Calendar className="w-3 h-3" />
            <span>{r.date_announced || 'Unspecified'}</span>
          </div>
        </div>
      ),
    },
    {
      header: 'Classification / Status',
      accessor: (r) => (
        <div className="flex items-center space-x-2">
          <Badge
            label={r.recall_class}
            variant={r.recall_class.includes('I') ? 'red' : 'yellow'}
          />
          <Badge
            label={r.status}
            variant={r.status.toLowerCase() === 'ongoing' ? 'indigo' : 'green'}
          />
        </div>
      ),
    },
    {
      header: 'Manufacturer',
      accessor: (r) => (
        <div className="flex items-center space-x-1.5 max-w-[200px] truncate">
          <Factory className="w-3.5 h-3.5 text-slate-400" />
          <span>{r.manufacturer}</span>
        </div>
      ),
    },
    {
      header: 'Reason for Recall',
      accessor: (r) => (
        <p className="text-slate-300 text-xs sm:text-sm leading-relaxed max-w-sm font-medium">
          {r.reason}
        </p>
      ),
    },
  ];

  const handleFilterSubmit = () => {
    refetchAlerts();
    refetchRecalls();
  };

  const tabs: TabItem[] = [
    {
      id: 'alerts',
      label: `FDA Label Safety Warnings (${alertsData?.count || 0})`,
      content: alertsLoading ? (
        <SkeletonLoader variant="card" count={3} />
      ) : alertsIsError ? (
        <ErrorState
          title="Failed to fetch FDA alerts"
          message={alertsError instanceof Error ? alertsError.message : 'Error syncing with OpenFDA service.'}
          onRetry={refetchAlerts}
        />
      ) : !alertsData?.alerts || alertsData.alerts.length === 0 ? (
        <EmptyState
          icon={ShieldAlert}
          title="No FDA Warnings Found"
          description={
            filterQuery
              ? `There are no official FDA boxed warnings recorded for "${filterQuery}".`
              : 'No FDA label warnings currently logged.'
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5">
          {alertsData.alerts.map((alert: FDAAlert, idx: number) => (
            <Card
              key={idx}
              variant="default"
              className="p-6 border-rose-500/10 bg-gradient-to-r from-rose-500/0 to-rose-500/[0.02]"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-4">
                <div className="space-y-1">
                  <div className="flex items-center space-x-2">
                    <Badge label={alert.alert_type} variant="rose" />
                    <span className="text-sm font-bold text-slate-200">
                      Drug: {alert.drug_name}
                    </span>
                  </div>
                </div>
                {alert.published_date && (
                  <div className="flex items-center space-x-1 text-xs text-slate-400 self-start">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>Effective: {alert.published_date}</span>
                  </div>
                )}
              </div>
              <div className="bg-slate-900/50 p-4 border border-slate-800 rounded-lg text-sm text-slate-300 leading-relaxed font-medium">
                {alert.alert_text}
              </div>
            </Card>
          ))}
        </div>
      ),
    },
    {
      id: 'recalls',
      label: `Drug Recalls & Enforcements (${recallsData?.count || 0})`,
      content: recallsLoading ? (
        <SkeletonLoader variant="table-row" count={5} />
      ) : recallsIsError ? (
        <ErrorState
          title="Failed to fetch FDA recalls"
          message={recallsError instanceof Error ? recallsError.message : 'Error fetching FDA recall information.'}
          onRetry={refetchRecalls}
        />
      ) : !recallsData?.recalls || recallsData.recalls.length === 0 ? (
        <EmptyState
          icon={FileWarning}
          title="No FDA Recalls Found"
          description={
            filterQuery
              ? `No enforcement recall events matches "${filterQuery}" in the database.`
              : 'No FDA recalls currently reported.'
          }
        />
      ) : (
        <DataTable
          columns={recallColumns}
          data={recallsData.recalls}
          emptyMessage="No drug recall notifications recorded."
        />
      ),
    },
  ];

  return (
    <div className="space-y-8 animate-fade-in">
      <PageHeader
        title="FDA Safety Intelligence"
        description="Monitor real-time boxed warnings, safety alerts, and recall enforcements extracted directly from the OpenFDA API registry."
      />

      {/* Query filter bar */}
      <SearchBar
        value={filterQuery}
        onChange={(val) => {
          setFilterQuery(val);
          if (val.trim() === '') {
            // Refetch without query
            setTimeout(() => {
              refetchAlerts();
              refetchRecalls();
            }, 50);
          }
        }}
        onSubmit={handleFilterSubmit}
        placeholder="Filter FDA alerts or recalls by drug name (e.g. Aspirin)..."
      />

      {/* Tabs */}
      <Tabs
        tabs={tabs}
        activeTab={activeTab}
        onChange={setActiveTab}
      />
    </div>
  );
};

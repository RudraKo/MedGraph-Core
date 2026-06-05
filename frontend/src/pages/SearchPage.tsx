import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Pill, Activity, BarChart, Database } from 'lucide-react';
import { PageHeader } from '../components/layout/PageHeader';
import { SearchBar } from '../components/ui/SearchBar';
import { StatCard } from '../components/ui/StatCard';
import { DrugCard } from '../components/drug/DrugCard';
import { SkeletonLoader } from '../components/ui/SkeletonLoader';
import { ErrorState } from '../components/ui/ErrorState';
import { EmptyState } from '../components/ui/EmptyState';
import { useDrugSearch } from '../hooks/useDrugSearch';
import { useDrugsList } from '../hooks/useDrugsList';

export const SearchPage: React.FC = () => {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  // Search query hook
  const {
    data: searchData,
    isLoading: searchLoading,
    isError: searchIsError,
    error: searchError,
    refetch: searchRefetch,
  } = useDrugSearch(searchTerm);

  // List fallback hook (if no search query typed)
  const {
    data: listData,
    isLoading: listLoading,
    isError: listIsError,
    error: listError,
    refetch: listRefetch,
  } = useDrugsList(1, 20);

  const handleSearchSubmit = () => {
    setSearchTerm(query);
  };

  const handleDrugClick = (id: string) => {
    navigate(`/drug/${id}`);
  };

  // Determine active view state
  const isSearching = searchTerm.trim().length > 0;
  const isLoading = isSearching ? searchLoading : listLoading;
  const isError = isSearching ? searchIsError : listIsError;
  const error = isSearching ? searchError : listError;
  const refetch = isSearching ? searchRefetch : listRefetch;

  // Resolve items list
  const drugs = isSearching
    ? searchData?.results || []
    : listData?.drugs || [];
  
  const count = isSearching
    ? searchData?.count || 0
    : listData?.count || 0;

  // Calculate statistics for stat cards
  const averageMatchScore = isSearching && drugs.length > 0
    ? Math.round((drugs.reduce((acc, curr) => acc + curr.match_score, 0) / drugs.length) * 100)
    : 0;

  const uniqueClasses = Array.from(new Set(drugs.map(d => d.drug_class).filter(Boolean)));
  const topClass = uniqueClasses.length > 0 ? String(uniqueClasses[0]) : 'None';

  return (
    <div className="space-y-8 animate-fade-in">
      <PageHeader
        title="Drug Intelligence Search"
        description="Search across pharmaceuticals, active ingredients, molecular classes, and interaction boundaries using typo-tolerant fuzzy logic."
      />

      {/* Prominent Search bar */}
      <SearchBar
        value={query}
        onChange={(val) => {
          setQuery(val);
          if (val.trim() === '') setSearchTerm('');
        }}
        onSubmit={handleSearchSubmit}
        loading={isLoading}
        placeholder="Search by brand name, generic name, active ingredients..."
      />

      {/* Dashboard KPI summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard
          title="Matching Records"
          value={count}
          icon={Database}
          description={isSearching ? `Fuzzy hits for "${searchTerm}"` : "Total catalog entries"}
        />
        <StatCard
          title="Fuzzy Match Quality"
          value={isSearching ? `${averageMatchScore}%` : '100%'}
          icon={Activity}
          description="Average pg_trgm score"
        />
        <StatCard
          title="Distinct Drug Classes"
          value={uniqueClasses.length}
          icon={Pill}
          description="In current results set"
        />
        <StatCard
          title="Primary Drug Category"
          value={topClass.length > 15 ? `${topClass.slice(0, 15)}...` : topClass}
          icon={BarChart}
          description="Dominant class in result set"
        />
      </div>

      {/* Results grid container */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold tracking-tight text-slate-300">
          {isSearching ? `Search Results for "${searchTerm}"` : 'Browse Drug Catalogue'}
        </h3>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            <SkeletonLoader variant="card" count={6} />
          </div>
        ) : isError ? (
          <ErrorState
            title="Search Failure"
            message={error instanceof Error ? error.message : 'Failed to retrieve drug records.'}
            onRetry={refetch}
          />
        ) : drugs.length === 0 ? (
          <EmptyState
            icon={Pill}
            title="No Results Match"
            description={
              isSearching
                ? `We couldn't find any drug matching "${searchTerm}". Try adjusting spelling or using generic active components.`
                : 'The drug catalogue appears to be empty.'
            }
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {drugs.map((drug) => (
              <DrugCard
                key={drug.id}
                drug={drug}
                onClick={handleDrugClick}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

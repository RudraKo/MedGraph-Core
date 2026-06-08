import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AppShell } from './components/layout/AppShell';
import { SearchPage } from './pages/SearchPage';
import { DrugProfilePage } from './pages/DrugProfilePage';
import { FDAPage } from './pages/FDAPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { PrescriptionUploadPage } from './pages/PrescriptionUploadPage';
import { InteractionReportPage } from './pages/InteractionReportPage';
import { ScheduleGeneratorPage } from './pages/ScheduleGeneratorPage';
import './App.css';

// Initialize TanStack Query Client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AppShell>
          <Routes>
            <Route path="/" element={<Navigate to="/search" replace />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/drug/:id" element={<DrugProfilePage />} />
            <Route path="/fda" element={<FDAPage />} />
            <Route path="/interactions" element={<InteractionReportPage />} />
            <Route path="/schedule" element={<ScheduleGeneratorPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/prescriptions" element={<PrescriptionUploadPage />} />
            {/* Fallback route */}
            <Route path="*" element={<Navigate to="/search" replace />} />
          </Routes>
        </AppShell>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;

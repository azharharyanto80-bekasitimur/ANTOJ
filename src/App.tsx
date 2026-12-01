import { AppProvider, useApp } from './context/AppContext';
import { AppShell } from './components/AppShell';
import { SplashScreen } from './pages/SplashScreen';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { CampaignsPage } from './pages/CampaignsPage';
import { AudiencesPage } from './pages/AudiencesPage';
import { SegmentationPage } from './pages/SegmentationPage';
import { StrategyExecutionPage } from './pages/StrategyExecutionPage';
import { MonitoringPage } from './pages/MonitoringPage';
import { ReportsPage } from './pages/ReportsPage';

function MainRouter() {
  const { screen, isLoading, activeSection } = useApp();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="space-y-2 text-center">
          <div className="w-8 h-8 border-2 border-[#0F2942] border-t-transparent rounded-full animate-spin mx-auto" />
          <div className="text-xs font-medium text-slate-500">Memuat SegmaPlan...</div>
        </div>
      </div>
    );
  }

  if (screen === 'splash') {
    return <SplashScreen />;
  }

  if (screen === 'auth') {
    return <AuthPage />;
  }

  return (
    <AppShell>
      {activeSection === 'dashboard' && <DashboardPage />}
      {activeSection === 'campaigns' && <CampaignsPage />}
      {activeSection === 'audiences' && <AudiencesPage />}
      {activeSection === 'segmentation' && <SegmentationPage />}
      {activeSection === 'strategy' && <StrategyExecutionPage />}
      {activeSection === 'monitoring' && <MonitoringPage />}
      {activeSection === 'reports' && <ReportsPage />}
    </AppShell>
  );
}

export default function App() {
  return (
    <AppProvider>
      <MainRouter />
    </AppProvider>
  );
}

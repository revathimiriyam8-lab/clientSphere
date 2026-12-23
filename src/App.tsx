import { useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { ToastProvider, useToast } from './components/ui/Toast.tsx';
import { LandingPage } from './pages/LandingPage.tsx';
import { AuthPage } from './pages/AuthPage.tsx';
import { WorkspaceShell, type WorkspaceView } from './components/layout/WorkspaceShell.tsx';
import { DashboardPage } from './pages/DashboardPage.tsx';
import { LeadsPage } from './pages/LeadsPage.tsx';
import { ContactsPage } from './pages/ContactsPage.tsx';
import { CompaniesPage } from './pages/CompaniesPage.tsx';
import { PipelinePage } from './pages/PipelinePage.tsx';
import { ActivitiesPage } from './pages/ActivitiesPage.tsx';
import { TasksPage } from './pages/TasksPage.tsx';
import { ReportsPage } from './pages/ReportsPage.tsx';
import { SettingsPage } from './pages/SettingsPage.tsx';

type RouteMode = 'landing' | 'login' | 'register' | 'app';

function ClientSphereApp() {
  const { user, loading, loginDemo, logout } = useAuth();
  const { notify } = useToast();
  const [route, setRoute] = useState<RouteMode>('landing');
  const [activeView, setActiveView] = useState<WorkspaceView>('dashboard');

  useEffect(() => {
    if (loading) return;
    if (user && (route === 'login' || route === 'register')) {
      setRoute('app');
    } else if (!user && route === 'app') {
      setRoute('login');
    }
  }, [user, loading, route]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f7f5ef] dark:bg-[#0e1713] flex items-center justify-center">
        <p className="font-[var(--font-display)] text-xl text-[#122c20] dark:text-[#ecebe6]">ClientSphere</p>
      </div>
    );
  }

  if (route === 'login' || route === 'register') {
    return (
      <AuthPage
        mode={route}
        onSwitchMode={(m) => setRoute(m)}
        onBackHome={() => setRoute('landing')}
        onAuthenticated={() => {
          setActiveView('dashboard');
          setRoute('app');
        }}
      />

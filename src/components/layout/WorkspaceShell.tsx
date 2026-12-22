import React, { useState } from 'react';
import {
  BarChart3,
  Building2,
  CheckSquare,
  Kanban,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Settings,
  Sun,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { Avatar } from '../ui/Avatar.tsx';

export type WorkspaceView =
  | 'dashboard'
  | 'leads'
  | 'contacts'
  | 'companies'
  | 'pipeline'
  | 'activities'
  | 'tasks'
  | 'reports'
  | 'settings';

interface NavItem {
  id: WorkspaceView;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'leads', label: 'Leads', icon: UserPlus },
  { id: 'contacts', label: 'Contacts', icon: Users },
  { id: 'companies', label: 'Companies', icon: Building2 },
  { id: 'pipeline', label: 'Sales Pipeline', icon: Kanban },
  { id: 'activities', label: 'Activities', icon: MessageSquare },
  { id: 'tasks', label: 'Tasks', icon: CheckSquare },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const VIEW_TITLES: Record<WorkspaceView, string> = {
  dashboard: 'Executive Dashboard',
  leads: 'Lead Management',
  contacts: 'Customer Contacts',
  companies: 'Companies',
  pipeline: 'Sales Pipeline',
  activities: 'Activities & Communication',
  tasks: 'Task Management',
  reports: 'Reports & Analytics',
  settings: 'Settings & Profile',
};

interface WorkspaceShellProps {
  activeView: WorkspaceView;
  onSelectView: (view: WorkspaceView) => void;
  onSignOut: () => Promise<void>;
  onGoLanding: () => void;
  children: React.ReactNode;
}

export function WorkspaceShell({
  activeView,
  onSelectView,
  onSignOut,
  onGoLanding,
  children,
}: WorkspaceShellProps) {
  const { user, settings, theme, applyTheme } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const handleToggleTheme = () => {
    applyTheme(theme === 'ivory' ? 'forest-dark' : 'ivory');
  };

  const renderSidebarContent = () => (
    <div className="h-full flex flex-col bg-[#122c20] text-[#e7efe9]">
      <div className="h-16 px-5 flex items-center justify-between border-b border-[#1e4332]">
        <button
          type="button"
          onClick={onGoLanding}
          className="font-[var(--font-display)] text-xl tracking-tight text-[#f7f5ef] whitespace-nowrap cursor-pointer"
        >
          ClientSphere
        </button>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          aria-label="Close sidebar"
          className="lg:hidden p-1.5 rounded-lg text-[#b5cec1] hover:bg-[#1b3d2d] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto crm-scroll px-3 py-4 space-y-0.5" aria-label="Primary navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectView(item.id);
                setDrawerOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-[#214f39] text-[#f7f5ef]'
                  : 'text-[#bdd2c6] hover:bg-[#1a3b2c] hover:text-[#f7f5ef]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-[#1e4332]">
        <div className="flex items-center gap-3">
          <Avatar name={user?.name ?? 'User'} src={user?.avatarUrl} sizeClass="w-9 h-9 text-xs" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-[#f7f5ef] truncate">{user?.name}</p>
            <p className="text-xs text-[#9ebfb0] truncate">{user?.title || user?.role}</p>
          </div>
        </div>
        <div className="mt-3 flex items-center gap-2">
          <button
            type="button"
            onClick={handleToggleTheme}
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 text-xs font-medium text-[#cfe0d6] bg-[#1a3b2c] hover:bg-[#234d39] rounded-md transition-colors cursor-pointer"
          >
            {theme === 'ivory' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
            {theme === 'ivory' ? 'Dark' : 'Ivory'}
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 text-xs font-medium text-[#cfe0d6] bg-[#1a3b2c] hover:bg-[#234d39] rounded-md transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f7f5ef] dark:bg-[#0e1713] text-[#1c1f1d] dark:text-[#ecebe6] flex">
      <aside className="hidden lg:block w-60 shrink-0 sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-[#0c1f16]/60" onClick={() => setDrawerOpen(false)} />
          <aside className="relative w-64 max-w-[82vw] h-full z-10">{renderSidebarContent()}</aside>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-[#fdfcf9]/95 dark:bg-[#111c17]/95 backdrop-blur-sm border-b border-[#e3ddd0] dark:border-[#24342c] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg text-[#1c1f1d] dark:text-[#ecebe6] hover:bg-[#ece7dc] dark:hover:bg-[#1d2e26] cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-[#5f6661] dark:text-[#8ea196] truncate">
                {settings?.companyName || 'ClientSphere'}
              </span>
              <span className="hidden sm:inline text-[#b5aea0] dark:text-[#45594e]">/</span>
              <span className="font-semibold text-[#122c20] dark:text-[#ecebe6] truncate">
                {VIEW_TITLES[activeView]}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onSelectView('settings')}
            className="flex items-center gap-2.5 text-sm text-[#3a403c] dark:text-[#c7d3cb] hover:text-[#122c20] dark:hover:text-[#f7f5ef] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="hidden md:inline truncate max-w-[160px]">{user?.name}</span>
            <Avatar name={user?.name ?? 'User'} src={user?.avatarUrl} sizeClass="w-8 h-8 text-xs" />
          </button>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}

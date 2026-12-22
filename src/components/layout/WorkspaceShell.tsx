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

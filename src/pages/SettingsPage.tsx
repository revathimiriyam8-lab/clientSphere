import React, { useEffect, useState } from 'react';
import { Download, Upload } from 'lucide-react';
import { apiRequest, downloadExport } from '../lib/api.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { useToast } from '../components/ui/Toast.tsx';
import { inputBaseClass, labelBaseClass, primaryButtonClass, secondaryButtonClass } from '../components/ui/Styles.ts';
import type { AppSettings, LeadSource, ThemePreference, UserPublic } from '../types/crm.ts';

export function SettingsPage() {
  const { user, settings, setUser, setSettings, applyTheme } = useAuth();
  const { notify } = useToast();

  const [profileForm, setProfileForm] = useState({
    name: user?.name ?? '',
    title: user?.title ?? '',
    phone: user?.phone ?? '',
  });
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [appForm, setAppForm] = useState<AppSettings>({
    companyName: settings?.companyName ?? 'ClientSphere Partners',
    companyDomain: settings?.companyDomain ?? '',
    companyAddress: settings?.companyAddress ?? '',
    currency: settings?.currency ?? 'USD',
    fiscalYearStart: settings?.fiscalYearStart ?? 'January',
    defaultLeadSource: settings?.defaultLeadSource ?? 'Website',
    theme: settings?.theme ?? 'ivory',
    compactTables: settings?.compactTables ?? false,
    weeklyDigestEmail: settings?.weeklyDigestEmail ?? true,
    followUpReminderDays: settings?.followUpReminderDays ?? 3,
    updatedAt: settings?.updatedAt ?? '',
  });

  const [importEntity, setImportEntity] = useState<'leads' | 'contacts' | 'companies'>('leads');
  const [importFormat, setImportFormat] = useState<'csv' | 'json'>('csv');
  const [importBusy, setImportBusy] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setProfileForm({ name: user.name, title: user.title, phone: user.phone });
    }
  }, [user]);

  useEffect(() => {
    if (settings) {
      setAppForm(settings);
    }
  }, [settings]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (profileForm.name.trim().length < 2) {
      notify('Please enter your full name.', 'error');
      return;
    }
    setSaving(true);
    try {
      const res = await apiRequest<{ user: UserPublic }>('/api/auth/profile', {
        method: 'PUT',
        body: JSON.stringify(profileForm),
      });
      setUser(res.user);
      notify('Profile updated.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to update profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordForm.newPassword.length < 8) {
      notify('New password must be at least 8 characters.', 'error');
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      notify('New passwords do not match.', 'error');
      return;
    }
    setSaving(true);
    try {
      await apiRequest('/api/auth/password', {
        method: 'PUT',
        body: JSON.stringify({
          currentPassword: passwordForm.currentPassword,
          newPassword: passwordForm.newPassword,
        }),
      });
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      notify('Password updated.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Password change failed.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiRequest<{ settings: AppSettings }>('/api/crm/settings', {
        method: 'PUT',
        body: JSON.stringify(appForm),
      });
      setSettings(res.settings);
      applyTheme(res.settings.theme);
      notify('Workspace preferences saved.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportBusy(true);
    try {
      const content = await file.text();
      const detectedFormat = file.name.toLowerCase().endsWith('.json') ? 'json' : importFormat;
      const res = await apiRequest<{ importedCount: number; entity: string }>(
        `/api/data/import/${importEntity}`,
        {
          method: 'POST',
          body: JSON.stringify({ format: detectedFormat, content }),
        },
      );
      notify(`Imported ${res.importedCount} ${res.entity} records.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Import failed.', 'error');
    } finally {
      setImportBusy(false);
      e.target.value = '';
    }
  };

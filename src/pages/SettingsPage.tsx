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

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="font-[var(--font-display)] text-2xl sm:text-3xl text-[#122c20] dark:text-[#ecebe6] tracking-tight">Settings &amp; Profile</h1>
        <p className="mt-1 text-sm text-[#5f6661] dark:text-[#9eb0a5]">Manage your profile, workspace details, appearance, and local CSV/JSON data portability.</p>
      </div>

      {/* User Profile */}
      <section className="bg-white dark:bg-[#14211b] border border-[#e3ddd0] dark:border-[#24342c] rounded-xl p-6">
        <h2 className="text-base font-semibold text-[#122c20] dark:text-[#ecebe6] mb-4">User Profile</h2>
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div><label className={labelBaseClass}>Full Name</label><input type="text" value={profileForm.name} onChange={(e) => setProfileForm((f) => ({ ...f, name: e.target.value }))} className={inputBaseClass} /></div>
            <div><label className={labelBaseClass}>Email (read-only)</label><input type="email" value={user?.email ?? ''} disabled className={`${inputBaseClass} opacity-65`} /></div>
            <div><label className={labelBaseClass}>Job Title</label><input type="text" value={profileForm.title} onChange={(e) => setProfileForm((f) => ({ ...f, title: e.target.value }))} className={inputBaseClass} /></div>
            <div><label className={labelBaseClass}>Phone</label><input type="text" value={profileForm.phone} onChange={(e) => setProfileForm((f) => ({ ...f, phone: e.target.value }))} className={inputBaseClass} /></div>
          </div>
          <button type="submit" disabled={saving} className={primaryButtonClass}>Save Profile</button>
        </form>
      </section>

      {/* Workspace Settings & Theme */}
      <section className="bg-white dark:bg-[#14211b] border border-[#e3ddd0] dark:border-[#24342c] rounded-xl p-6">
        <h2 className="text-base font-semibold text-[#122c20] dark:text-[#ecebe6] mb-4">Company &amp; Appearance</h2>
        <form onSubmit={handleSaveSettings} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div><label className={labelBaseClass}>Organization Name</label><input type="text" value={appForm.companyName} onChange={(e) => setAppForm((f) => ({ ...f, companyName: e.target.value }))} className={inputBaseClass} /></div>
            <div><label className={labelBaseClass}>Domain</label><input type="text" value={appForm.companyDomain} onChange={(e) => setAppForm((f) => ({ ...f, companyDomain: e.target.value }))} className={inputBaseClass} /></div>
            <div className="sm:col-span-2"><label className={labelBaseClass}>Business Address</label><input type="text" value={appForm.companyAddress} onChange={(e) => setAppForm((f) => ({ ...f, companyAddress: e.target.value }))} className={inputBaseClass} /></div>
            <div>
              <label className={labelBaseClass}>Currency</label>
              <select value={appForm.currency} onChange={(e) => setAppForm((f) => ({ ...f, currency: e.target.value }))} className={inputBaseClass}>
                {['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'INR'].map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className={labelBaseClass}>Default Lead Source</label>
              <select value={appForm.defaultLeadSource} onChange={(e) => setAppForm((f) => ({ ...f, defaultLeadSource: e.target.value as LeadSource }))} className={inputBaseClass}>
                {['Website', 'Referral', 'Cold Outreach', 'LinkedIn', 'Conference', 'Partner'].map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className={labelBaseClass}>Theme Preference</label>
              <select
                value={appForm.theme}
                onChange={(e) => {
                  const next = e.target.value as ThemePreference;
                  setAppForm((f) => ({ ...f, theme: next }));
                  applyTheme(next);
                }}
                className={inputBaseClass}
              >
                <option value="ivory">Warm Ivory (Light)</option>
                <option value="forest-dark">Forest Slate (Dark)</option>
              </select>
            </div>
            <div>
              <label className={labelBaseClass}>Follow-Up Reminder Lead Days</label>
              <input type="number" min={1} max={30} value={appForm.followUpReminderDays} onChange={(e) => setAppForm((f) => ({ ...f, followUpReminderDays: Number(e.target.value) }))} className={`${inputBaseClass} font-[var(--font-mono)] tabular-nums`} />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input type="checkbox" checked={appForm.weeklyDigestEmail} onChange={(e) => setAppForm((f) => ({ ...f, weeklyDigestEmail: e.target.checked }))} className="accent-[#183a2b]" />
            <span>Enable weekly pipeline summary preference</span>
          </label>
          <button type="submit" disabled={saving} className={primaryButtonClass}>Save Workspace Preferences</button>
        </form>
      </section>

      {/* Password Update */}
      <section className="bg-white dark:bg-[#14211b] border border-[#e3ddd0] dark:border-[#24342c] rounded-xl p-6">
        <h2 className="text-base font-semibold text-[#122c20] dark:text-[#ecebe6] mb-4">Change Password</h2>
        <form onSubmit={handleChangePassword} className="grid sm:grid-cols-3 gap-4">
          <div><label className={labelBaseClass}>Current Password</label><input type="password" value={passwordForm.currentPassword} onChange={(e) => setPasswordForm((f) => ({ ...f, currentPassword: e.target.value }))} className={inputBaseClass} /></div>
          <div><label className={labelBaseClass}>New Password</label><input type="password" value={passwordForm.newPassword} onChange={(e) => setPasswordForm((f) => ({ ...f, newPassword: e.target.value }))} className={inputBaseClass} /></div>
          <div><label className={labelBaseClass}>Confirm New</label><input type="password" value={passwordForm.confirmPassword} onChange={(e) => setPasswordForm((f) => ({ ...f, confirmPassword: e.target.value }))} className={inputBaseClass} /></div>
          <div className="sm:col-span-3">
            <button type="submit" disabled={saving} className={secondaryButtonClass}>Update Password</button>
          </div>
        </form>
      </section>

      {/* Data Import & Export */}
      <section className="bg-white dark:bg-[#14211b] border border-[#e3ddd0] dark:border-[#24342c] rounded-xl p-6 space-y-5">
        <div>
          <h2 className="text-base font-semibold text-[#122c20] dark:text-[#ecebe6]">Data Import &amp; Export</h2>
          <p className="mt-1 text-xs text-[#5f6661] dark:text-[#9eb0a5]">All records persist safely as structured JSON files on the server under <code className="font-[var(--font-mono)]">data/</code>.</p>
        </div>

        <div className="flex flex-wrap gap-2">
          {(['leads', 'contacts', 'companies', 'deals', 'activities', 'tasks'] as const).map((entity) => (
            <button
              key={entity}
              type="button"
              onClick={() => downloadExport(entity, 'csv').catch((e) => notify(e.message, 'error'))}
              className={secondaryButtonClass}
            >
              <Download className="w-3.5 h-3.5" />
              <span className="capitalize">{entity} CSV</span>
            </button>
          ))}
          <button
            type="button"
            onClick={() => downloadExport('full-backup', 'json').catch((e) => notify(e.message, 'error'))}
            className={primaryButtonClass}
          >
            <Download className="w-3.5 h-3.5" />
            Full JSON Backup
          </button>
        </div>

        <div className="pt-5 border-t border-[#ece7dc] dark:border-[#24342c] flex flex-col sm:flex-row sm:items-end gap-3">
          <div>
            <label className={labelBaseClass}>Import Into</label>
            <select value={importEntity} onChange={(e) => setImportEntity(e.target.value as 'leads' | 'contacts' | 'companies')} className={`${inputBaseClass} sm:w-44`}>
              <option value="leads">Leads</option>
              <option value="contacts">Contacts</option>
              <option value="companies">Companies</option>
            </select>
          </div>
          <div>
            <label className={labelBaseClass}>Format</label>
            <select value={importFormat} onChange={(e) => setImportFormat(e.target.value as 'csv' | 'json')} className={`${inputBaseClass} sm:w-32`}>
              <option value="csv">CSV</option>
              <option value="json">JSON</option>
            </select>
          </div>
          <label className={`${secondaryButtonClass} relative overflow-hidden`}>
            <Upload className="w-4 h-4" />
            {importBusy ? 'Importing...' : 'Choose File'}
            <input type="file" accept=".csv,.json,text/csv,application/json" onChange={handleFileImport} disabled={importBusy} className="sr-only" />
          </label>
        </div>
      </section>
    </div>
  );
}

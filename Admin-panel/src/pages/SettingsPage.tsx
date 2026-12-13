import { useEffect, useState } from 'react';
import { KeyRound, Mail, MapPin, Phone, Save, Store, MessageCircle } from 'lucide-react';
import { api, apiUrl } from '../lib/api';
import type { Settings } from '../lib/types';
import { Banner, Button, Card, Field, Input, Spinner, Textarea } from '../components/ui';

export function SettingsPage() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [saved, setSaved] = useState<Settings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordNotice, setPasswordNotice] = useState('');

  useEffect(() => {
    let cancelled = false;
    api
      .getSettings()
      .then((data) => {
        if (cancelled) return;
        setSettings(data);
        setSaved(data);
      })
      .catch((err: unknown) =>
        setError(err instanceof Error ? err.message : 'Settings load nahi hui.'),
      )
      .finally(() => setLoading(false));
    return () => {
      cancelled = true;
    };
  }, []);

  const dirty = Boolean(settings && JSON.stringify(settings) !== JSON.stringify(saved));

  function update<K extends keyof Settings>(key: K, value: Settings[K]) {
    setSettings((prev) => (prev ? { ...prev, [key]: value } : prev));
  }

  async function save() {
    if (!settings) return;
    setSaving(true);
    setError('');
    try {
      const result = await api.saveSettings(settings);
      setSettings(result.settings);
      setSaved(result.settings);
      setNotice('Settings save ho gayi.');
      window.setTimeout(() => setNotice(''), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save nahi hua.');
    } finally {
      setSaving(false);
    }
  }

  async function changePassword() {
    setPasswordError('');
    setPasswordNotice('');
    if (newPassword.length < 6) {
      setPasswordError('Naya password kam se kam 6 characters ka hona chahiye.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('Confirm password match nahi kar raha.');
      return;
    }
    setPasswordBusy(true);
    try {
      await api.changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordNotice('Password badal gaya. Agli baar naye password se login karein.');
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : 'Password change nahi hua.');
    } finally {
      setPasswordBusy(false);
    }
  }

  if (loading) return <Spinner label="Settings load ho rahi hain…" />;

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-semibold text-[#C83226] mb-1">Configuration</p>
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold">Settings</h1>
        <p className="text-sm text-[#5C5650] mt-1">Restaurant details aur admin password.</p>
      </div>

      {error && <Banner type="error">{error}</Banner>}
      {notice && <Banner type="success">{notice}</Banner>}

      {settings && (
        <Card className="p-4 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#C83226]/10 text-[#C83226] flex items-center justify-center">
              <Store className="w-4.5 h-4.5" />
            </span>
            <div>
              <h2 className="font-serif text-lg font-semibold leading-tight">Restaurant details</h2>
              <p className="text-[11px] text-[#5C5650]">Website aur booking messages mein use hoti hain.</p>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Restaurant name">
              <Input
                value={settings.restaurantName}
                onChange={(event) => update('restaurantName', event.target.value)}
              />
            </Field>
            <Field label="Phone">
              <div className="relative">
                <Phone className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#5C5650]" />
                <Input
                  value={settings.phone}
                  onChange={(event) => update('phone', event.target.value)}
                  className="pl-8"
                  inputMode="tel"
                />
              </div>
            </Field>
            <Field label="WhatsApp number" hint="Country code ke saath, bina + ke (e.g. 919110967991).">
              <div className="relative">
                <MessageCircle className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#5C5650]" />
                <Input
                  value={settings.whatsappNumber}
                  onChange={(event) => update('whatsappNumber', event.target.value)}
                  className="pl-8"
                  inputMode="tel"
                />
              </div>
            </Field>
            <Field label="Email" hint="Abhi sirf future booking notifications ke liye rakha gaya hai.">
              <div className="relative">
                <Mail className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#5C5650]" />
                <Input
                  type="email"
                  value={settings.email}
                  onChange={(event) => update('email', event.target.value)}
                  className="pl-8"
                  placeholder="restaurant@email.com"
                />
              </div>
            </Field>
            <Field label="Google Review link" hint="Google Business Profile se review link copy karke paste karein.">
              <Input
                value={settings.googleReviewUrl}
                onChange={(event) => update('googleReviewUrl', event.target.value)}
                inputMode="url"
              />
            </Field>
            <Field label="Menu PDF path" hint="Frontend public folder ke andar ka path.">
              <Input
                value={settings.menuPdfUrl}
                onChange={(event) => update('menuPdfUrl', event.target.value)}
              />
            </Field>
          </div>

          <Field label="Address">
            <div className="relative">
              <MapPin className="w-3.5 h-3.5 absolute left-3 top-3 text-[#5C5650]" />
              <Textarea
                value={settings.address}
                onChange={(event) => update('address', event.target.value)}
                className="pl-8 min-h-[64px]"
              />
            </div>
          </Field>

          <div className="flex items-center justify-between gap-3 pt-1">
            <p className="text-[11px] text-[#5C5650] break-all">
              API: <span className="font-mono">{apiUrl('')}</span>
            </p>
            <Button onClick={() => void save()} disabled={!dirty} loading={saving}>
              <Save className="w-4 h-4" />
              Save
            </Button>
          </div>
        </Card>
      )}

      <Card className="p-4 sm:p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl bg-[#D99B26]/15 text-[#8A5E05] flex items-center justify-center">
            <KeyRound className="w-4.5 h-4.5" />
          </span>
          <div>
            <h2 className="font-serif text-lg font-semibold leading-tight">Change password</h2>
            <p className="text-[11px] text-[#5C5650]">Default password turant badal dein.</p>
          </div>
        </div>

        {passwordError && <Banner type="error">{passwordError}</Banner>}
        {passwordNotice && <Banner type="success">{passwordNotice}</Banner>}

        <div className="grid sm:grid-cols-3 gap-4">
          <Field label="Current password">
            <Input
              type="password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              autoComplete="current-password"
            />
          </Field>
          <Field label="New password">
            <Input
              type="password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              autoComplete="new-password"
            />
          </Field>
          <Field label="Confirm new password">
            <Input
              type="password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              autoComplete="new-password"
            />
          </Field>
        </div>

        <div className="flex justify-end">
          <Button
            variant="secondary"
            onClick={() => void changePassword()}
            loading={passwordBusy}
            disabled={!currentPassword || !newPassword || !confirmPassword}
          >
            Update password
          </Button>
        </div>
      </Card>
    </div>
  );
}

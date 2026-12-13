import { useState } from 'react';
import { KeyRound, Lock } from 'lucide-react';
import { api, setToken } from '../lib/api';
import { Banner, Button, Input } from '../components/ui';

export function Login({ onLoggedIn }: { onLoggedIn: () => void }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!password) return;
    setLoading(true);
    setError('');
    try {
      const { token } = await api.login(password);
      setToken(token);
      onLoggedIn();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-10 bg-[#161412] relative overflow-hidden">
      {/* warm ambience */}
      <div aria-hidden="true" className="absolute -top-32 -right-24 w-96 h-96 rounded-full bg-[#C83226]/20 blur-3xl" />
      <div aria-hidden="true" className="absolute -bottom-32 -left-24 w-96 h-96 rounded-full bg-[#D99B26]/15 blur-3xl" />

      <div className="relative w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="mx-auto w-16 h-16 rounded-full bg-[#0E0A0B] ring-1 ring-[#D4A853]/70 flex items-center justify-center overflow-hidden mb-4">
            <img
              src="/favicon.png"
              alt="Namaste Darbar logo"
              className="w-full h-full object-cover scale-[1.04]"
            />
          </div>
          <p className="text-[11px] font-semibold tracking-[0.25em] text-[#D99B26] uppercase">
            Namaste Darbar
          </p>
          <h1 className="font-serif text-3xl font-semibold text-white mt-1">Admin Panel</h1>
          <p className="text-sm text-white/55 mt-2">Menu, QR links aur bookings manage karein.</p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-3xl p-6 shadow-2xl space-y-4"
        >
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#C83226]/10 text-[#C83226] flex items-center justify-center">
              <Lock className="w-4 h-4" />
            </span>
            <div>
              <p className="text-sm font-semibold text-[#161412]">Owner login</p>
              <p className="text-[11px] text-[#5C5650]">Sirf authorized staff ke liye</p>
            </div>
          </div>

          {error && <Banner type="error">{error}</Banner>}

          <label className="block">
            <span className="block text-xs font-semibold text-[#161412] mb-1.5">Password</span>
            <Input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="••••••••"
              autoFocus
              autoComplete="current-password"
            />
          </label>

          <Button type="submit" loading={loading} className="w-full">
            <KeyRound className="w-4 h-4" />
            Log in
          </Button>

          <p className="text-[11px] leading-relaxed text-[#5C5650] text-center">
            Default password pehli baar setup par diya gaya tha - login ke baad turant badal dein.
          </p>
        </form>

        <p className="mt-6 text-center text-[11px] text-white/35">
          GhostCode Dynamics · Namaste Darbar
        </p>
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import {
  CalendarCheck,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  QrCode,
  Settings,
  ShoppingBag,
  UtensilsCrossed,
} from 'lucide-react';
import { getToken, setToken } from './lib/api';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { MenuManager } from './pages/MenuManager';
import { GalleryManager } from './pages/GalleryManager';
import { QrLinks } from './pages/QrLinks';
import { Bookings } from './pages/Bookings';
import { Orders } from './pages/Orders';
import { SettingsPage } from './pages/SettingsPage';

export type PageId = 'dashboard' | 'orders' | 'menu' | 'gallery' | 'qr' | 'bookings' | 'settings';

const NAV: { id: PageId; label: string; short: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', short: 'Home', icon: LayoutDashboard },
  { id: 'orders', label: 'Orders', short: 'Orders', icon: ShoppingBag },
  { id: 'menu', label: 'Menu Manager', short: 'Menu', icon: UtensilsCrossed },
  { id: 'gallery', label: 'Gallery Photos', short: 'Photos', icon: ImageIcon },
  { id: 'qr', label: 'QR & Links', short: 'QR', icon: QrCode },
  { id: 'bookings', label: 'Bookings', short: 'Bookings', icon: CalendarCheck },
  { id: 'settings', label: 'Settings', short: 'Settings', icon: Settings },
];

export default function App() {
  const [loggedIn, setLoggedIn] = useState(() => Boolean(getToken()));
  const [page, setPage] = useState<PageId>('dashboard');

  useEffect(() => {
    const onUnauthorized = () => setLoggedIn(false);
    window.addEventListener('nd:unauthorized', onUnauthorized);
    return () => window.removeEventListener('nd:unauthorized', onUnauthorized);
  }, []);

  function logout() {
    setToken('');
    setLoggedIn(false);
    setPage('dashboard');
  }

  if (!loggedIn) return <Login onLoggedIn={() => setLoggedIn(true)} />;

  const current = NAV.find((entry) => entry.id === page)!;

  return (
    <div className="min-h-screen bg-[#FAFAF8] text-[#161412] flex flex-col lg:flex-row overflow-x-clip">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex w-64 xl:w-72 shrink-0 flex-col bg-[#161412] text-white min-h-screen sticky top-0 max-h-screen">
        <div className="px-6 py-6 flex items-center gap-3 border-b border-white/10">
          <span className="w-11 h-11 rounded-full bg-[#0E0A0B] ring-1 ring-[#D4A853]/70 overflow-hidden shrink-0">
            <img src="/favicon.png" alt="" className="w-full h-full object-cover scale-[1.04]" />
          </span>
          <div className="min-w-0">
            <p className="font-serif text-lg font-semibold leading-tight truncate">Namaste Darbar</p>
            <p className="text-[10px] tracking-[0.2em] uppercase text-[#D99B26]">Admin Panel</p>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1" aria-label="Admin sections">
          {NAV.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setPage(id)}
              aria-current={page === id ? 'page' : undefined}
              className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                page === id
                  ? 'bg-[#C83226] text-white'
                  : 'text-white/65 hover:text-white hover:bg-white/[0.07]'
              }`}
            >
              <Icon className="w-4.5 h-4.5" />
              {label}
            </button>
          ))}
        </nav>

        <div className="px-3 py-4 border-t border-white/10">
          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-medium text-white/65 hover:text-white hover:bg-white/[0.07] transition-colors cursor-pointer"
          >
            <LogOut className="w-4.5 h-4.5" />
            Log out
          </button>
          <p className="mt-3 px-3 text-[10px] text-white/30">GhostCode Dynamics · v1.0</p>
        </div>
      </aside>

      {/* Mobile header */}
      <header className="lg:hidden sticky top-0 z-30 bg-[#161412] text-white px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-9 h-9 rounded-full bg-[#0E0A0B] ring-1 ring-[#D4A853]/70 overflow-hidden shrink-0">
            <img src="/favicon.png" alt="" className="w-full h-full object-cover scale-[1.04]" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold leading-tight truncate">{current.label}</p>
            <p className="text-[9px] tracking-[0.18em] uppercase text-[#D99B26]">Namaste Darbar</p>
          </div>
        </div>
        <button
          type="button"
          onClick={logout}
          aria-label="Log out"
          className="w-9 h-9 inline-flex items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </header>

      {/* Content */}
      <main className="flex-1 min-w-0 pb-24 lg:pb-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 lg:py-8 min-w-0">
          {page === 'dashboard' && <Dashboard onNavigate={setPage} />}
          {page === 'orders' && <Orders />}
          {page === 'menu' && <MenuManager />}
          {page === 'gallery' && <GalleryManager />}
          {page === 'qr' && <QrLinks />}
          {page === 'bookings' && <Bookings />}
          {page === 'settings' && <SettingsPage />}
        </div>
      </main>

      {/* Mobile bottom nav */}
      <nav
        aria-label="Admin sections"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-black/[0.08] safe-bottom"
      >
        <div className="flex overflow-x-auto no-scrollbar">
          {NAV.map(({ id, short, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setPage(id)}
              aria-current={page === id ? 'page' : undefined}
              className={`flex-1 min-w-[54px] flex flex-col items-center gap-1 py-2.5 min-h-[56px] text-[10px] font-semibold transition-colors cursor-pointer ${
                page === id ? 'text-[#C83226]' : 'text-[#5C5650]'
              }`}
            >
              <span
                className={`w-8 h-6 rounded-full flex items-center justify-center transition-colors ${
                  page === id ? 'bg-[#C83226]/10' : ''
                }`}
              >
                <Icon className="w-[17px] h-[17px]" />
              </span>
              {short}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}

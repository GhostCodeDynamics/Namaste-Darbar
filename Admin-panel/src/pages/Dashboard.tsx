import { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  CalendarCheck,
  ChevronRight,
  QrCode,
  RefreshCw,
  ScanLine,
  Soup,
  UtensilsCrossed,
} from 'lucide-react';
import type { PageId } from '../App';
import { api } from '../lib/api';
import { formatDateTime } from '../lib/format';
import type { Booking, Overview } from '../lib/types';
import { Banner, Button, Card, Spinner, StatusBadge } from '../components/ui';

export function Dashboard({ onNavigate }: { onNavigate: (page: PageId) => void }) {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [recentBookings, setRecentBookings] = useState<Booking[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [ov, bookings] = await Promise.all([api.overview(), api.getBookings()]);
      setOverview(ov);
      setRecentBookings(bookings.bookings.slice(0, 4));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const totalScans = overview?.links.reduce((sum, link) => sum + link.scans, 0) ?? 0;

  const stats = [
    {
      label: 'Menu items',
      value: overview?.items ?? '—',
      hint: `${overview?.categories ?? '—'} categories`,
      icon: UtensilsCrossed,
      page: 'menu' as PageId,
    },
    {
      label: 'New bookings',
      value: overview?.bookingsByStatus.new ?? '—',
      hint: `${overview?.bookings ?? 0} total`,
      icon: CalendarCheck,
      page: 'bookings' as PageId,
    },
    {
      label: 'QR scans',
      value: totalScans,
      hint: `${overview?.links.length ?? 0} active QR codes`,
      icon: ScanLine,
      page: 'qr' as PageId,
    },
    {
      label: 'Menu updated',
      value: '',
      hint: formatDateTime(overview?.menuUpdatedAt),
      icon: RefreshCw,
      page: 'menu' as PageId,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-[#C83226] mb-1">Namaste Darbar · Admin</p>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold">Dashboard</h1>
          <p className="text-sm text-[#5C5650] mt-1">
            Aaj ka menu, QR codes aur bookings ka overview.
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={() => void load()} loading={loading}>
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh
        </Button>
      </div>

      {error && <Banner type="error">{error}</Banner>}

      {loading && !overview ? (
        <Spinner label="Dashboard load ho raha hai…" />
      ) : (
        <>
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
            {stats.map(({ label, value, hint, icon: Icon, page }) => (
              <button
                key={label}
                type="button"
                onClick={() => onNavigate(page)}
                className="text-left bg-white rounded-2xl border border-black/[0.07] p-4 sm:p-5 shadow-[0_2px_10px_rgba(22,20,18,0.03)] hover:border-[#C83226]/40 hover:shadow-md transition-all cursor-pointer"
              >
                <span className="w-9 h-9 rounded-xl bg-[#F4F2EE] text-[#C83226] flex items-center justify-center mb-3">
                  <Icon className="w-4.5 h-4.5" />
                </span>
                {value !== '' && (
                  <p className="font-serif text-2xl sm:text-3xl font-semibold leading-none">{value}</p>
                )}
                <p className={`text-xs font-semibold text-[#161412] ${value !== '' ? 'mt-1.5' : ''}`}>
                  {label}
                </p>
                <p className="text-[11px] text-[#5C5650] mt-0.5 truncate">{hint}</p>
              </button>
            ))}
          </div>

          <div className="grid lg:grid-cols-2 gap-4 sm:gap-6">
            {/* QR links */}
            <Card className="p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-2.5">
                  <span className="w-9 h-9 rounded-xl bg-[#D99B26]/15 text-[#8A5E05] flex items-center justify-center">
                    <QrCode className="w-4.5 h-4.5" />
                  </span>
                  <div>
                    <h2 className="font-serif text-lg font-semibold leading-tight">QR &amp; Links</h2>
                    <p className="text-[11px] text-[#5C5650]">QR kabhi nahi badalta - link badal sakta hai</p>
                  </div>
                </div>
                <Button variant="ghost" size="sm" onClick={() => onNavigate('qr')}>
                  Manage <ChevronRight className="w-3.5 h-3.5" />
                </Button>
              </div>

              <ul className="space-y-2.5">
                {(overview?.links || []).map((link) => (
                  <li
                    key={link.slug}
                    className="flex items-center gap-3 p-2.5 rounded-xl bg-[#FAFAF8] border border-black/[0.05]"
                  >
                    <img
                      src={`${import.meta.env.VITE_API_URL || 'http://localhost:4000'}/api/qr/${link.slug}?size=128`}
                      alt={`QR code for ${link.label}`}
                      className="w-10 h-10 rounded-md bg-white p-0.5 border border-black/[0.06]"
                      loading="lazy"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold truncate">{link.label}</p>
                      <p className="text-[11px] text-[#5C5650] truncate">{link.target}</p>
                    </div>
                    <span className="text-[10px] font-semibold text-[#5C5650] bg-white border border-black/[0.07] rounded-md px-1.5 py-0.5 tabular-nums shrink-0">
                      {link.scans} scans
                    </span>
                  </li>
                ))}
              </ul>
            </Card>

            {/* Recent bookings */}
            <Card className="p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-2.5">
                  <span className="w-9 h-9 rounded-xl bg-[#C83226]/10 text-[#C83226] flex items-center justify-center">
                    <CalendarCheck className="w-4.5 h-4.5" />
                  </span>
                  <div>
                    <h2 className="font-serif text-lg font-semibold leading-tight">Recent Bookings</h2>
                    <p className="text-[11px] text-[#5C5650]">Website se aayi latest requests</p>
                  </div>
                </div>
                <Button variant="ghost" size="sm" onClick={() => onNavigate('bookings')}>
                  All <ChevronRight className="w-3.5 h-3.5" />
                </Button>
              </div>

              {recentBookings.length === 0 ? (
                <div className="py-8 text-center">
                  <Soup className="w-6 h-6 mx-auto text-[#5C5650]/50" />
                  <p className="mt-2 text-sm text-[#5C5650]">Abhi koi booking nahi aayi hai.</p>
                </div>
              ) : (
                <ul className="space-y-2.5">
                  {recentBookings.map((booking) => (
                    <li
                      key={booking.id}
                      className="flex items-center gap-3 p-2.5 rounded-xl bg-[#FAFAF8] border border-black/[0.05]"
                    >
                      <span className="w-9 h-9 rounded-full bg-white border border-black/[0.07] flex items-center justify-center font-serif text-sm font-semibold text-[#C83226] shrink-0">
                        {booking.name.charAt(0).toUpperCase()}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold truncate">{booking.name}</p>
                        <p className="text-[11px] text-[#5C5650] truncate">
                          {booking.date} · {booking.time} ·{' '}
                          {/guest|group/i.test(booking.guests)
                            ? booking.guests
                            : `${booking.guests} guests`}
                        </p>
                      </div>
                      <StatusBadge status={booking.status} />
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>

          <Card className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-3 justify-between bg-gradient-to-r from-[#161412] to-[#3a201c] text-white border-0">
            <div>
              <p className="font-serif text-lg font-semibold">Menu ya prices badalne hain?</p>
              <p className="text-xs text-white/60 mt-0.5">
                Admin panel se edit karein - website turant update ho jayegi.
              </p>
            </div>
            <Button
              variant="danger"
              size="sm"
              onClick={() => onNavigate('menu')}
              className="self-start sm:self-auto shrink-0"
            >
              Open Menu Manager <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </Card>
        </>
      )}
    </div>
  );
}

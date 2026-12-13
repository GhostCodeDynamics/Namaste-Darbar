import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CalendarCheck,
  CalendarX,
  MessageCircle,
  Phone,
  RefreshCw,
  Trash2,
  Users,
} from 'lucide-react';
import { api } from '../lib/api';
import { formatDate, formatDateTime, waNumber } from '../lib/format';
import type { Booking, BookingStatus } from '../lib/types';
import { Banner, Button, Card, ConfirmDialog, EmptyState, Spinner, StatusBadge } from '../components/ui';

const FILTERS: { id: BookingStatus | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'new', label: 'New' },
  { id: 'confirmed', label: 'Confirmed' },
  { id: 'seated', label: 'Seated' },
  { id: 'cancelled', label: 'Cancelled' },
];

const NEXT_ACTIONS: Record<BookingStatus, { status: BookingStatus; label: string; variant: 'success' | 'secondary' | 'danger' }[]> = {
  new: [
    { status: 'confirmed', label: 'Confirm', variant: 'success' },
    { status: 'cancelled', label: 'Cancel', variant: 'danger' },
  ],
  confirmed: [
    { status: 'seated', label: 'Mark seated', variant: 'secondary' },
    { status: 'cancelled', label: 'Cancel', variant: 'danger' },
  ],
  seated: [{ status: 'cancelled', label: 'Cancel', variant: 'danger' }],
  cancelled: [{ status: 'new', label: 'Reopen', variant: 'secondary' }],
};

function formatGuestsLabel(guests: string): string {
  const clean = guests.trim();
  return /guest|group/i.test(clean) ? clean : `${clean} guests`;
}

function confirmMessage(booking: Booking) {
  return [
    `Namaste ${booking.name} ji! 🙏`,
    '',
    `Aapki table booking Namaste Darbar, Tarapur par confirm ho gayi hai:`,
    `📅 ${formatDate(booking.date)}`,
    `🕐 ${booking.time}`,
    `👥 ${formatGuestsLabel(booking.guests)}`,
    booking.notes ? `📝 ${booking.notes}` : '',
    '',
    'Thoda late hone par isi number par batayein. Milte hain! 🍽️',
  ]
    .filter(Boolean)
    .join('\n');
}

export function Bookings() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [filter, setFilter] = useState<BookingStatus | 'all'>('all');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [deleteId, setDeleteId] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { bookings: data } = await api.getBookings();
      setBookings(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Bookings load nahi ho paayi.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const counts = useMemo(() => {
    const base: Record<string, number> = { all: bookings.length };
    for (const booking of bookings) base[booking.status] = (base[booking.status] || 0) + 1;
    return base;
  }, [bookings]);

  const visible = useMemo(
    () => (filter === 'all' ? bookings : bookings.filter((booking) => booking.status === filter)),
    [bookings, filter],
  );

  async function changeStatus(booking: Booking, status: BookingStatus) {
    setBusyId(booking.id);
    setError('');
    try {
      const { booking: updated } = await api.updateBooking(booking.id, status);
      setBookings((prev) => prev.map((entry) => (entry.id === updated.id ? updated : entry)));
      setNotice(`Booking "${status}" ho gayi.`);
      window.setTimeout(() => setNotice(''), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Status update nahi hua.');
    } finally {
      setBusyId('');
    }
  }

  async function removeBooking() {
    if (!deleteId) return;
    try {
      await api.deleteBooking(deleteId);
      setBookings((prev) => prev.filter((booking) => booking.id !== deleteId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete nahi hua.');
    } finally {
      setDeleteId('');
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-[#C83226] mb-1">Table Reservations</p>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold">Bookings</h1>
          <p className="text-sm text-[#5C5650] mt-1">
            Website se aayi bookings - WhatsApp par confirm karein.
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={() => void load()} loading={loading}>
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh
        </Button>
      </div>

      {error && <Banner type="error">{error}</Banner>}
      {notice && <Banner type="success">{notice}</Banner>}

      <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {FILTERS.map((entry) => {
          const active = filter === entry.id;
          return (
            <button
              key={entry.id}
              type="button"
              onClick={() => setFilter(entry.id)}
              className={`shrink-0 inline-flex items-center gap-1.5 min-h-[36px] px-3.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                active
                  ? 'bg-[#161412] text-white'
                  : 'bg-white text-[#5C5650] border border-black/[0.08] hover:bg-[#F4F2EE]'
              }`}
            >
              {entry.label}
              <span
                className={`text-[10px] rounded-full px-1.5 py-0.5 tabular-nums ${
                  active ? 'bg-white/20' : 'bg-[#F4F2EE]'
                }`}
              >
                {counts[entry.id] ?? 0}
              </span>
            </button>
          );
        })}
      </div>

      {loading && bookings.length === 0 ? (
        <Spinner label="Bookings load ho rahi hain…" />
      ) : visible.length === 0 ? (
        <Card>
          <EmptyState
            icon={<CalendarX className="w-5 h-5" />}
            title="Koi booking nahi"
            message={
              filter === 'all'
                ? 'Website se booking aane par yahan turant dikhegi.'
                : 'Is filter mein koi booking nahi hai.'
            }
          />
        </Card>
      ) : (
        <ul className="space-y-3">
          {visible.map((booking) => (
            <li key={booking.id}>
              <Card className="p-4 sm:p-5">
                <div className="flex flex-wrap items-start gap-3">
                  <span className="w-11 h-11 rounded-full bg-[#C83226]/10 text-[#C83226] font-serif text-lg font-semibold flex items-center justify-center shrink-0">
                    {booking.name.charAt(0).toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-sm sm:text-base">{booking.name}</p>
                      <StatusBadge status={booking.status} />
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-xs text-[#5C5650]">
                      <span className="inline-flex items-center gap-1">
                        <CalendarCheck className="w-3.5 h-3.5" />
                        {formatDate(booking.date)} · {booking.time}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="w-3.5 h-3.5" />
                        {formatGuestsLabel(booking.guests)}
                      </span>
                      <span className="tabular-nums">{booking.phone}</span>
                    </div>
                    {booking.notes && (
                      <p className="mt-2 text-xs text-[#161412] bg-[#FAFAF8] border border-black/[0.05] rounded-lg px-2.5 py-1.5">
                        {booking.notes}
                      </p>
                    )}
                    <p className="mt-1.5 text-[10px] text-[#5C5650]/80">
                      Received {formatDateTime(booking.createdAt)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDeleteId(booking.id)}
                    aria-label={`Delete booking of ${booking.name}`}
                    className="w-8 h-8 rounded-lg hover:bg-[#C83226]/10 text-[#C83226] flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="mt-3 pt-3 border-t border-black/[0.05] flex flex-wrap items-center gap-1.5">
                  {NEXT_ACTIONS[booking.status].map((action) => (
                    <Button
                      key={action.status}
                      size="sm"
                      variant={action.variant}
                      loading={busyId === booking.id}
                      onClick={() => void changeStatus(booking, action.status)}
                    >
                      {action.label}
                    </Button>
                  ))}

                  <a
                    href={`https://wa.me/${waNumber(booking.phone)}?text=${encodeURIComponent(confirmMessage(booking))}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 min-h-[34px] px-3 text-xs font-semibold text-[#157347] bg-[#157347]/10 hover:bg-[#157347] hover:text-white rounded-xl transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    WhatsApp
                  </a>
                  <a
                    href={`tel:${booking.phone.replace(/\s/g, '')}`}
                    className="inline-flex items-center gap-1.5 min-h-[34px] px-3 text-xs font-semibold text-[#161412] bg-[#F4F2EE] hover:bg-[#161412] hover:text-white rounded-xl transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    Call
                  </a>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={Boolean(deleteId)}
        title="Booking delete karein?"
        message="Ye booking hamesha ke liye delete ho jayegi."
        onCancel={() => setDeleteId('')}
        onConfirm={() => void removeBooking()}
      />
    </div>
  );
}

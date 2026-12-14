import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CalendarClock,
  MapPin,
  MessageCircle,
  Phone,
  RefreshCw,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { api } from '../lib/api';
import { formatDate, formatDateTime, waNumber } from '../lib/format';
import type { FoodOrder, OrderStatus, OrderType } from '../lib/types';
import { Banner, Button, Card, ConfirmDialog, EmptyState, Spinner, StatusBadge } from '../components/ui';

const FILTERS: { id: OrderStatus | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'new', label: 'New' },
  { id: 'preparing', label: 'Preparing' },
  { id: 'ready', label: 'Ready' },
  { id: 'completed', label: 'Completed' },
  { id: 'cancelled', label: 'Cancelled' },
];

const ORDER_TYPE_LABEL: Record<OrderType, string> = {
  'dine-in': 'Dine-In',
  takeaway: 'Takeaway',
  delivery: 'Home Delivery',
};

const NEXT_ACTIONS: Record<
  OrderStatus,
  { status: OrderStatus; label: string; variant: 'success' | 'secondary' | 'danger' | 'primary' }[]
> = {
  new: [
    { status: 'preparing', label: 'Accept & Prepare', variant: 'primary' },
    { status: 'cancelled', label: 'Cancel', variant: 'danger' },
  ],
  preparing: [
    { status: 'ready', label: 'Mark Ready', variant: 'success' },
    { status: 'cancelled', label: 'Cancel', variant: 'danger' },
  ],
  ready: [
    { status: 'completed', label: 'Complete', variant: 'success' },
    { status: 'cancelled', label: 'Cancel', variant: 'danger' },
  ],
  completed: [],
  cancelled: [{ status: 'new', label: 'Reopen', variant: 'secondary' }],
};

function orderConfirmMessage(order: FoodOrder) {
  const lines = [
    `Namaste ${order.customerName} ji! 🙏`,
    '',
    `Aapka order (${order.id}) Namaste Darbar par receive ho gaya hai:`,
    ...order.items.map(
      (it) =>
        `• ${it.quantity}x ${it.name}${it.variant ? ` (${it.variant})` : ''} — ${
          it.lineTotal > 0 ? `₹${it.lineTotal}` : it.priceLabel
        }`,
    ),
    '',
    `Total: ₹${order.totalAmount}`,
    `Type: ${ORDER_TYPE_LABEL[order.orderType]}${order.tableOrAddress ? ` (${order.tableOrAddress})` : ''}`,
    `Date & Time: ${formatDate(order.date)} · ${order.time}`,
  ];
  if (order.specialRequest) lines.push(`Note: ${order.specialRequest}`);
  lines.push('', 'Dhanyavaad! Jaldi taiyar ho raha hai. 🍽️');
  return lines.join('\n');
}

export function Orders() {
  const [orders, setOrders] = useState<FoodOrder[]>([]);
  const [filter, setFilter] = useState<OrderStatus | 'all'>('all');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [deleteId, setDeleteId] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { orders: data } = await api.getOrders();
      setOrders(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Orders load nahi ho paaye.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const counts = useMemo(() => {
    const base: Record<string, number> = { all: orders.length };
    for (const order of orders) base[order.status] = (base[order.status] || 0) + 1;
    return base;
  }, [orders]);

  const visible = useMemo(
    () => (filter === 'all' ? orders : orders.filter((order) => order.status === filter)),
    [orders, filter],
  );

  async function changeStatus(order: FoodOrder, status: OrderStatus) {
    setBusyId(order.id);
    setError('');
    try {
      const { order: updated } = await api.updateOrder(order.id, status);
      setOrders((prev) => prev.map((entry) => (entry.id === updated.id ? updated : entry)));
      setNotice(`Order "${status}" mark ho gaya.`);
      window.setTimeout(() => setNotice(''), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Order status update nahi hua.');
    } finally {
      setBusyId('');
    }
  }

  async function removeOrder() {
    if (!deleteId) return;
    try {
      await api.deleteOrder(deleteId);
      setOrders((prev) => prev.filter((order) => order.id !== deleteId));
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
          <p className="text-xs font-semibold text-[#C83226] mb-1">Live Food Orders</p>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold">Orders</h1>
          <p className="text-sm text-[#5C5650] mt-1">
            QR menu aur website se aaye food orders — item, quantity, price aur special request ke saath.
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

      {loading && orders.length === 0 ? (
        <Spinner label="Orders load ho rahe hain…" />
      ) : visible.length === 0 ? (
        <Card>
          <EmptyState
            icon={<ShoppingBag className="w-5 h-5" />}
            title="Koi order nahi"
            message={
              filter === 'all'
                ? 'Digital menu se order aane par yahan turant dikhega.'
                : 'Is filter mein koi order nahi hai.'
            }
          />
        </Card>
      ) : (
        <ul className="space-y-3">
          {visible.map((order) => (
            <li key={order.id}>
              <Card className="p-4 sm:p-5">
                <div className="flex flex-wrap items-start gap-3">
                  <span className="w-11 h-11 rounded-full bg-[#C83226]/10 text-[#C83226] font-serif text-lg font-semibold flex items-center justify-center shrink-0">
                    {order.customerName.charAt(0).toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-sm sm:text-base">{order.customerName}</p>
                      <StatusBadge status={order.status} />
                      <span className="text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-md bg-[#F4F2EE] text-[#161412]">
                        {ORDER_TYPE_LABEL[order.orderType]}
                      </span>
                      <span className="text-[10px] font-mono text-[#5C5650]">{order.id}</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5 text-xs text-[#5C5650]">
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <CalendarClock className="w-3.5 h-3.5" />
                        {formatDate(order.date)} · {order.time}
                      </span>
                      <span className="tabular-nums font-medium text-[#161412]">{order.phone}</span>
                      {order.tableOrAddress && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[#C83226]" />
                          {order.tableOrAddress}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="text-right">
                      <p className="text-sm sm:text-base font-bold text-[#C83226] tabular-nums">
                        ₹{order.totalAmount}
                      </p>
                      <p className="text-[10px] text-[#5C5650] tabular-nums">
                        {order.itemCount} {order.itemCount === 1 ? 'item' : 'items'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDeleteId(order.id)}
                      aria-label={`Delete order ${order.id}`}
                      className="w-8 h-8 rounded-lg hover:bg-[#C83226]/10 text-[#C83226] flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Ordered items breakdown */}
                <div className="mt-3 rounded-xl bg-[#FAFAF8] border border-black/[0.06] overflow-hidden">
                  <ul className="divide-y divide-black/[0.05]">
                    {order.items.map((item, idx) => (
                      <li
                        key={`${item.itemId || item.name}-${idx}`}
                        className="px-3 py-2 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-bold text-[#C83226] tabular-nums mr-1.5">
                            {item.quantity}×
                          </span>
                          <span className="font-semibold text-[#161412]">{item.name}</span>
                          {item.variant && (
                            <span className="ml-1.5 text-[10px] text-[#5C5650] bg-white border border-black/[0.07] px-1.5 py-0.5 rounded">
                              {item.variant}
                            </span>
                          )}
                          <span className="ml-1.5 text-[11px] text-[#5C5650] tabular-nums">
                            ({item.priceLabel})
                          </span>
                        </div>
                        <span className="font-semibold text-[#161412] tabular-nums shrink-0">
                          {item.lineTotal > 0 ? `₹${item.lineTotal}` : item.priceLabel}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                {order.specialRequest && (
                  <p className="mt-2.5 text-xs text-[#161412] bg-[#D99B26]/10 border border-[#D99B26]/30 rounded-lg px-3 py-2">
                    <strong className="font-semibold text-[#8A5E05]">Special Request:</strong>{' '}
                    {order.specialRequest}
                  </p>
                )}

                <p className="mt-2 text-[10px] text-[#5C5650]/80">
                  Received {formatDateTime(order.createdAt)}
                </p>

                <div className="mt-3 pt-3 border-t border-black/[0.05] flex flex-wrap items-center gap-1.5">
                  {NEXT_ACTIONS[order.status].map((action) => (
                    <Button
                      key={action.status}
                      size="sm"
                      variant={action.variant}
                      loading={busyId === order.id}
                      onClick={() => void changeStatus(order, action.status)}
                    >
                      {action.label}
                    </Button>
                  ))}

                  <a
                    href={`https://wa.me/${waNumber(order.phone)}?text=${encodeURIComponent(orderConfirmMessage(order))}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 min-h-[34px] px-3 text-xs font-semibold text-[#157347] bg-[#157347]/10 hover:bg-[#157347] hover:text-white rounded-xl transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    WhatsApp
                  </a>
                  <a
                    href={`tel:${order.phone.replace(/\s/g, '')}`}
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
        title="Order delete karein?"
        message="Ye order hamesha ke liye delete ho jayega."
        onCancel={() => setDeleteId('')}
        onConfirm={() => void removeOrder()}
      />
    </div>
  );
}

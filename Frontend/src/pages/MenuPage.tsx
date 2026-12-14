import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Download,
  Flame,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { BackToTop } from '../components/BackToTop';
import { DietaryMark, PriceTag } from '../components/MenuShared';
import { WhatsAppIcon } from '../components/WhatsAppIcon';
import {
  countItems,
  fetchMenu,
  getDishImage,
  parsePriceVariants,
  type Menu,
  type MenuItem,
  type PriceVariant,
} from '../data/menu';
import { buildWhatsAppUrl, WHATSAPP_MESSAGES } from '../data/restaurant';
import { submitOrder } from '../lib/api';

type DietFilter = 'all' | 'veg' | 'non-veg';
type OrderType = 'dine-in' | 'takeaway' | 'delivery';

const DIET_FILTERS: { id: DietFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'veg', label: 'Veg' },
  { id: 'non-veg', label: 'Non-Veg' },
];

const ORDER_TIME_SLOTS = [
  'ASAP (Now)',
  '11:00 AM',
  '12:00 PM',
  '1:00 PM',
  '2:00 PM',
  '3:00 PM',
  '5:00 PM',
  '6:00 PM',
  '7:00 PM',
  '7:30 PM',
  '8:00 PM',
  '8:30 PM',
  '9:00 PM',
  '9:30 PM',
];

function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

interface ItemWithCategory extends MenuItem {
  categoryId: string;
  categoryName: string;
}

interface CartEntry {
  cartKey: string;
  itemId: string;
  name: string;
  variant: string;
  unitPrice: number;
  priceLabel: string;
  quantity: number;
}

interface SubmittedOrderSummary {
  orderId?: string;
  savedToDashboard: boolean;
  customerName: string;
  phone: string;
  orderType: OrderType;
  tableOrAddress: string;
  date: string;
  time: string;
  specialRequest: string;
  totalAmount: number;
  whatsappUrl: string;
  items: {
    name: string;
    variant: string;
    priceLabel: string;
    quantity: number;
    lineTotal: number;
  }[];
}

export function MenuPage() {
  const [menu, setMenu] = useState<Menu | null>(null);
  const [query, setQuery] = useState('');
  const [diet, setDiet] = useState<DietFilter>('all');
  const [activeCategory, setActiveCategory] = useState('all');

  const [cart, setCart] = useState<Record<string, CartEntry>>({});
  const [pickingItemId, setPickingItemId] = useState<string | null>(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  const today = getTodayIsoDate();
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [orderType, setOrderType] = useState<OrderType>('dine-in');
  const [tableOrAddress, setTableOrAddress] = useState('');
  const [date, setDate] = useState(today);
  const [time, setTime] = useState('ASAP (Now)');
  const [specialRequest, setSpecialRequest] = useState('');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submittedOrder, setSubmittedOrder] = useState<SubmittedOrderSummary | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    document.title = 'Menu · Namaste Darbar';
    fetchMenu(controller.signal).then((data) => {
      if (!controller.signal.aborted) setMenu(data);
    });
    return () => controller.abort();
  }, []);

  const cartEntries = useMemo(() => Object.values(cart), [cart]);
  const totalQty = useMemo(
    () => cartEntries.reduce((sum, entry) => sum + entry.quantity, 0),
    [cartEntries],
  );
  const totalAmount = useMemo(
    () => cartEntries.reduce((sum, entry) => sum + entry.unitPrice * entry.quantity, 0),
    [cartEntries],
  );

  // Lift QrAudio & BackToTop buttons cleanly when cart bar is visible.
  useEffect(() => {
    window.dispatchEvent(new CustomEvent('nd:cart-bar', { detail: { open: totalQty > 0 } }));
    return () => {
      window.dispatchEvent(new CustomEvent('nd:cart-bar', { detail: { open: false } }));
    };
  }, [totalQty]);

  useEffect(() => {
    if (!checkoutOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCheckoutOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [checkoutOpen]);

  const categories = useMemo(
    () => (menu ? menu.categories.filter((c) => c.items.some((i) => i.available)) : []),
    [menu],
  );

  const matches = (item: MenuItem) => {
    if (!item.available) return false;
    const q = query.trim().toLowerCase();
    if (q && !item.name.toLowerCase().includes(q)) return false;
    if (diet === 'veg' && item.dietary !== 'veg') return false;
    if (diet === 'non-veg' && item.dietary === 'veg') return false;
    return true;
  };

  const sections = useMemo(() => {
    if (!menu) return [];
    return menu.categories
      .filter((category) => activeCategory === 'all' || category.id === activeCategory)
      .map((category) => ({ ...category, items: category.items.filter(matches) }))
      .filter((category) => category.items.length > 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [menu, query, diet, activeCategory]);

  const chefPicks = useMemo<ItemWithCategory[]>(() => {
    if (!menu) return [];
    return menu.categories
      .flatMap((category) =>
        category.items
          .filter((item) => item.featured && item.available)
          .map((item) => ({
            ...item,
            categoryId: category.id,
            categoryName: category.name,
          })),
      )
      .slice(0, 8);
  }, [menu]);

  const isFiltering = Boolean(query.trim()) || diet !== 'all' || activeCategory !== 'all';
  const totalShown = sections.reduce((sum, section) => sum + section.items.length, 0);

  function resetFilters() {
    setQuery('');
    setDiet('all');
    setActiveCategory('all');
  }

  function addVariant(item: MenuItem, variant: PriceVariant) {
    const cartKey = `${item.id}::${variant.key}`;
    setCart((prev) => {
      const existing = prev[cartKey];
      return {
        ...prev,
        [cartKey]: {
          cartKey,
          itemId: item.id,
          name: item.name,
          variant: variant.label,
          unitPrice: variant.unitPrice,
          priceLabel: variant.priceLabel,
          quantity: (existing?.quantity || 0) + 1,
        },
      };
    });
    setPickingItemId(null);
  }

  function updateQty(cartKey: string, delta: number) {
    setCart((prev) => {
      const existing = prev[cartKey];
      if (!existing) return prev;
      const nextQty = existing.quantity + delta;
      if (nextQty <= 0) {
        const copy = { ...prev };
        delete copy[cartKey];
        return copy;
      }
      return { ...prev, [cartKey]: { ...existing, quantity: nextQty } };
    });
  }

  function entriesForItem(itemId: string): CartEntry[] {
    return cartEntries.filter((entry) => entry.itemId === itemId);
  }

  function validateOrder(): boolean {
    const next: Record<string, string> = {};
    if (!customerName.trim() || customerName.trim().length < 2) {
      next.customerName = 'Please enter your name.';
    }
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 10) {
      next.phone = 'Please enter a valid 10-digit phone number.';
    }
    if (!date) next.date = 'Please pick a date.';
    if (!time) next.time = 'Please pick a time.';
    if (orderType === 'delivery' && tableOrAddress.trim().length < 4) {
      next.tableOrAddress = 'Please enter your delivery address in Tarapur.';
    }
    setFormErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handlePlaceOrder(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (cartEntries.length === 0 || !validateOrder()) return;

    setSubmitting(true);
    const itemsPayload = cartEntries.map((entry) => ({
      itemId: entry.itemId,
      name: entry.name,
      variant: entry.variant,
      unitPrice: entry.unitPrice,
      priceLabel: entry.priceLabel,
      quantity: entry.quantity,
      lineTotal: entry.unitPrice * entry.quantity,
    }));

    const result = await submitOrder({
      customerName: customerName.trim(),
      phone: phone.trim(),
      orderType,
      tableOrAddress: tableOrAddress.trim(),
      date,
      time,
      specialRequest: specialRequest.trim(),
      items: itemsPayload.map(({ lineTotal: _lt, ...rest }) => rest),
      source: 'menu-page',
    });

    const whatsappUrl = buildWhatsAppUrl(
      WHATSAPP_MESSAGES.foodOrder({
        orderId: result.orderId,
        customerName: customerName.trim(),
        phone: phone.trim(),
        orderType,
        tableOrAddress: tableOrAddress.trim(),
        date,
        time,
        specialRequest: specialRequest.trim(),
        totalAmount,
        items: itemsPayload,
      }),
    );

    setSubmittedOrder({
      orderId: result.orderId,
      savedToDashboard: result.ok,
      customerName: customerName.trim(),
      phone: phone.trim(),
      orderType,
      tableOrAddress: tableOrAddress.trim(),
      date,
      time,
      specialRequest: specialRequest.trim(),
      totalAmount,
      whatsappUrl,
      items: itemsPayload,
    });
    setSubmitting(false);

    // Open WhatsApp immediately in a new tab; confirmation view also has a fallback button.
    window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
  }

  function finishAndResetCart() {
    setCart({});
    setSpecialRequest('');
    setSubmittedOrder(null);
    setCheckoutOpen(false);
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAF8] text-[#161412] overflow-x-clip">
      <Navbar />

      <main className={`flex-1 min-w-0 pt-16 md:pt-[74px] ${totalQty > 0 ? 'pb-24' : ''}`}>
        {/* Compact editorial hero */}
        <section className="bg-[#161412] text-white relative overflow-hidden">
          <img
            src="/assets/menu-hero-bg.jpg"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover object-center opacity-85"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#161412]/75 via-[#161412]/25 to-[#161412]/50"
          />
          <div
            aria-hidden="true"
            className="absolute -top-28 right-0 w-72 h-72 rounded-full bg-[#C83226]/15 blur-3xl"
          />
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 md:py-12">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="drop-shadow-[0_2px_10px_rgba(0,0,0,0.65)]">
                <p className="text-[10px] sm:text-xs font-semibold tracking-[0.24em] uppercase text-[#D99B26]">
                  Namaste Darbar · Tarapur
                </p>
                <h1 className="font-serif text-3xl sm:text-4xl md:text-5xl font-semibold mt-1.5 leading-none">
                  Our Menu
                </h1>
                <p className="mt-2.5 text-xs sm:text-sm text-white/75 tabular-nums">
                  {menu ? `${countItems(menu)} dishes` : 'Loading…'} · 25 sections · order directly on WhatsApp
                </p>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href="/menu/Namaste-Darbar-Menu.pdf"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 text-xs font-semibold bg-white/15 hover:bg-white/25 backdrop-blur-xs border border-white/15 rounded-xl transition-colors"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  Menu PDF
                </a>
                <a
                  href={buildWhatsAppUrl(WHATSAPP_MESSAGES.menuEnquiry)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 text-xs font-semibold bg-[#25D366] hover:bg-[#1EBE5D] text-[#161412] rounded-xl transition-colors"
                >
                  <WhatsAppIcon className="w-4 h-4" />
                  Ask us
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Compact sticky toolbar */}
        <div className="sticky top-16 md:top-[74px] z-30 bg-[#FAFAF8]/95 backdrop-blur-md border-b border-black/[0.07]">
          <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-2.5 pb-2 min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <div className="relative w-full sm:flex-1 min-w-0">
                <Search
                  className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#5C5650]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search a dish…"
                  aria-label="Search the menu"
                  className="w-full h-10 pl-10 pr-9 text-sm bg-white border border-black/[0.1] rounded-xl focus:border-[#C83226] focus:outline-none placeholder:text-[#5C5650]/60"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-md hover:bg-[#F4F2EE] flex items-center justify-center text-[#5C5650] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div
                role="group"
                aria-label="Dietary filter"
                className="grid grid-cols-3 sm:inline-flex items-center bg-[#EAE6DF]/80 p-0.5 rounded-xl shrink-0 w-full sm:w-auto"
              >
                {DIET_FILTERS.map((filter) => (
                  <button
                    key={filter.id}
                    type="button"
                    onClick={() => setDiet(filter.id)}
                    aria-pressed={diet === filter.id}
                    className={`min-h-[34px] px-2.5 sm:px-3 text-[11px] font-bold uppercase tracking-wide rounded-[10px] transition-colors cursor-pointer ${
                      diet === filter.id
                        ? filter.id === 'veg'
                          ? 'bg-[#157347] text-white'
                          : filter.id === 'non-veg'
                            ? 'bg-[#C83226] text-white'
                            : 'bg-white text-[#161412] shadow-sm'
                        : 'text-[#5C5650] hover:text-[#161412]'
                    }`}
                  >
                    {filter.label}
                  </button>
                ))}
              </div>
            </div>

            {menu && (
              <div className="flex gap-1.5 overflow-x-auto no-scrollbar pt-2 pb-1 max-w-full">
                <button
                  type="button"
                  onClick={() => setActiveCategory('all')}
                  className={`shrink-0 h-8 px-3 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                    activeCategory === 'all'
                      ? 'bg-[#161412] text-white'
                      : 'bg-white text-[#5C5650] border border-black/[0.08] hover:bg-[#F4F2EE]'
                  }`}
                >
                  All
                </button>
                {categories.map((category) => (
                  <button
                    key={category.id}
                    type="button"
                    onClick={() => setActiveCategory(category.id)}
                    className={`shrink-0 h-8 px-3 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                      activeCategory === category.id
                        ? 'bg-[#161412] text-white'
                        : 'bg-white text-[#5C5650] border border-black/[0.08] hover:bg-[#F4F2EE]'
                    }`}
                  >
                    {category.name}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-10 min-w-0 w-full">
          {!menu ? (
            <div className="flex items-center justify-center gap-2.5 py-24 text-sm text-[#5C5650]">
              <span className="w-4 h-4 rounded-full border-2 border-[#C83226] border-t-transparent animate-spin" />
              Menu load ho raha hai…
            </div>
          ) : (
            <>
              {/* Chef's picks - with crisp food photos & quick Add */}
              {!isFiltering && chefPicks.length > 0 && (
                <section
                  aria-label="Chef's picks"
                  className="relative mb-8 md:mb-10 min-w-0 max-w-full overflow-x-hidden"
                >
                  <div className="flex items-center gap-2 mb-3">
                    <Flame className="w-4 h-4 text-[#C83226]" aria-hidden="true" />
                    <h2 className="font-serif text-lg sm:text-xl font-semibold">Chef&apos;s Picks</h2>
                    <span className="text-[11px] text-[#5C5650]">most-loved dishes</span>
                  </div>
                  <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1 w-full max-w-full">
                    {chefPicks.map((item) => {
                      const variants = parsePriceVariants(item.price);
                      const firstVariant = variants[0];
                      const existing = entriesForItem(item.id);
                      const countForItem = existing.reduce((s, e) => s + e.quantity, 0);
                      return (
                        <div
                          key={item.id}
                          className="shrink-0 w-[210px] bg-white border border-black/[0.06] rounded-2xl overflow-hidden shadow-[0_2px_8px_rgba(22,20,18,0.03)] flex flex-col"
                        >
                          <div className="h-24 w-full bg-[#F4F2EE] overflow-hidden">
                            <img
                              src={getDishImage(item, item.categoryId)}
                              alt={item.name}
                              loading="lazy"
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="p-3 flex-1 flex flex-col justify-between">
                            <div>
                              <p className="text-[10px] font-bold uppercase tracking-wider text-[#C83226]">
                                {item.categoryName}
                              </p>
                              <p className="mt-1 text-sm font-semibold leading-snug line-clamp-2 min-h-[2.4em]">
                                {item.name}
                              </p>
                            </div>
                            <div className="mt-2.5 flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5">
                                <DietaryMark dietary={item.dietary} withLabel={false} />
                                <PriceTag price={item.price} className="text-xs" />
                              </div>
                              <button
                                type="button"
                                onClick={() => addVariant(item, firstVariant)}
                                className="inline-flex items-center gap-1 min-h-[28px] px-2.5 rounded-lg text-[11px] font-bold bg-[#FDF2F0] text-[#C83226] hover:bg-[#C83226] hover:text-white transition-colors cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                                {countForItem > 0 ? `Add (${countForItem})` : 'Add'}
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Result meta */}
              <div className="flex items-center justify-between gap-3 pb-2 mb-1 border-b border-black/[0.06]">
                <p className="text-[11px] sm:text-xs text-[#5C5650] tabular-nums">
                  {totalShown} {totalShown === 1 ? 'dish' : 'dishes'}
                  {activeCategory !== 'all' && categories.find((c) => c.id === activeCategory)
                    ? ` in ${categories.find((c) => c.id === activeCategory)?.name}`
                    : ''}
                  {query.trim() ? ` matching “${query.trim()}”` : ''}
                </p>
                {isFiltering && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="text-[11px] font-semibold text-[#C83226] hover:underline underline-offset-2 cursor-pointer"
                  >
                    Reset filters
                  </button>
                )}
              </div>

              {totalShown === 0 ? (
                <div className="text-center py-16">
                  <UtensilsCrossed className="w-7 h-7 mx-auto text-[#5C5650]/50" aria-hidden="true" />
                  <p className="mt-3 font-serif text-2xl font-semibold">Koi dish nahi mili</p>
                  <p className="mt-1 text-sm text-[#5C5650]">
                    Search ya filter change karke dobara try karein.
                  </p>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="mt-5 min-h-[42px] px-5 py-2 text-sm font-semibold text-white bg-[#C83226] hover:bg-[#A8241A] rounded-xl cursor-pointer"
                  >
                    Show full menu
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-10 xl:gap-x-14">
                  {sections.map((section) => (
                    <section
                      key={section.id}
                      id={`cat-${section.id}`}
                      aria-labelledby={`cat-heading-${section.id}`}
                      className="pt-6 md:pt-8 break-inside-avoid min-w-0"
                    >
                      <div className="flex items-baseline justify-between gap-3 pb-2 border-b-2 border-[#161412]/[0.08] mb-1">
                        <h2
                          id={`cat-heading-${section.id}`}
                          className="font-serif text-xl sm:text-2xl font-semibold text-[#161412]"
                        >
                          {section.name}
                        </h2>
                        <span className="text-[10px] font-bold text-[#5C5650] bg-[#F4F2EE] rounded-full px-2 py-0.5 tabular-nums shrink-0">
                          {section.items.length}
                        </span>
                      </div>
                      <ul>
                        {section.items.map((item) => {
                          const variants = parsePriceVariants(item.price);
                          const itemInCart = entriesForItem(item.id);
                          const isPicking = pickingItemId === item.id;
                          return (
                            <li
                              key={item.id}
                              className="py-3 border-b border-black/[0.05] last:border-b-0 flex items-start gap-3"
                            >
                              <img
                                src={getDishImage(item, section.id)}
                                alt={item.name}
                                loading="lazy"
                                className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl object-cover shrink-0 bg-[#F4F2EE] border border-black/[0.06]"
                              />

                              <div className="min-w-0 flex-1">
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-1.5">
                                      <DietaryMark dietary={item.dietary} withLabel={false} />
                                      <span className="text-[14px] sm:text-[15px] font-semibold text-[#161412] leading-snug">
                                        {item.name}
                                      </span>
                                    </div>
                                    {item.description && (
                                      <p className="mt-0.5 text-[11px] text-[#5C5650] leading-relaxed">
                                        {item.description}
                                      </p>
                                    )}
                                    <PriceTag price={item.price} className="inline-block mt-1 text-xs sm:text-sm" />
                                  </div>

                                  {/* Add / Stepper */}
                                  <div className="shrink-0 flex flex-col items-end gap-1.5">
                                    {itemInCart.length === 0 ? (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          if (variants.length === 1) {
                                            addVariant(item, variants[0]);
                                          } else {
                                            setPickingItemId(isPicking ? null : item.id);
                                          }
                                        }}
                                        className="inline-flex items-center gap-1 min-h-[34px] px-3 rounded-xl text-xs font-bold bg-white text-[#C83226] border border-[#C83226]/30 hover:bg-[#C83226] hover:text-white transition-colors cursor-pointer"
                                      >
                                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                                        <span>Add</span>
                                      </button>
                                    ) : (
                                      <div className="flex flex-col items-end gap-1">
                                        {itemInCart.map((entry) => (
                                          <div
                                            key={entry.cartKey}
                                            className="inline-flex items-center gap-1 bg-[#161412] text-white rounded-xl p-0.5"
                                          >
                                            {entry.variant && (
                                              <span className="pl-2 pr-0.5 text-[10px] text-[#F2B84B] font-semibold">
                                                {entry.variant.split('/')[0].trim()}
                                              </span>
                                            )}
                                            <button
                                              type="button"
                                              onClick={() => updateQty(entry.cartKey, -1)}
                                              aria-label={`Decrease quantity of ${item.name}`}
                                              className="w-7 h-7 rounded-lg hover:bg-white/15 flex items-center justify-center cursor-pointer"
                                            >
                                              <Minus className="w-3 h-3" />
                                            </button>
                                            <span className="min-w-[18px] text-center text-xs font-bold tabular-nums">
                                              {entry.quantity}
                                            </span>
                                            <button
                                              type="button"
                                              onClick={() => updateQty(entry.cartKey, 1)}
                                              aria-label={`Increase quantity of ${item.name}`}
                                              className="w-7 h-7 rounded-lg hover:bg-white/15 flex items-center justify-center cursor-pointer"
                                            >
                                              <Plus className="w-3 h-3" />
                                            </button>
                                          </div>
                                        ))}
                                        {variants.length > 1 && itemInCart.length < variants.length && (
                                          <button
                                            type="button"
                                            onClick={() => setPickingItemId(isPicking ? null : item.id)}
                                            className="text-[10px] font-semibold text-[#C83226] hover:underline cursor-pointer"
                                          >
                                            + other size
                                          </button>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                </div>

                                {/* Dual-price variant selector */}
                                {isPicking && variants.length > 1 && (
                                  <div className="mt-2 flex flex-wrap gap-1.5">
                                    {variants.map((variant) => (
                                      <button
                                        key={variant.key}
                                        type="button"
                                        onClick={() => addVariant(item, variant)}
                                        className="inline-flex items-center gap-1.5 min-h-[30px] px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[#FDF2F0] text-[#161412] border border-[#C83226]/25 hover:bg-[#C83226] hover:text-white transition-colors cursor-pointer"
                                      >
                                        <span>{variant.label}</span>
                                        <span className="font-bold">{variant.priceLabel}</span>
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    </section>
                  ))}
                </div>
              )}

              <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-2.5 text-xs text-[#5C5650]">
                <span className="inline-flex items-center gap-1.5">
                  <DietaryMark dietary="veg" withLabel={false} /> Pure veg
                </span>
                <span className="hidden sm:inline text-[#5C5650]/40">·</span>
                <span className="inline-flex items-center gap-1.5">
                  <DietaryMark dietary="egg" withLabel={false} /> Contains egg
                </span>
                <span className="hidden sm:inline text-[#5C5650]/40">·</span>
                <span className="inline-flex items-center gap-1.5">
                  <DietaryMark dietary="non-veg" withLabel={false} /> Non-veg
                </span>
              </div>
              {menu.note && (
                <p className="mt-3 max-w-3xl mx-auto text-center text-[11px] text-[#5C5650] leading-relaxed">
                  {menu.note}
                </p>
              )}
            </>
          )}
        </div>
      </main>

      {/* Floating Bottom Cart Bar */}
      {totalQty > 0 && (
        <div className="fixed bottom-3 inset-x-3 sm:left-auto sm:right-5 sm:w-[380px] z-40">
          <div className="bg-[#161412] text-white rounded-2xl px-4 py-3 shadow-[0_12px_36px_rgba(22,20,18,0.35)] border border-[#D99B26]/35 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-xl bg-[#C83226] flex items-center justify-center shrink-0">
                <ShoppingBag className="w-4 h-4 text-white" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-xs text-white/70 tabular-nums">
                  {totalQty} {totalQty === 1 ? 'dish' : 'dishes'} selected
                </p>
                <p className="text-base font-bold text-[#F2B84B] tabular-nums leading-tight">
                  ₹{totalAmount}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setSubmittedOrder(null);
                setCheckoutOpen(true);
              }}
              className="inline-flex items-center gap-1.5 min-h-[42px] px-4 rounded-xl text-xs sm:text-sm font-semibold bg-[#25D366] hover:bg-[#1EBE5D] text-[#161412] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <WhatsAppIcon className="w-4 h-4" />
              <span>Order Now</span>
            </button>
          </div>
        </div>
      )}

      {/* Order Checkout Modal */}
      {checkoutOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Review and place food order"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#161412]/70 backdrop-blur-xs p-0 sm:p-4"
          onClick={() => setCheckoutOpen(false)}
        >
          <div
            className="w-full sm:max-w-xl max-h-[92dvh] flex flex-col bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-black/[0.08] flex items-center justify-between gap-3 shrink-0">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#C83226]">
                  Namaste Darbar
                </p>
                <h2 className="font-serif text-xl font-semibold text-[#161412]">
                  {submittedOrder ? 'Order Ready on WhatsApp' : 'Your Food Order'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutOpen(false)}
                aria-label="Close order drawer"
                className="w-9 h-9 rounded-xl bg-[#F4F2EE] hover:bg-[#161412] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-5 flex-1">
              {submittedOrder ? (
                <div className="space-y-4">
                  <div className="flex items-start gap-3 p-4 rounded-2xl bg-[#157347]/10 border border-[#157347]/25">
                    <CheckCircle2 className="w-5 h-5 text-[#157347] shrink-0 mt-0.5" aria-hidden="true" />
                    <div className="text-xs sm:text-sm text-[#161412]">
                      <p className="font-semibold">
                        Order {submittedOrder.orderId ? `(${submittedOrder.orderId}) ` : ''}
                        {submittedOrder.savedToDashboard ? 'restaurant dashboard mein save ho gaya hai' : 'WhatsApp ke liye taiyar hai'}!
                      </p>
                      <p className="text-[#5C5650] mt-1">
                        Agar WhatsApp apne-aap nahi khula ho, toh neeche button par click karke order bhej dein.
                      </p>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-[#FAFAF8] border border-black/[0.07] p-4 space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-[#5C5650]">Customer</span>
                      <span className="font-semibold text-[#161412]">
                        {submittedOrder.customerName} ({submittedOrder.phone})
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#5C5650]">Date &amp; Time</span>
                      <span className="font-semibold text-[#161412] tabular-nums">
                        {submittedOrder.date} · {submittedOrder.time}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#5C5650]">Type</span>
                      <span className="font-semibold text-[#161412] capitalize">
                        {submittedOrder.orderType}
                        {submittedOrder.tableOrAddress ? ` (${submittedOrder.tableOrAddress})` : ''}
                      </span>
                    </div>
                    <div className="pt-2 border-t border-black/[0.06] space-y-1">
                      {submittedOrder.items.map((item, idx) => (
                        <div key={`${item.name}-${idx}`} className="flex justify-between gap-2">
                          <span>
                            {item.quantity}× {item.name}
                            {item.variant ? ` (${item.variant})` : ''}
                          </span>
                          <span className="font-semibold tabular-nums">
                            {item.lineTotal > 0 ? `₹${item.lineTotal}` : item.priceLabel}
                          </span>
                        </div>
                      ))}
                    </div>
                    {submittedOrder.specialRequest && (
                      <p className="pt-2 border-t border-black/[0.06] text-[#5C5650]">
                        <strong className="text-[#161412]">Special Request:</strong>{' '}
                        {submittedOrder.specialRequest}
                      </p>
                    )}
                    <div className="pt-2 border-t border-black/[0.08] flex justify-between text-sm font-bold text-[#C83226]">
                      <span>Total Amount</span>
                      <span className="tabular-nums">₹{submittedOrder.totalAmount}</span>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <a
                      href={submittedOrder.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-3 text-sm font-semibold bg-[#25D366] hover:bg-[#1EBE5D] text-[#161412] rounded-xl transition-colors"
                    >
                      <WhatsAppIcon className="w-4 h-4" />
                      <span>Send Order on WhatsApp</span>
                    </a>
                    <button
                      type="button"
                      onClick={finishAndResetCart}
                      className="inline-flex items-center justify-center min-h-[48px] px-5 py-3 text-sm font-semibold bg-[#F4F2EE] hover:bg-[#EAE6DF] text-[#161412] rounded-xl cursor-pointer transition-colors"
                    >
                      Done &amp; Clear Cart
                    </button>
                  </div>
                </div>
              ) : cartEntries.length === 0 ? (
                <div className="py-10 text-center">
                  <p className="font-serif text-xl font-semibold">Cart khaali hai</p>
                  <p className="text-xs text-[#5C5650] mt-1">Menu se koi bhi dish Add karein.</p>
                </div>
              ) : (
                <form id="menu-order-form" onSubmit={handlePlaceOrder} noValidate className="space-y-4">
                  {/* Cart items */}
                  <div className="rounded-2xl bg-[#FAFAF8] border border-black/[0.07] divide-y divide-black/[0.06]">
                    {cartEntries.map((entry) => (
                      <div key={entry.cartKey} className="p-3 flex items-center justify-between gap-2.5">
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-[#161412] leading-snug">
                            {entry.name}
                          </p>
                          <p className="text-[11px] text-[#5C5650] tabular-nums">
                            {entry.variant ? `${entry.variant} · ` : ''}
                            {entry.priceLabel} each
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <div className="inline-flex items-center gap-1 bg-white border border-black/[0.1] rounded-lg p-0.5">
                            <button
                              type="button"
                              onClick={() => updateQty(entry.cartKey, -1)}
                              aria-label={`Remove one ${entry.name}`}
                              className="w-6 h-6 rounded hover:bg-[#F4F2EE] flex items-center justify-center cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="min-w-[18px] text-center text-xs font-bold tabular-nums">
                              {entry.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQty(entry.cartKey, 1)}
                              aria-label={`Add one ${entry.name}`}
                              className="w-6 h-6 rounded hover:bg-[#F4F2EE] flex items-center justify-center cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                          <span className="min-w-[50px] text-right text-xs font-bold text-[#161412] tabular-nums">
                            {entry.unitPrice > 0 ? `₹${entry.unitPrice * entry.quantity}` : entry.priceLabel}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQty(entry.cartKey, -entry.quantity)}
                            aria-label={`Delete ${entry.name}`}
                            className="w-7 h-7 rounded-lg hover:bg-[#C83226]/10 text-[#C83226] flex items-center justify-center cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                    <div className="px-3.5 py-2.5 flex items-center justify-between text-sm font-bold bg-white">
                      <span>Subtotal ({totalQty} items)</span>
                      <span className="text-[#C83226] tabular-nums">₹{totalAmount}</span>
                    </div>
                  </div>

                  {/* Order Type */}
                  <div>
                    <span className="block text-xs font-semibold text-[#161412] mb-1.5">
                      Order Type *
                    </span>
                    <div className="grid grid-cols-3 gap-1.5 bg-[#F4F2EE] p-1 rounded-xl">
                      {(
                        [
                          { id: 'dine-in', label: 'Dine-In' },
                          { id: 'takeaway', label: 'Takeaway' },
                          { id: 'delivery', label: 'Delivery' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setOrderType(opt.id)}
                          className={`min-h-[36px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                            orderType === opt.id
                              ? 'bg-[#161412] text-white'
                              : 'text-[#5C5650] hover:text-[#161412]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="ord-name" className="block text-xs font-semibold text-[#161412] mb-1">
                        Your Name *
                      </label>
                      <input
                        id="ord-name"
                        type="text"
                        value={customerName}
                        onChange={(e) => {
                          setCustomerName(e.target.value);
                          if (formErrors.customerName) {
                            setFormErrors((prev) => ({ ...prev, customerName: '' }));
                          }
                        }}
                        placeholder="Full name"
                        className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-[#FAFAF8] border border-black/[0.1] rounded-xl focus:border-[#C83226] focus:bg-white"
                      />
                      {formErrors.customerName && (
                        <p className="mt-1 text-[11px] text-[#C83226]">{formErrors.customerName}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="ord-phone" className="block text-xs font-semibold text-[#161412] mb-1">
                        Phone Number *
                      </label>
                      <input
                        id="ord-phone"
                        type="tel"
                        value={phone}
                        onChange={(e) => {
                          setPhone(e.target.value);
                          if (formErrors.phone) {
                            setFormErrors((prev) => ({ ...prev, phone: '' }));
                          }
                        }}
                        placeholder="+91 98XXX XXXXX"
                        className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-[#FAFAF8] border border-black/[0.1] rounded-xl focus:border-[#C83226] focus:bg-white tabular-nums"
                      />
                      {formErrors.phone && (
                        <p className="mt-1 text-[11px] text-[#C83226]">{formErrors.phone}</p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label htmlFor="ord-loc" className="block text-xs font-semibold text-[#161412] mb-1">
                      {orderType === 'dine-in'
                        ? 'Table Number (Optional)'
                        : orderType === 'delivery'
                          ? 'Delivery Address in Tarapur *'
                          : 'Pickup Note (Optional)'}
                    </label>
                    <input
                      id="ord-loc"
                      type="text"
                      value={tableOrAddress}
                      onChange={(e) => {
                        setTableOrAddress(e.target.value);
                        if (formErrors.tableOrAddress) {
                          setFormErrors((prev) => ({ ...prev, tableOrAddress: '' }));
                        }
                      }}
                      placeholder={
                        orderType === 'dine-in'
                          ? 'e.g. Table 4'
                          : orderType === 'delivery'
                            ? 'House/Shop & nearby landmark in Tarapur'
                            : 'e.g. Will pick up in 20 mins'
                      }
                      className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-[#FAFAF8] border border-black/[0.1] rounded-xl focus:border-[#C83226] focus:bg-white"
                    />
                    {formErrors.tableOrAddress && (
                      <p className="mt-1 text-[11px] text-[#C83226]">{formErrors.tableOrAddress}</p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="min-w-0">
                      <label htmlFor="ord-date" className="block text-xs font-semibold text-[#161412] mb-1">
                        Date *
                      </label>
                      <input
                        id="ord-date"
                        type="date"
                        min={today}
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        className="w-full min-w-0 max-w-full appearance-none min-h-[42px] px-3.5 py-2 text-sm bg-[#FAFAF8] border border-black/[0.1] rounded-xl focus:border-[#C83226] focus:bg-white tabular-nums"
                      />
                    </div>
                    <div className="min-w-0">
                      <label htmlFor="ord-time" className="block text-xs font-semibold text-[#161412] mb-1">
                        Time *
                      </label>
                      <select
                        id="ord-time"
                        value={time}
                        onChange={(e) => setTime(e.target.value)}
                        className="w-full min-w-0 max-w-full min-h-[42px] px-3.5 py-2 text-sm bg-[#FAFAF8] border border-black/[0.1] rounded-xl focus:border-[#C83226] focus:bg-white tabular-nums"
                      >
                        {ORDER_TIME_SLOTS.map((slot) => (
                          <option key={slot} value={slot}>
                            {slot}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="ord-note" className="block text-xs font-semibold text-[#161412] mb-1">
                      Special Request (Optional)
                    </label>
                    <textarea
                      id="ord-note"
                      rows={2}
                      value={specialRequest}
                      onChange={(e) => setSpecialRequest(e.target.value)}
                      placeholder="Spice level, extra chutney, no onion/garlic, packing notes…"
                      className="w-full px-3.5 py-2 text-sm bg-[#FAFAF8] border border-black/[0.1] rounded-xl focus:border-[#C83226] focus:bg-white resize-y"
                    />
                  </div>
                </form>
              )}
            </div>

            {!submittedOrder && cartEntries.length > 0 && (
              <div className="px-5 py-3.5 border-t border-black/[0.08] bg-[#FAFAF8] shrink-0">
                <button
                  type="submit"
                  form="menu-order-form"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-3 text-sm sm:text-base font-semibold bg-[#25D366] hover:bg-[#1EBE5D] text-[#161412] rounded-xl cursor-pointer transition-colors disabled:opacity-60"
                >
                  <WhatsAppIcon className="w-4 h-4" />
                  <span>
                    {submitting
                      ? 'Saving order…'
                      : `Place Order (₹${totalAmount}) on WhatsApp`}
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      <Footer />
      <BackToTop />
    </div>
  );
}

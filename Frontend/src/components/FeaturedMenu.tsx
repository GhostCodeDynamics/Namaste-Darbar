import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, BookOpen, MessageCircle } from 'lucide-react';
import {
  FALLBACK_MENU,
  fetchMenu,
  formatPrice,
  imageKitSrc,
  type Menu,
  type MenuCategory,
} from '../data/menu';
import { buildWhatsAppUrl, RESTAURANT_INFO, WHATSAPP_MESSAGES } from '../data/restaurant';
import { Link } from '../lib/router';
import { DietaryMark } from './MenuShared';

type DietFilter = 'all' | 'veg' | 'non-veg';

const MAX_PREVIEW_ITEMS = 9;

export function FeaturedMenu() {
  const [menu, setMenu] = useState<Menu>(FALLBACK_MENU);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [dietaryFilter, setDietaryFilter] = useState<DietFilter>('all');

  useEffect(() => {
    const controller = new AbortController();
    fetchMenu(controller.signal).then((data) => {
      if (!controller.signal.aborted) setMenu(data);
    });
    return () => controller.abort();
  }, []);

  const categories: MenuCategory[] = useMemo(
    () => menu.categories.filter((category) => category.items.some((item) => item.available)),
    [menu],
  );

  const filteredItems = useMemo(() => {
    const items = categories
      .filter((category) => selectedCategory === 'all' || category.id === selectedCategory)
      .flatMap((category) =>
        category.items
          .filter((item) => item.available)
          .map((item) => ({ ...item, categoryName: category.name })),
      )
      .filter((item) => {
        if (dietaryFilter === 'all') return true;
        if (dietaryFilter === 'veg') return item.dietary === 'veg';
        return item.dietary !== 'veg';
      });

    const featuredFirst = [...items].sort(
      (a, b) => Number(b.featured) - Number(a.featured),
    );
    if (selectedCategory === 'all' && dietaryFilter === 'all') {
      return featuredFirst.slice(0, MAX_PREVIEW_ITEMS);
    }
    return featuredFirst.slice(0, 12);
  }, [categories, selectedCategory, dietaryFilter]);

  return (
    <section id="menu" aria-labelledby="menu-heading" className="bg-[#FAFAF8] py-16 md:py-28">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 min-w-0">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-[#C83226] mb-3">Our Menu</p>
            <h2
              id="menu-heading"
              className="font-serif text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold text-[#161412] leading-[1.12] tracking-[-0.015em]"
            >
              Freshly Prepared Favourites
            </h2>
            <p className="mt-3 text-base text-[#5C5650] leading-relaxed">
              Tandoori breads, royal curries, biryani, Indo-Chinese classics and rolls - average
              dining spend{' '}
              <span className="font-semibold text-[#161412] tabular-nums">
                {RESTAURANT_INFO.priceRangeLabel}
              </span>
              .
            </p>
          </div>

          <Link
            href="/menu"
            className="inline-flex items-center justify-center gap-2 self-start md:self-auto min-h-[46px] px-5 py-2.5 text-sm font-semibold text-[#161412] bg-white hover:bg-[#161412] hover:text-white border border-black/[0.1] transition-colors rounded-xl whitespace-nowrap shrink-0"
          >
            <BookOpen className="w-4 h-4" aria-hidden="true" />
            <span>View Full Menu</span>
          </Link>
        </div>

        {/* Category tabs & dietary switch */}
        <div className="mt-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div
            role="tablist"
            aria-label="Menu categories"
            className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 lg:flex-wrap lg:overflow-visible"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedCategory === 'all'}
              onClick={() => setSelectedCategory('all')}
              className={`shrink-0 min-h-[40px] px-4 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap rounded-xl cursor-pointer ${
                selectedCategory === 'all'
                  ? 'bg-[#161412] text-white'
                  : 'bg-white text-[#5C5650] hover:text-[#161412] hover:bg-[#F4F2EE] border border-black/[0.06]'
              }`}
            >
              All
            </button>
            {categories.map((category) => (
              <button
                key={category.id}
                type="button"
                role="tab"
                aria-selected={selectedCategory === category.id}
                onClick={() => setSelectedCategory(category.id)}
                className={`shrink-0 min-h-[40px] px-4 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap rounded-xl cursor-pointer ${
                  selectedCategory === category.id
                    ? 'bg-[#161412] text-white'
                    : 'bg-white text-[#5C5650] hover:text-[#161412] hover:bg-[#F4F2EE] border border-black/[0.06]'
                }`}
              >
                {category.name}
              </button>
            ))}
          </div>

          <div
            role="group"
            aria-label="Dietary preference filter"
            className="inline-flex items-center self-start lg:self-auto bg-[#EAE6DF]/70 p-1 rounded-xl shrink-0"
          >
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'veg', label: 'Veg' },
                { id: 'non-veg', label: 'Non-Veg' },
              ] as const
            ).map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => setDietaryFilter(option.id)}
                className={`min-h-[34px] px-3.5 py-1 text-xs font-semibold transition-all whitespace-nowrap shrink-0 rounded-lg cursor-pointer ${
                  dietaryFilter === option.id
                    ? 'bg-white text-[#161412] shadow-xs'
                    : 'text-[#5C5650] hover:text-[#161412]'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {/* Items */}
        {filteredItems.length === 0 ? (
          <div className="py-16 text-center bg-white rounded-3xl mt-8 px-6 shadow-[0_2px_12px_rgba(22,20,18,0.04)]">
            <p className="font-serif text-2xl text-[#161412]">No dishes match this filter</p>
            <p className="text-sm text-[#5C5650] mt-2">
              Try another category or reset your dietary filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('all');
                setDietaryFilter('all');
              }}
              className="mt-5 min-h-[42px] px-5 py-2 text-sm font-semibold text-white bg-[#C83226] hover:bg-[#A8241A] transition-colors rounded-xl cursor-pointer"
            >
              Show all dishes
            </button>
          </div>
        ) : (
          <div className="mt-9 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredItems.map((item) => (
              <article
                key={item.id}
                className="group bg-white rounded-2xl p-5 flex flex-col justify-between shadow-[0_2px_12px_rgba(22,20,18,0.04)] hover:shadow-[0_12px_32px_rgba(22,20,18,0.09)] transition-all duration-200 hover:-translate-y-0.5 border border-black/[0.03]"
              >
                <div>
                  {item.imageUrl && (
                    <div className="mb-3.5 rounded-xl overflow-hidden aspect-[16/10] bg-[#F4F2EE]">
                      <img
                        src={imageKitSrc(item.imageUrl, 'w-640,h-400,fo-auto')}
                        alt={item.name}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#5C5650]">
                    <span className="font-semibold uppercase tracking-wider text-[#C83226]">
                      {item.categoryName}
                    </span>
                    <DietaryMark dietary={item.dietary} />
                  </div>
                  <h3 className="mt-2 font-serif text-xl font-semibold text-[#161412] leading-snug">
                    {item.name}
                  </h3>
                  {item.description && (
                    <p className="mt-1.5 text-sm text-[#5C5650] leading-relaxed">
                      {item.description}
                    </p>
                  )}
                </div>
                <div className="mt-4 pt-3.5 border-t border-black/[0.06] flex items-center justify-between gap-3">
                  <span className="text-sm font-semibold text-[#161412] tabular-nums">
                    {formatPrice(item.price)}
                  </span>
                  <a
                    href={buildWhatsAppUrl(WHATSAPP_MESSAGES.dishEnquiry(item.name))}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 min-h-[38px] px-4 py-2 text-xs font-semibold text-[#C83226] bg-[#FDF2F0] hover:bg-[#C83226] hover:text-white transition-colors rounded-xl whitespace-nowrap shrink-0"
                  >
                    <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Enquire</span>
                  </a>
                </div>
              </article>
            ))}
          </div>
        )}

        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            href="/menu"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#C83226] hover:underline underline-offset-4"
          >
            Explore all {menu.categories.reduce((sum, category) => sum + category.items.length, 0)}{' '}
            dishes <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
          <span className="hidden sm:inline text-[#5C5650]/40">·</span>
          <a
            href={buildWhatsAppUrl(WHATSAPP_MESSAGES.menuEnquiry)}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm font-semibold text-[#5C5650] hover:text-[#161412] hover:underline underline-offset-4"
          >
            Ask today&apos;s live menu on WhatsApp
          </a>
        </div>
      </div>
    </section>
  );
}

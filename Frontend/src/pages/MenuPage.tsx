import { useEffect, useMemo, useState } from 'react';
import { Download, Search, UtensilsCrossed, X } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { BackToTop } from '../components/BackToTop';
import { DietaryMark, MenuItemRow } from '../components/MenuShared';
import { countItems, fetchMenu, type Menu } from '../data/menu';

type DietFilter = 'all' | 'veg' | 'non-veg';

const DIET_FILTERS: { id: DietFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'veg', label: 'Veg' },
  { id: 'non-veg', label: 'Non-Veg' },
];

export function MenuPage() {
  const [menu, setMenu] = useState<Menu | null>(null);
  const [query, setQuery] = useState('');
  const [diet, setDiet] = useState<DietFilter>('all');
  const [activeCategory, setActiveCategory] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    document.title = 'Menu · Namaste Darbar';
    fetchMenu(controller.signal).then((data) => {
      if (!controller.signal.aborted) setMenu(data);
    });
    return () => controller.abort();
  }, []);

  // Scroll-spy for the sticky category chips.
  useEffect(() => {
    if (!menu) return;
    const sections = menu.categories
      .map((category) => document.getElementById(`cat-${category.id}`))
      .filter((element): element is HTMLElement => Boolean(element));
    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActiveCategory(visible[0].target.id.replace('cat-', ''));
      },
      { rootMargin: '-140px 0px -60% 0px', threshold: 0 },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [menu, query, diet]);

  const filteredCategories = useMemo(() => {
    if (!menu) return [];
    const q = query.trim().toLowerCase();
    return menu.categories
      .map((category) => ({
        ...category,
        items: category.items.filter((item) => {
          if (!item.available) return false;
          if (q && !item.name.toLowerCase().includes(q)) return false;
          if (diet === 'veg' && item.dietary !== 'veg') return false;
          if (diet === 'non-veg' && item.dietary === 'veg') return false;
          return true;
        }),
      }))
      .filter((category) => category.items.length > 0);
  }, [menu, query, diet]);

  const totalShown = filteredCategories.reduce((sum, category) => sum + category.items.length, 0);

  function scrollToCategory(id: string) {
    document.getElementById(`cat-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAF8] text-[#161412]">
      <Navbar />

      <main className="flex-1 pt-16 md:pt-[74px]">
        {/* Page header */}
        <section className="bg-[#161412] text-white relative overflow-hidden">
          <div
            aria-hidden="true"
            className="absolute -top-24 -right-24 w-80 h-80 rounded-full bg-[#C83226]/25 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="absolute -bottom-32 -left-16 w-80 h-80 rounded-full bg-[#D99B26]/15 blur-3xl"
          />
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 md:py-20">
            <p className="text-xs sm:text-sm font-semibold tracking-[0.22em] uppercase text-[#D99B26]">
              Namaste Darbar · Tarapur
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl md:text-6xl font-semibold mt-3 leading-[1.05]">
              Our Menu
            </h1>
            <p className="mt-4 max-w-2xl text-sm sm:text-base text-white/70 leading-relaxed">
              Royal Indian curries, tandoori breads, biryani, Indo-Chinese favourites, rolls and
              desserts - sab kuch ek jagah. Prices are exactly as printed on our restaurant menu.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a
                href="/menu/Namaste-Darbar-Menu.pdf"
                className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 text-sm font-semibold bg-[#C83226] hover:bg-[#A8241A] transition-colors rounded-xl"
                target="_blank"
                rel="noopener noreferrer"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                Download Menu PDF
              </a>
              {menu && (
                <span className="text-xs text-white/50 tabular-nums">
                  {countItems(menu)} dishes · {menu.categories.length} sections
                </span>
              )}
            </div>
          </div>
        </section>

        {/* Sticky search + filters */}
        <div className="sticky top-16 md:top-[74px] z-30 bg-[#FAFAF8]/95 backdrop-blur-md border-b border-black/[0.07]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col sm:flex-row sm:items-center gap-2.5">
            <div className="relative flex-1 min-w-0">
              <Search
                className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5C5650]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search a dish…"
                aria-label="Search the menu"
                className="w-full min-h-[42px] pl-10 pr-10 py-2 text-sm bg-white border border-black/[0.1] rounded-xl focus:border-[#C83226] focus:outline-none placeholder:text-[#5C5650]/60"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg hover:bg-[#F4F2EE] flex items-center justify-center text-[#5C5650] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div
              role="group"
              aria-label="Dietary filter"
              className="inline-flex items-center self-start sm:self-auto bg-[#EAE6DF]/70 p-1 rounded-xl shrink-0"
            >
              {DIET_FILTERS.map((filter) => (
                <button
                  key={filter.id}
                  type="button"
                  onClick={() => setDiet(filter.id)}
                  aria-pressed={diet === filter.id}
                  className={`min-h-[34px] px-3.5 py-1 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                    diet === filter.id
                      ? 'bg-white text-[#161412] shadow-sm'
                      : 'text-[#5C5650] hover:text-[#161412]'
                  }`}
                >
                  {filter.label}
                </button>
              ))}
            </div>
          </div>

          {/* Category chips */}
          {menu && (
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-2.5 -mt-0.5">
              <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                {filteredCategories.map((category) => (
                  <button
                    key={category.id}
                    type="button"
                    onClick={() => scrollToCategory(category.id)}
                    className={`shrink-0 min-h-[32px] px-3 rounded-full text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer ${
                      activeCategory === category.id
                        ? 'bg-[#161412] text-white'
                        : 'bg-white text-[#5C5650] border border-black/[0.08] hover:bg-[#F4F2EE]'
                    }`}
                  >
                    {category.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sections */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14">
          {!menu ? (
            <div className="flex items-center justify-center gap-2.5 py-24 text-sm text-[#5C5650]">
              <span className="w-4 h-4 rounded-full border-2 border-[#C83226] border-t-transparent animate-spin" />
              Menu load ho raha hai…
            </div>
          ) : totalShown === 0 ? (
            <div className="text-center py-20">
              <UtensilsCrossed className="w-7 h-7 mx-auto text-[#5C5650]/50" />
              <p className="mt-3 font-serif text-2xl font-semibold">Koi dish nahi mili</p>
              <p className="mt-1 text-sm text-[#5C5650]">
                Search ya filter change karke dobara try karein.
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setDiet('all');
                }}
                className="mt-5 min-h-[42px] px-5 py-2 text-sm font-semibold text-white bg-[#C83226] hover:bg-[#A8241A] rounded-xl cursor-pointer"
              >
                Show full menu
              </button>
            </div>
          ) : (
            <div className="grid lg:grid-cols-2 gap-x-10 xl:gap-x-16 gap-y-10 items-start">
              {filteredCategories.map((category) => (
                <section
                  key={category.id}
                  id={`cat-${category.id}`}
                  aria-labelledby={`cat-heading-${category.id}`}
                  className="scroll-mt-[190px] bg-white rounded-2xl border border-black/[0.06] p-5 sm:p-6 shadow-[0_2px_10px_rgba(22,20,18,0.03)]"
                >
                  <div className="flex items-baseline justify-between gap-3 pb-2 border-b-2 border-[#161412]/[0.08]">
                    <h2
                      id={`cat-heading-${category.id}`}
                      className="font-serif text-xl sm:text-2xl font-semibold text-[#161412]"
                    >
                      {category.name}
                    </h2>
                    <span className="text-[11px] font-semibold text-[#5C5650] bg-[#F4F2EE] rounded-full px-2 py-0.5 tabular-nums shrink-0">
                      {category.items.length}
                    </span>
                  </div>
                  <ul className="mt-1">
                    {category.items.map((item) => (
                      <MenuItemRow key={item.id} item={item} />
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}

          {menu?.note && (
            <p className="mt-12 text-xs text-[#5C5650] leading-relaxed bg-[#F4F2EE] rounded-2xl p-4 sm:p-5 max-w-3xl mx-auto text-center">
              <DietaryMark dietary="veg" /> green dot = pure veg · red dot = non-veg · egg items
              alag se marked hain. {menu.note}
            </p>
          )}
        </div>
      </main>

      <Footer />
      <BackToTop />
    </div>
  );
}

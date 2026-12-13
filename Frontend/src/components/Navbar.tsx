import { useEffect, useState } from 'react';
import { Menu, Phone, X } from 'lucide-react';
import { RESTAURANT_INFO } from '../data/restaurant';
import { Link, useRoute } from '../lib/router';
import { BrandLogo } from './BrandLogo';

const NAV_LINKS = [
  { label: 'Home', href: '/' },
  { label: 'About', href: '/about' },
  { label: 'Menu', href: '/menu' },
  { label: 'Gallery', href: '/gallery' },
  { label: 'Reviews', href: '/reviews' },
  { label: 'Contact', href: '/contact' },
];

export function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const activePath = useRoute();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 24);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  const handleLinkClick = () => {
    setMobileMenuOpen(false);
  };

  return (
    <header
      className={`fixed top-0 inset-x-0 z-40 transition-all duration-200 ${
        isScrolled || mobileMenuOpen
          ? 'bg-white/95 backdrop-blur-md border-b border-black/[0.07] shadow-[0_2px_16px_rgba(22,20,18,0.04)]'
          : 'bg-[#FAFAF8]/85 backdrop-blur-sm border-b border-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 md:h-[74px] flex items-center justify-between gap-6 lg:gap-8">
        {/* Zone 1: Circular Official Logo + Clean Single-Line Wordmark */}
        <Link
          href="/"
          onClick={handleLinkClick}
          className="inline-flex items-center gap-3 font-serif text-lg sm:text-xl font-semibold tracking-tight text-[#161412] hover:text-[#C83226] transition-colors whitespace-nowrap shrink-0"
        >
          <BrandLogo size="sm" />
          <span>Namaste Darbar</span>
        </Link>

        {/* Zone 2: Clean Single-Line Navigation Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#5C5650]"
        >
          {NAV_LINKS.map((link) => {
            const isActive = activePath === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors after:content-[''] after:absolute after:left-0 after:bottom-0 after:h-[1.5px] after:bg-[#C83226] after:transition-all after:duration-200 ${
                  isActive
                    ? 'text-[#161412] font-semibold after:w-full'
                    : 'hover:text-[#161412] after:w-0 hover:after:w-full'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Zone 3: Right-Side Action & Mobile Toggle */}
        <div className="flex items-center gap-3.5 shrink-0">
          <a
            href={RESTAURANT_INFO.phoneHref}
            className="hidden xl:inline-flex items-center gap-1.5 text-sm font-medium text-[#5C5650] hover:text-[#161412] transition-colors whitespace-nowrap shrink-0 tabular-nums"
          >
            <Phone className="w-3.5 h-3.5 text-[#C83226]" aria-hidden="true" />
            <span>Call Now</span>
          </a>

          <Link
            href="/reserve"
            className="hidden sm:inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold text-white bg-[#C83226] hover:bg-[#A8241A] transition-colors rounded-xl whitespace-nowrap shrink-0"
          >
            Reserve a Table
          </Link>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 text-[#161412] hover:text-[#C83226] transition-colors"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          id="mobile-nav-drawer"
          className="lg:hidden bg-white border-t border-black/[0.06] px-5 pt-3 pb-6 shadow-xl max-h-[calc(100dvh-4rem)] overflow-y-auto"
        >
          <nav aria-label="Mobile navigation" className="flex flex-col divide-y divide-black/[0.06]">
            {NAV_LINKS.map((link) => {
              const isActive = activePath === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={handleLinkClick}
                  aria-current={isActive ? 'page' : undefined}
                  className={`py-3.5 text-base font-medium transition-colors ${
                    isActive ? 'text-[#C83226] font-semibold' : 'text-[#161412] hover:text-[#C83226]'
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <div className="mt-5 pt-4 border-t border-black/[0.06] grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Link
              href="/reserve"
              onClick={handleLinkClick}
              className="flex items-center justify-center min-h-[44px] px-5 py-2.5 text-sm font-semibold text-white bg-[#C83226] hover:bg-[#A8241A] transition-colors rounded-xl"
            >
              Reserve a Table
            </Link>
            <a
              href={RESTAURANT_INFO.phoneHref}
              onClick={handleLinkClick}
              className="flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 text-sm font-semibold text-[#161412] bg-[#F4F2EE] hover:bg-[#EAE6DF] transition-colors rounded-xl tabular-nums"
            >
              <Phone className="w-4 h-4 text-[#C83226]" aria-hidden="true" />
              <span>Order / Call Now</span>
            </a>
          </div>
        </div>
      )}
    </header>
  );
}

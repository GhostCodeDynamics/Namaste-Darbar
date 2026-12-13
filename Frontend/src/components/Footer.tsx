import { Instagram, MapPin, MessageCircle, Phone } from 'lucide-react';
import { buildWhatsAppUrl, RESTAURANT_INFO, WHATSAPP_MESSAGES } from '../data/restaurant';
import { Link } from '../lib/router';
import { BrandLogo } from './BrandLogo';

const QUICK_LINKS = [
  { label: 'Home', href: '/' },
  { label: 'About Us', href: '/#about' },
  { label: 'Full Menu', href: '/menu' },
  { label: 'Gallery', href: '/#gallery' },
  { label: 'Guest Reviews', href: '/#reviews' },
  { label: 'Reserve a Table', href: '/#reservation' },
  { label: 'Contact', href: '/#contact' },
];

export function Footer() {
  return (
    <footer className="bg-[#161412] text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 md:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8">
          {/* Brand Column — Pairs Seamlessly with Black & Gold Circular Logo */}
          <div className="lg:col-span-4">
            <Link href="/" className="inline-flex items-center gap-3.5 group">
              <BrandLogo size="md" />
              <div>
                <span className="block font-serif text-2xl font-semibold text-white group-hover:text-[#F2B84B] transition-colors">
                  Namaste Darbar
                </span>
                <span className="block mt-0.5 text-xs text-white/65">
                  {RESTAURANT_INFO.tagline}
                </span>
              </div>
            </Link>

            <p className="mt-4 text-sm text-white/70 leading-relaxed max-w-sm">
              {RESTAURANT_INFO.officialSubtitle} in {RESTAURANT_INFO.shortLocation}. Serving
              authentic Indian flavors, aromatic biryani, rolls, and warm family hospitality every
              day.
            </p>

            <div className="mt-6 flex items-center gap-2.5">
              <a
                href={RESTAURANT_INFO.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Namaste Darbar on Instagram"
                className="w-10 h-10 rounded-xl flex items-center justify-center bg-white/10 text-white hover:bg-[#C83226] transition-colors"
              >
                <Instagram className="w-4 h-4" />
              </a>
              <a
                href={buildWhatsAppUrl(WHATSAPP_MESSAGES.general)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Message Namaste Darbar on WhatsApp"
                className="w-10 h-10 rounded-xl flex items-center justify-center bg-white/10 text-white hover:bg-[#C83226] transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
              </a>
              <a
                href={RESTAURANT_INFO.phoneHref}
                aria-label="Call Namaste Darbar"
                className="w-10 h-10 rounded-xl flex items-center justify-center bg-white/10 text-white hover:bg-[#C83226] transition-colors"
              >
                <Phone className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Quick Navigation */}
          <div className="lg:col-span-3">
            <h3 className="font-sans text-xs font-semibold tracking-[0.12em] text-white/55 mb-4">
              Quick Navigation
            </h3>
            <ul className="space-y-2.5 text-sm text-white/80">
              {QUICK_LINKS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="hover:text-[#F2B84B] transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Visit & Hours */}
          <div className="lg:col-span-5">
            <h3 className="font-sans text-xs font-semibold tracking-[0.12em] text-white/55 mb-4">
              Visit &amp; Hours
            </h3>
            <div className="space-y-4 text-sm text-white/80">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#F2B84B] mt-1 shrink-0" aria-hidden="true" />
                <p className="leading-relaxed">{RESTAURANT_INFO.address}</p>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#F2B84B] shrink-0" aria-hidden="true" />
                <a
                  href={RESTAURANT_INFO.phoneHref}
                  className="hover:text-[#F2B84B] transition-colors tabular-nums"
                >
                  {RESTAURANT_INFO.phoneDisplay}
                </a>
              </div>
              <div className="pt-3 border-t border-white/10">
                <p className="text-xs font-semibold text-[#F2B84B]">Opening Hours</p>
                <p className="mt-1 tabular-nums">
                  {RESTAURANT_INFO.operatingDays}: {RESTAURANT_INFO.operatingHours}
                </p>
                <p className="text-xs text-white/55 mt-1 tabular-nums">
                  Average dining range: {RESTAURANT_INFO.priceRangeLabel} · Rated{' '}
                  {RESTAURANT_INFO.googleRating}/5 ({RESTAURANT_INFO.googleReviewCount} Google
                  reviews)
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/10 flex flex-col md:flex-row items-center justify-between gap-3 text-xs text-white/55 text-center md:text-left">
          <p>© 2026 NAMASTE DARBAR. All Rights Reserved.</p>
          <p>
            Designed &amp; Developed by{' '}
            <span className="font-semibold text-[#F2B84B] tracking-wide">
              GhostCode Dynamics
            </span>
          </p>
        </div>
      </div>
    </footer>
  );
}

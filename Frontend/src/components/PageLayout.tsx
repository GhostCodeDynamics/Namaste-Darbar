import type { ReactNode } from 'react';
import { BackToTop } from './BackToTop';
import { Footer } from './Footer';
import { Navbar } from './Navbar';

interface PageLayoutProps {
  eyebrow: string;
  title: string;
  subtitle?: string;
  children: ReactNode;
}

export function PageLayout({ eyebrow, title, subtitle, children }: PageLayoutProps) {
  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAF8] text-[#161412] overflow-x-clip">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#161412] focus:text-white focus:rounded-xl focus:text-sm focus:font-semibold"
      >
        Skip to main content
      </a>

      <Navbar />

      <main id="main-content" className="flex-1 min-w-0 pt-16 md:pt-[74px]">
        <section className="bg-[#161412] text-white relative overflow-hidden">
          <div
            aria-hidden="true"
            className="absolute -top-28 right-0 w-72 h-72 rounded-full bg-[#C83226]/20 blur-3xl"
          />
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 md:py-12">
            <p className="text-[10px] sm:text-xs font-semibold tracking-[0.24em] uppercase text-[#D99B26]">
              {eyebrow}
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl md:text-5xl font-semibold mt-1.5 leading-tight">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-2.5 text-xs sm:text-sm text-white/70 max-w-2xl leading-relaxed">
                {subtitle}
              </p>
            )}
          </div>
        </section>

        {children}
      </main>

      <Footer />
      <BackToTop />
    </div>
  );
}

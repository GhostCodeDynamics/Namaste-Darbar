import { useEffect } from 'react';
import { About } from '../components/About';
import { BackToTop } from '../components/BackToTop';
import { Contact } from '../components/Contact';
import { FeaturedMenu } from '../components/FeaturedMenu';
import { Footer } from '../components/Footer';
import { Gallery } from '../components/Gallery';
import { Hero } from '../components/Hero';
import { Navbar } from '../components/Navbar';
import { Reservation } from '../components/Reservation';
import { Reviews } from '../components/Reviews';
import { VisitUs } from '../components/VisitUs';
import { WhyChooseUs } from '../components/WhyChooseUs';

export function Home() {
  useEffect(() => {
    document.title = 'Namaste Darbar Tarapur – Royal Indian & Family Restaurant';
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAF8] text-[#161412] overflow-x-clip">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#161412] focus:text-white focus:rounded-xl focus:text-sm focus:font-semibold"
      >
        Skip to main content
      </a>

      <Navbar />

      <main id="main-content" className="flex-1">
        <Hero />
        <About />
        <FeaturedMenu />
        <WhyChooseUs />
        <Gallery />
        <Reviews />
        <VisitUs />
        <Reservation />
        <Contact />
      </main>

      <Footer />
      <BackToTop />
    </div>
  );
}

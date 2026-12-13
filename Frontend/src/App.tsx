import { useEffect, useState } from 'react';
import { QrAudio } from './components/QrAudio';
import { GooglePlaceProvider } from './context/GooglePlaceContext';
import { useRoute } from './lib/router';
import { AboutPage } from './pages/AboutPage';
import { ContactPage } from './pages/ContactPage';
import { GalleryPage } from './pages/GalleryPage';
import { Home } from './pages/Home';
import { MenuPage } from './pages/MenuPage';
import { QrRedirect } from './pages/QrRedirect';
import { ReservationPage } from './pages/ReservationPage';
import { ReviewsPage } from './pages/ReviewsPage';

export default function App() {
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);
  const path = useRoute();

  useEffect(() => {
    const handleQuotaExceeded = () => {
      setMapsQuotaExceeded(true);
    };
    window.addEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuotaExceeded);
  }, []);

  const page = path.startsWith('/q/') ? (
    <QrRedirect slug={path.slice(3)} />
  ) : path === '/about' ? (
    <AboutPage />
  ) : path === '/menu' ? (
    <MenuPage />
  ) : path === '/gallery' ? (
    <GalleryPage />
  ) : path === '/reviews' ? (
    <ReviewsPage />
  ) : path === '/contact' ? (
    <ContactPage />
  ) : path === '/reserve' || path === '/reservation' ? (
    <ReservationPage />
  ) : (
    <Home />
  );

  return (
    <GooglePlaceProvider>
      {mapsQuotaExceeded && (
        <div
          role="status"
          className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm"
        >
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}
      {page}
      <QrAudio hidden={path.startsWith('/q/')} />
    </GooglePlaceProvider>
  );
}

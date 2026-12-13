import { useEffect, useState } from 'react';
import { ArrowRight, QrCode } from 'lucide-react';
import { markQrScan, preloadQrAudio } from '../components/QrAudio';
import { API_BASE_URL } from '../data/menu';
import { RESTAURANT_INFO } from '../data/restaurant';
import { navigate } from '../lib/router';

/** Offline fallbacks used only when the backend cannot be reached. */
const FALLBACK_TARGETS: Record<string, string> = {
  menu: '/menu',
  review: RESTAURANT_INFO.googleReviewsUrl,
  book: '/#reservation',
};

function goToTarget(target: string) {
  markQrScan();
  try {
    const url = new URL(target, window.location.origin);
    if (url.origin === window.location.origin) {
      navigate(url.pathname + url.search + url.hash);
      return;
    }
    if (url.hostname === 'namastedarbar.vercel.app') {
      url.searchParams.set('qr', '1');
      window.location.replace(url.toString());
      return;
    }
  } catch {
    // Fall back to direct redirect below.
  }
  window.location.replace(target);
}

export function QrRedirect({ slug }: { slug: string }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    preloadQrAudio();

    let cancelled = false;
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 4000);

    fetch(`${API_BASE_URL}/api/links/${encodeURIComponent(slug)}`, {
      signal: controller.signal,
    })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error('no link'))))
      .then((data: { target?: string }) => {
        if (cancelled) return;
        if (data.target) {
          goToTarget(data.target);
        } else {
          setFailed(true);
        }
      })
      .catch(() => {
        if (cancelled) return;
        const fallback = FALLBACK_TARGETS[slug];
        if (fallback) {
          goToTarget(fallback);
        } else {
          setFailed(true);
        }
      })
      .finally(() => window.clearTimeout(timer));

    return () => {
      cancelled = true;
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [slug]);

  const fallback = FALLBACK_TARGETS[slug];

  return (
    <div className="min-h-[100dvh] bg-[#161412] text-white flex flex-col items-center justify-center px-4 sm:px-6 py-10 text-center overflow-x-clip">
      <div className="w-16 h-16 rounded-2xl bg-white/[0.06] ring-1 ring-white/10 flex items-center justify-center mb-6">
        <QrCode className="w-7 h-7 text-[#D99B26]" aria-hidden="true" />
      </div>

      {failed ? (
        <>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold">Ye QR link khul nahi paaya</h1>
          <p className="mt-2 text-sm text-white/60 max-w-sm">
            Internet check karein ya neeche se seedha aage badhein.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            {fallback && (
              <a
                href={fallback}
                onClick={() => markQrScan()}
                className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 text-sm font-semibold bg-[#C83226] hover:bg-[#A8241A] rounded-xl transition-colors"
              >
                Continue <ArrowRight className="w-4 h-4" />
              </a>
            )}
            <a
              href="/"
              className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 text-sm font-semibold bg-white/10 hover:bg-white/20 rounded-xl transition-colors"
            >
              Go to website
            </a>
          </div>
        </>
      ) : (
        <>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold">Namaste Darbar</h1>
          <p className="mt-2 text-sm text-white/60">Aapko aage le ja rahe hain…</p>
          <span
            aria-hidden="true"
            className="mt-6 w-5 h-5 rounded-full border-2 border-[#D99B26] border-t-transparent animate-spin"
          />
        </>
      )}
    </div>
  );
}

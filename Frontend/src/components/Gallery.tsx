import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Expand, ExternalLink, Instagram, Loader2, X } from 'lucide-react';
import { useGooglePlace, type PlacePhotoAttribution } from '../context/GooglePlaceContext';
import { API_BASE_URL, imageKitSrc } from '../data/menu';
import { GALLERY_PHOTOS, RESTAURANT_INFO } from '../data/restaurant';
import { ImageWithFallback } from './ImageWithFallback';

interface UploadedGalleryRecord {
  id: string;
  title: string;
  category: string;
  caption?: string;
  url: string;
}

interface DisplayPhotoItem {
  id: string;
  src: string;
  lightboxSrc: string;
  alt: string;
  title: string;
  category: string;
  caption: string;
  isLiveGooglePhoto: boolean;
  isOfficialUpload?: boolean;
  attributions: PlacePhotoAttribution[];
  sourceUri?: string;
}

export function Gallery() {
  const { photos: liveGooglePhotos, loading, place } = useGooglePlace();
  const [uploadedPhotos, setUploadedPhotos] = useState<UploadedGalleryRecord[]>([]);
  const [viewMode, setViewMode] = useState<'live' | 'curated'>('live');
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${API_BASE_URL}/api/gallery`, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { items?: UploadedGalleryRecord[] } | null) => {
        if (!controller.signal.aborted && Array.isArray(data?.items)) {
          setUploadedPhotos(data.items);
        }
      })
      .catch(() => {
        // Fallback silently to bundled/Google photos if backend is unreachable.
      });
    return () => controller.abort();
  }, []);

  const officialUploadedPhotos = useMemo(() => {
    const adminManaged: DisplayPhotoItem[] = uploadedPhotos.map((photo) => ({
      id: `ik-${photo.id}`,
      src: imageKitSrc(photo.url, 'w-800,h-600,fo-auto'),
      lightboxSrc: imageKitSrc(photo.url, 'w-1400,fo-auto'),
      alt: photo.caption || `${photo.title} at Namaste Darbar, Tarapur`,
      title: photo.title,
      category: photo.category || 'Official Restaurant Photo',
      caption: photo.caption || 'Official photo from Namaste Darbar, Tarapur.',
      isLiveGooglePhoto: false,
      isOfficialUpload: true,
      attributions: [],
    }));

    const bundledOfficial: DisplayPhotoItem[] = GALLERY_PHOTOS.filter((photo) => !photo.isIllustrative).map(
      (photo): DisplayPhotoItem => ({
        id: `official-${photo.id}`,
        src: photo.src,
        lightboxSrc: photo.src,
        alt: photo.alt,
        title: photo.title,
        category: 'Official Restaurant Photo',
        caption: photo.caption,
        isLiveGooglePhoto: false,
        isOfficialUpload: true,
        attributions: [],
      }),
    );

    return [...adminManaged, ...bundledOfficial];
  }, [uploadedPhotos]);

  const hasLivePhotos = liveGooglePhotos.length > 0;
  const effectiveMode = hasLivePhotos ? viewMode : 'curated';

  const displayPhotos: DisplayPhotoItem[] = useMemo(() => {
    if (effectiveMode === 'live' && hasLivePhotos) {
      const liveMapped: DisplayPhotoItem[] = liveGooglePhotos.map((photo, idx) => ({
        id: photo.id,
        src: photo.src,
        lightboxSrc: photo.lightboxSrc,
        alt: `Namaste Darbar Tarapur real photograph ${idx + 1}`,
        title: `Namaste Darbar — Photo ${idx + 1}`,
        category: 'Google Maps Listing',
        caption: 'Authentic photograph from the Namaste Darbar Google Maps listing in Tarapur, Bihar.',
        isLiveGooglePhoto: true,
        attributions: photo.authorAttributions,
        sourceUri: photo.googleMapsURI || place?.googleMapsURI,
      }));
      return [...officialUploadedPhotos, ...liveMapped];
    }

    const curated = GALLERY_PHOTOS.map((photo) => ({
      id: photo.id,
      src: photo.src,
      lightboxSrc: photo.src,
      alt: photo.alt,
      title: photo.title,
      category: photo.isIllustrative ? photo.category : 'Official Restaurant Photo',
      caption: photo.caption,
      isLiveGooglePhoto: false,
      isOfficialUpload: !photo.isIllustrative,
      attributions: [],
    }));

    const adminOnly = officialUploadedPhotos.filter((item) => item.id.startsWith('ik-'));
    return [...adminOnly, ...curated];
  }, [effectiveMode, hasLivePhotos, liveGooglePhotos, officialUploadedPhotos, place?.googleMapsURI]);

  useEffect(() => {
    setActiveIndex(null);
  }, [effectiveMode]);

  const activePhoto =
    activeIndex !== null && activeIndex < displayPhotos.length
      ? displayPhotos[activeIndex]
      : null;

  const showPrevious = () => {
    setActiveIndex((prev) =>
      prev === null ? null : (prev - 1 + displayPhotos.length) % displayPhotos.length
    );
  };

  const showNext = () => {
    setActiveIndex((prev) => (prev === null ? null : (prev + 1) % displayPhotos.length));
  };

  useEffect(() => {
    if (activeIndex === null) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveIndex(null);
      if (e.key === 'ArrowLeft') showPrevious();
      if (e.key === 'ArrowRight') showNext();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeIndex, displayPhotos.length]);

  const googleListingUrl = place?.googleMapsURI || RESTAURANT_INFO.googleMapsFallbackUrl;

  return (
    <section id="gallery" aria-labelledby="gallery-heading" className="bg-white py-16 md:py-28">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-[#C83226] mb-3">
              {hasLivePhotos ? 'Real Food & Venue Photos' : 'Gallery'}
            </p>
            <h2
              id="gallery-heading"
              className="font-serif text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold text-[#161412] leading-[1.12] tracking-[-0.015em]"
            >
              Inside Namaste Darbar
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {hasLivePhotos && (
              <div
                role="tablist"
                aria-label="Gallery photo source"
                className="inline-flex items-center bg-[#F4F2EE] p-1 rounded-xl"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={effectiveMode === 'live'}
                  onClick={() => setViewMode('live')}
                  className={`min-h-[38px] px-4 py-1.5 text-xs font-semibold transition-all whitespace-nowrap rounded-lg cursor-pointer tabular-nums ${
                    effectiveMode === 'live'
                      ? 'bg-[#161412] text-white'
                      : 'text-[#5C5650] hover:text-[#161412]'
                  }`}
                >
                  Real Photos ({officialUploadedPhotos.length + liveGooglePhotos.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={effectiveMode === 'curated'}
                  onClick={() => setViewMode('curated')}
                  className={`min-h-[38px] px-4 py-1.5 text-xs font-semibold transition-all whitespace-nowrap rounded-lg cursor-pointer ${
                    effectiveMode === 'curated'
                      ? 'bg-[#161412] text-white'
                      : 'text-[#5C5650] hover:text-[#161412]'
                  }`}
                >
                  Highlights
                </button>
              </div>
            )}

            <a
              href={RESTAURANT_INFO.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 text-sm font-semibold text-[#161412] bg-[#F4F2EE] hover:bg-[#161412] hover:text-white transition-colors rounded-xl whitespace-nowrap shrink-0"
            >
              <Instagram className="w-4 h-4" aria-hidden="true" />
              <span>{RESTAURANT_INFO.instagramHandle}</span>
            </a>
          </div>
        </div>

        {loading && !hasLivePhotos && (
          <div className="mb-6 flex items-center gap-2 text-xs text-[#5C5650]">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C83226]" aria-hidden="true" />
            <span>Loading real photos from Namaste Darbar’s Google Maps listing…</span>
          </div>
        )}

        {/* Crisp Rounded-2xl Photo Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {displayPhotos.map((photo, index) => {
            const firstAttr = photo.attributions[0];
            return (
              <figure
                key={photo.id}
                className="group bg-[#FAFAF8] rounded-2xl overflow-hidden flex flex-col shadow-[0_2px_10px_rgba(22,20,18,0.04)] hover:shadow-[0_12px_28px_rgba(22,20,18,0.08)] transition-shadow duration-200"
              >
                <button
                  type="button"
                  onClick={() => setActiveIndex(index)}
                  aria-label={`Open ${photo.title} in lightbox`}
                  className="relative w-full text-left overflow-hidden bg-[#F4F2EE] aspect-[4/3] cursor-pointer"
                >
                  <ImageWithFallback
                    src={photo.src}
                    alt={photo.alt}
                    fallbackTitle={photo.title}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute top-3.5 right-3.5 w-9 h-9 rounded-xl flex items-center justify-center bg-black/55 backdrop-blur-xs text-white opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-200">
                    <Expand className="w-4 h-4" aria-hidden="true" />
                  </div>
                  {!photo.isLiveGooglePhoto && (
                    <>
                      <div
                        aria-hidden="true"
                        className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/70 via-black/25 to-transparent"
                      />
                      <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                        <p className="text-[11px] font-medium text-white/80">{photo.category}</p>
                        <p className="font-serif text-lg sm:text-xl font-semibold mt-0.5">
                          {photo.title}
                        </p>
                      </div>
                    </>
                  )}
                </button>

                {photo.isLiveGooglePhoto && (
                  <figcaption className="px-4 py-3 text-xs text-[#5C5650] flex items-center justify-between gap-2">
                    <span className="truncate">
                      {firstAttr ? (
                        <>
                          Photo by{' '}
                          {firstAttr.uri ? (
                            <a
                              href={firstAttr.uri}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-medium text-[#161412] underline underline-offset-2 hover:text-[#C83226]"
                            >
                              {firstAttr.displayName}
                            </a>
                          ) : (
                            <span className="font-medium text-[#161412]">
                              {firstAttr.displayName}
                            </span>
                          )}
                        </>
                      ) : (
                        'Namaste Darbar, Tarapur'
                      )}
                    </span>
                    <span className="text-[#C83226] font-medium shrink-0">Google Maps</span>
                  </figcaption>
                )}
              </figure>
            );
          })}
        </div>

        {/* Clean Source Footer */}
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#5C5650] pt-5 border-t border-black/[0.06]">
          <p>
            {effectiveMode === 'live' && hasLivePhotos
              ? 'Live photos sourced directly from Namaste Darbar’s Google Business Profile alongside official dish photos.'
              : 'Follow @namastedarbar on Instagram for daily dishes and real-time updates.'}
          </p>

          <a
            href={googleListingUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-semibold text-[#161412] hover:text-[#C83226] underline underline-offset-2 whitespace-nowrap shrink-0"
          >
            <span>See all photos on Google Maps</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>

      {/* Sleek Lightbox Modal */}
      {activePhoto && activeIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Image lightbox: ${activePhoto.title}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#161412]/90 backdrop-blur-xs p-2.5 sm:p-8"
          onClick={() => setActiveIndex(null)}
        >
          <div
            className="relative max-w-5xl w-full max-h-[92dvh] flex flex-col bg-[#161412] rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xl border border-white/10"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 sm:px-5 py-3 border-b border-white/10 text-white shrink-0">
              <div className="flex items-center gap-2 sm:gap-3 text-xs sm:text-sm min-w-0">
                <span className="text-[#F2B84B] font-semibold tabular-nums shrink-0">
                  {activeIndex + 1} / {displayPhotos.length}
                </span>
                <span aria-hidden="true" className="text-white/30 shrink-0">
                  ·
                </span>
                <span className="text-white/80 truncate">{activePhoto.category}</span>
              </div>
              <button
                type="button"
                onClick={() => setActiveIndex(null)}
                aria-label="Close lightbox"
                className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center text-white hover:bg-white/20 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative bg-black flex items-center justify-center min-h-0 flex-1 overflow-hidden">
              <ImageWithFallback
                src={activePhoto.lightboxSrc}
                alt={activePhoto.alt}
                fallbackTitle={activePhoto.title}
                className="max-h-[58dvh] sm:max-h-[68vh] w-full object-contain"
              />

              {displayPhotos.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={showPrevious}
                    aria-label="Previous photograph"
                    className="absolute left-2.5 sm:left-4 top-1/2 -translate-y-1/2 w-9 h-9 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center bg-black/70 hover:bg-[#C83226] text-white transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>

                  <button
                    type="button"
                    onClick={showNext}
                    aria-label="Next photograph"
                    className="absolute right-2.5 sm:right-4 top-1/2 -translate-y-1/2 w-9 h-9 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center bg-black/70 hover:bg-[#C83226] text-white transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            <div className="px-4 sm:px-6 py-3 sm:py-4 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-2 shrink-0">
              <div>
                <h3 className="font-serif text-xl font-semibold text-white">
                  {activePhoto.title}
                </h3>
                <p className="text-xs sm:text-sm text-white/70 mt-0.5">{activePhoto.caption}</p>
              </div>

              {activePhoto.isLiveGooglePhoto ? (
                <div className="text-xs text-[#F2B84B] shrink-0">
                  {activePhoto.attributions.length > 0 ? (
                    <span>
                      Photo by{' '}
                      {activePhoto.attributions[0].uri ? (
                        <a
                          href={activePhoto.attributions[0].uri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="underline underline-offset-2 hover:text-white"
                        >
                          {activePhoto.attributions[0].displayName}
                        </a>
                      ) : (
                        activePhoto.attributions[0].displayName
                      )}{' '}
                      · Google Maps
                    </span>
                  ) : (
                    <span>Via Google Maps</span>
                  )}
                </div>
              ) : activePhoto.isOfficialUpload ? (
                <span className="text-[11px] text-[#F2B84B] font-medium shrink-0">
                  Official Photo · Namaste Darbar
                </span>
              ) : (
                <span className="text-[11px] text-white/60 shrink-0">Illustrative visual</span>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

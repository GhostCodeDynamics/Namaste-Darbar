import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useGooglePlace, type PlacePhotoAttribution } from '../context/GooglePlaceContext';
import {
  ABOUT_IMAGE,
  COMMUNITY_HIGHLIGHTS,
  RESTAURANT_INFO,
  RESTAURANT_SERVICES,
} from '../data/restaurant';
import { ImageWithFallback } from './ImageWithFallback';

interface AboutVisualSlide {
  src: string;
  alt: string;
  isLiveGooglePhoto: boolean;
  attribution: PlacePhotoAttribution | null;
}

export function About() {
  const { photos } = useGooglePlace();
  const [slideIndex, setSlideIndex] = useState(0);

  const slides: AboutVisualSlide[] = useMemo(() => {
    const items: AboutVisualSlide[] = [
      {
        src: ABOUT_IMAGE,
        alt: 'Warm Indian family dining table with brass handi biryani, copper curries, and garlic naan',
        isLiveGooglePhoto: false,
        attribution: null,
      },
    ];

    const alternateLivePhotos = photos.length > 1 ? photos.slice(1, 5) : [];
    for (const photo of alternateLivePhotos) {
      items.push({
        src: photo.src,
        alt: 'Real photograph of Namaste Darbar restaurant in Tarapur, Bihar',
        isLiveGooglePhoto: true,
        attribution: photo.authorAttributions[0] ?? null,
      });
    }

    return items;
  }, [photos]);

  const safeIndex = slideIndex < slides.length ? slideIndex : 0;
  const activeSlide = slides[safeIndex];

  const showPrev = () => {
    setSlideIndex((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const showNext = () => {
    setSlideIndex((prev) => (prev + 1) % slides.length);
  };

  return (
    <section id="about" className="bg-white py-16 md:py-28">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-stretch">
          {/* Left Photo Column — Clean Rounded-3xl Visual First */}
          <div className="lg:col-span-6 flex flex-col">
            <figure className="flex-1 flex flex-col">
              <div className="relative flex-1 aspect-[4/3] sm:aspect-auto sm:min-h-[380px] lg:min-h-[480px] rounded-3xl overflow-hidden bg-[#F4F2EE]">
                <ImageWithFallback
                  key={activeSlide.src}
                  src={activeSlide.src}
                  alt={activeSlide.alt}
                  fallbackTitle="Warm Family Dining at Namaste Darbar"
                  className="w-full h-full object-cover"
                />
              </div>

              <figcaption className="pt-3.5 px-1 flex flex-wrap items-center justify-between gap-2 text-xs text-[#5C5650]">
                {activeSlide.isLiveGooglePhoto ? (
                  <span className="truncate">
                    {activeSlide.attribution ? (
                      <>
                        Photo by{' '}
                        {activeSlide.attribution.uri ? (
                          <a
                            href={activeSlide.attribution.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-medium text-[#161412] underline underline-offset-2 hover:text-[#C83226]"
                          >
                            {activeSlide.attribution.displayName}
                          </a>
                        ) : (
                          <span className="font-medium text-[#161412]">
                            {activeSlide.attribution.displayName}
                          </span>
                        )}{' '}
                        · Google Maps
                      </>
                    ) : (
                      'Real photo of Namaste Darbar · Google Maps'
                    )}
                  </span>
                ) : (
                  <span>Family dining spread · Tarapur Main Market</span>
                )}

                {slides.length > 1 && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-[11px] font-medium text-[#5C5650] tabular-nums mr-1">
                      {safeIndex + 1} / {slides.length}
                    </span>
                    <button
                      type="button"
                      onClick={showPrev}
                      aria-label="Previous restaurant photo"
                      className="w-8 h-8 flex items-center justify-center rounded-lg bg-[#F4F2EE] text-[#161412] hover:bg-[#161412] hover:text-white transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={showNext}
                      aria-label="Next restaurant photo"
                      className="w-8 h-8 flex items-center justify-center rounded-lg bg-[#F4F2EE] text-[#161412] hover:bg-[#161412] hover:text-white transition-colors cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </figcaption>
            </figure>
          </div>

          {/* Right Editorial Story Column */}
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-sm font-medium text-[#C83226] mb-3">About Namaste Darbar</p>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold text-[#161412] leading-[1.12] tracking-[-0.015em]">
              A Taste of Tradition, A Touch of Royalty
            </h2>

            <div className="mt-6 space-y-4 text-base text-[#5C5650] leading-relaxed">
              <p>
                Right in the heart of Tarapur Main Market in front of Shiv Market,{' '}
                <strong className="font-semibold text-[#161412]">Namaste Darbar</strong> brings
                together comforting home-style Indian cooking and welcoming hospitality for every
                generation.
              </p>
              <p>
                From aromatic handi biryani and rich North Indian curries to freshly made rolls,
                momos, and evening snacks, every plate is crafted for bold flavor, generous
                portions, and comfortable value at{' '}
                <span className="font-medium text-[#161412] tabular-nums">
                  {RESTAURANT_INFO.priceRangeLabel}
                </span>
                .
              </p>
            </div>

            {/* Clean Scannable Services Grid */}
            <dl className="mt-8 pt-7 border-t border-black/[0.08] grid grid-cols-2 sm:grid-cols-3 gap-x-5 gap-y-4">
              {RESTAURANT_SERVICES.map((service) => (
                <div key={service.id}>
                  <dt className="text-sm font-semibold text-[#161412]">{service.label}</dt>
                  {service.note && (
                    <dd className="text-xs text-[#5C5650] mt-0.5">{service.note}</dd>
                  )}
                </div>
              ))}
            </dl>

            {/* Soft Stone Community Highlights */}
            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {COMMUNITY_HIGHLIGHTS.map((item) => (
                <div key={item.id} className="rounded-2xl bg-[#F4F2EE] p-4">
                  <p className="text-xs font-medium text-[#C83226]">{item.role}</p>
                  <p className="font-serif text-lg font-semibold text-[#161412] mt-0.5">
                    {item.title}
                  </p>
                  <p className="text-xs text-[#5C5650] mt-1 leading-relaxed">{item.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

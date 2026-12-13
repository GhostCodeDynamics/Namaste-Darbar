import { Clock, MapPin, MessageCircle, Navigation, Phone } from 'lucide-react';
import { useGooglePlace } from '../context/GooglePlaceContext';
import { buildWhatsAppUrl, RESTAURANT_INFO, WHATSAPP_MESSAGES } from '../data/restaurant';
import { RestaurantMap } from './RestaurantMap';

export function VisitUs() {
  const { place } = useGooglePlace();

  const directionsHref = place?.googleMapsURI || RESTAURANT_INFO.googleDirectionsFallbackUrl;

  return (
    <section id="visit" aria-labelledby="visit-heading" className="bg-white py-16 md:py-28">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-10 md:mb-12">
          <p className="text-sm font-medium text-[#C83226] mb-3">Visit Our Restaurant</p>
          <h2
            id="visit-heading"
            className="font-serif text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold text-[#161412] leading-[1.12] tracking-[-0.015em]"
          >
            We Welcome You to Namaste Darbar
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Clean Location Details Card */}
          <div className="lg:col-span-5 bg-[#FAFAF8] rounded-3xl p-5 sm:p-9 flex flex-col justify-between">
            <div className="space-y-6">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-[#C83226] mb-2">
                  <MapPin className="w-4 h-4" aria-hidden="true" />
                  <span>Address</span>
                </div>
                <p className="text-base text-[#161412] font-medium leading-relaxed">
                  {RESTAURANT_INFO.address}
                </p>
              </div>

              <div className="pt-6 border-t border-black/[0.07]">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#C83226] mb-2">
                  <Clock className="w-4 h-4" aria-hidden="true" />
                  <span>Opening Hours</span>
                </div>
                <p className="text-base font-semibold text-[#161412] tabular-nums">
                  {RESTAURANT_INFO.operatingHours}
                </p>
                <p className="text-sm text-[#5C5650] mt-0.5">{RESTAURANT_INFO.operatingDays}</p>
                <p className="text-xs text-[#5C5650] mt-1.5">{RESTAURANT_INFO.hoursNote}</p>
              </div>

              <div className="pt-6 border-t border-black/[0.07]">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#C83226] mb-2">
                  <Phone className="w-4 h-4" aria-hidden="true" />
                  <span>Phone &amp; Orders</span>
                </div>
                <a
                  href={RESTAURANT_INFO.phoneHref}
                  className="text-lg font-semibold text-[#161412] hover:text-[#C83226] transition-colors tabular-nums"
                >
                  {RESTAURANT_INFO.phoneDisplay}
                </a>
                <p className="text-xs text-[#5C5650] mt-1">
                  Dine-in enquiries, takeaway parcels, and local Tarapur delivery.
                </p>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-black/[0.07] flex flex-col gap-3">
              <a
                href={directionsHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-3 text-sm font-semibold text-white bg-[#C83226] hover:bg-[#A8241A] transition-colors rounded-xl"
              >
                <Navigation className="w-4 h-4" aria-hidden="true" />
                <span>Get Directions</span>
              </a>

              <div className="grid grid-cols-2 gap-3">
                <a
                  href={RESTAURANT_INFO.phoneHref}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 sm:px-4 py-2.5 text-sm font-semibold text-[#161412] bg-white border border-black/[0.1] hover:bg-[#F4F2EE] transition-colors rounded-xl whitespace-nowrap"
                >
                  <Phone className="w-4 h-4 text-[#C83226]" aria-hidden="true" />
                  <span>Call Now</span>
                </a>

                <a
                  href={buildWhatsAppUrl(WHATSAPP_MESSAGES.general)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 sm:px-4 py-2.5 text-sm font-semibold text-[#161412] bg-white border border-black/[0.1] hover:bg-[#F4F2EE] transition-colors rounded-xl whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4 text-[#C83226]" aria-hidden="true" />
                  <span>WhatsApp</span>
                </a>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 flex flex-col">
            <RestaurantMap />
          </div>
        </div>
      </div>
    </section>
  );
}

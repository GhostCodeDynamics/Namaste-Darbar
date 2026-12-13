import { Clock, Instagram, MapPin, MessageCircle, Navigation, Phone } from 'lucide-react';
import { buildWhatsAppUrl, RESTAURANT_INFO, WHATSAPP_MESSAGES } from '../data/restaurant';

export function Contact() {
  return (
    <section id="contact" aria-labelledby="contact-heading" className="bg-white py-20 md:py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-sm font-medium text-[#C83226] mb-3">Contact Us</p>
          <h2
            id="contact-heading"
            className="font-serif text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold text-[#161412] leading-[1.12] tracking-[-0.015em]"
          >
            Connect with Namaste Darbar
          </h2>
          <p className="mt-3 text-base text-[#5C5650]">
            Reach out directly for table enquiries, fresh takeaway orders, delivery availability, or
            family gatherings in Tarapur.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {/* Phone */}
          <div className="rounded-2xl bg-[#FAFAF8] p-6 flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-xl bg-[#FDF2F0] flex items-center justify-center mb-4">
                <Phone className="w-5 h-5 text-[#C83226]" aria-hidden="true" />
              </div>
              <h3 className="font-serif text-xl font-semibold text-[#161412]">Phone</h3>
              <p className="text-sm text-[#5C5650] mt-1.5">
                Speak directly with our team for immediate assistance.
              </p>
            </div>
            <a
              href={RESTAURANT_INFO.phoneHref}
              className="mt-5 inline-flex items-center text-sm font-semibold text-[#C83226] hover:underline underline-offset-4 tabular-nums"
            >
              {RESTAURANT_INFO.phoneDisplay}
            </a>
          </div>

          {/* WhatsApp */}
          <div className="rounded-2xl bg-[#FAFAF8] p-6 flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-xl bg-[#FDF2F0] flex items-center justify-center mb-4">
                <MessageCircle className="w-5 h-5 text-[#C83226]" aria-hidden="true" />
              </div>
              <h3 className="font-serif text-xl font-semibold text-[#161412]">WhatsApp</h3>
              <p className="text-sm text-[#5C5650] mt-1.5">
                Ask for live menu prices, parcels, or table bookings.
              </p>
            </div>
            <a
              href={buildWhatsAppUrl(WHATSAPP_MESSAGES.general)}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex items-center text-sm font-semibold text-[#C83226] hover:underline underline-offset-4"
            >
              Chat on WhatsApp
            </a>
          </div>

          {/* Instagram */}
          <div className="rounded-2xl bg-[#FAFAF8] p-6 flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-xl bg-[#FDF2F0] flex items-center justify-center mb-4">
                <Instagram className="w-5 h-5 text-[#C83226]" aria-hidden="true" />
              </div>
              <h3 className="font-serif text-xl font-semibold text-[#161412]">Instagram</h3>
              <p className="text-sm text-[#5C5650] mt-1.5">
                Follow our official profile for fresh updates and events.
              </p>
            </div>
            <a
              href={RESTAURANT_INFO.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex items-center text-sm font-semibold text-[#C83226] hover:underline underline-offset-4"
            >
              {RESTAURANT_INFO.instagramHandle}
            </a>
          </div>

          {/* Address & Hours */}
          <div className="rounded-2xl bg-[#FAFAF8] p-6 flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-xl bg-[#FDF2F0] flex items-center justify-center mb-4">
                <MapPin className="w-5 h-5 text-[#C83226]" aria-hidden="true" />
              </div>
              <h3 className="font-serif text-xl font-semibold text-[#161412]">Location &amp; Hours</h3>
              <p className="text-sm text-[#5C5650] mt-1.5 leading-relaxed">
                {RESTAURANT_INFO.landmark}, {RESTAURANT_INFO.shortLocation} 813221
              </p>
              <p className="text-xs text-[#161412] font-medium mt-2 inline-flex items-center gap-1.5 tabular-nums">
                <Clock className="w-3.5 h-3.5 text-[#C83226]" aria-hidden="true" />
                <span>{RESTAURANT_INFO.operatingHours}</span>
              </p>
            </div>
            <a
              href={RESTAURANT_INFO.googleDirectionsFallbackUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#C83226] hover:underline underline-offset-4"
            >
              <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Google Maps Directions</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

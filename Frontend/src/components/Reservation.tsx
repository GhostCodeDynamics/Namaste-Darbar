import { useState, type FormEvent } from 'react';
import { Calendar, CheckCircle2, Clock, MessageCircle, Phone, Users } from 'lucide-react';
import { buildWhatsAppUrl, RESTAURANT_INFO, WHATSAPP_MESSAGES } from '../data/restaurant';
import { submitBooking } from '../lib/api';

const TIME_SLOTS = [
  '11:00 AM',
  '12:00 PM',
  '1:00 PM',
  '2:00 PM',
  '3:00 PM',
  '5:00 PM',
  '6:00 PM',
  '7:00 PM',
  '7:30 PM',
  '8:00 PM',
  '8:30 PM',
  '9:00 PM',
];

const GUEST_OPTIONS = [
  '1 Guest',
  '2 Guests',
  '3 Guests',
  '4 Guests',
  '5 Guests',
  '6 Guests',
  '7–10 Guests',
  '10+ Family Group',
];

function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

interface ReservationFormState {
  name: string;
  phone: string;
  date: string;
  time: string;
  guests: string;
  specialRequest: string;
}

export function Reservation() {
  const today = getTodayIsoDate();

  const [form, setForm] = useState<ReservationFormState>({
    name: '',
    phone: '',
    date: today,
    time: '7:30 PM',
    guests: '4 Guests',
    specialRequest: '',
  });
  const [errors, setErrors] = useState<Partial<Record<keyof ReservationFormState, string>>>({});
  const [submittedDetails, setSubmittedDetails] = useState<ReservationFormState | null>(null);

  const validate = (): boolean => {
    const nextErrors: Partial<Record<keyof ReservationFormState, string>> = {};
    if (!form.name.trim() || form.name.trim().length < 2) {
      nextErrors.name = 'Please enter your full name.';
    }
    const digitsOnly = form.phone.replace(/\D/g, '');
    if (digitsOnly.length < 10) {
      nextErrors.phone = 'Please enter a valid 10-digit phone number.';
    }
    if (!form.date) {
      nextErrors.date = 'Please select your preferred date.';
    }
    if (!form.time) {
      nextErrors.time = 'Please choose a preferred dining time.';
    }
    if (!form.guests) {
      nextErrors.guests = 'Please select the number of guests.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!validate()) return;
    // Also save the request in the restaurant dashboard (admin panel).
    // If the backend is unreachable the WhatsApp flow below still works.
    void submitBooking({
      name: form.name.trim(),
      phone: form.phone.trim(),
      date: form.date,
      time: form.time,
      guests: form.guests,
      notes: form.specialRequest.trim(),
    });
    setSubmittedDetails({ ...form });
  };

  const whatsappReservationHref = submittedDetails
    ? buildWhatsAppUrl(WHATSAPP_MESSAGES.reservation(submittedDetails))
    : buildWhatsAppUrl(WHATSAPP_MESSAGES.general);

  return (
    <section
      id="reservation"
      aria-labelledby="reservation-heading"
      className="bg-[#F4F2EE] py-16 md:py-28"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          {/* Left Editorial Intro */}
          <div className="lg:col-span-5">
            <p className="text-sm font-medium text-[#C83226] mb-3">Table Reservation</p>
            <h2
              id="reservation-heading"
              className="font-serif text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold text-[#161412] leading-[1.12] tracking-[-0.015em]"
            >
              Reserve Your Family Table
            </h2>
            <p className="mt-4 text-base text-[#5C5650] leading-relaxed">
              Planning a family dinner, birthday gathering, or group meal in Tarapur? Fill in your
              details to send a ready-to-confirm request directly to Namaste Darbar on WhatsApp.
            </p>

            <div className="mt-8 space-y-4 pt-6 border-t border-black/[0.08] text-sm">
              <div className="flex items-start gap-3">
                <Clock className="w-4 h-4 text-[#C83226] mt-1 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[#161412]">Daily Dining Hours</p>
                  <p className="text-[#5C5650] tabular-nums">
                    {RESTAURANT_INFO.operatingHours} ({RESTAURANT_INFO.operatingDays})
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-[#C83226] mt-1 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[#161412]">Direct Confirmation Desk</p>
                  <a
                    href={RESTAURANT_INFO.phoneHref}
                    className="text-[#C83226] font-semibold hover:underline tabular-nums"
                  >
                    {RESTAURANT_INFO.phoneDisplay}
                  </a>
                </div>
              </div>
            </div>

            <p className="mt-6 text-xs text-[#5C5650] bg-white rounded-2xl p-4 leading-relaxed">
              <strong className="text-[#161412]">Please note:</strong> Submitting an enquiry does
              not automatically confirm a table. Our restaurant team will confirm availability via
              WhatsApp or phone call.
            </p>
          </div>

          {/* Right Crisp White Form Card */}
          <div className="lg:col-span-7 bg-white rounded-3xl p-5 sm:p-9 shadow-[0_8px_30px_rgba(22,20,18,0.06)] min-w-0">
            {submittedDetails ? (
              <div className="space-y-6">
                <div className="flex items-start gap-3 pb-5 border-b border-black/[0.07]">
                  <CheckCircle2 className="w-6 h-6 text-[#157347] shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-[#161412]">
                      Reservation Enquiry Ready
                    </h3>
                    <p className="text-sm text-[#5C5650] mt-1">
                      Tap below to send your prefilled request to Namaste Darbar on WhatsApp. Your
                      request is also saved in the restaurant&apos;s booking dashboard. Your table is
                      confirmed once our team replies.
                    </p>
                  </div>
                </div>

                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#FAFAF8] rounded-2xl p-5 text-sm">
                  <div>
                    <dt className="text-xs text-[#5C5650]">Guest Name</dt>
                    <dd className="font-semibold text-[#161412] mt-0.5">{submittedDetails.name}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#5C5650]">Phone Number</dt>
                    <dd className="font-semibold text-[#161412] mt-0.5 tabular-nums">
                      {submittedDetails.phone}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#5C5650]">Date &amp; Time</dt>
                    <dd className="font-semibold text-[#161412] mt-0.5 tabular-nums">
                      {submittedDetails.date} · {submittedDetails.time}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#5C5650]">Party Size</dt>
                    <dd className="font-semibold text-[#161412] mt-0.5">{submittedDetails.guests}</dd>
                  </div>
                  {submittedDetails.specialRequest.trim() && (
                    <div className="sm:col-span-2 pt-2 border-t border-black/[0.06]">
                      <dt className="text-xs text-[#5C5650]">Special Request</dt>
                      <dd className="text-[#161412] mt-0.5">{submittedDetails.specialRequest}</dd>
                    </div>
                  )}
                </dl>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <a
                    href={whatsappReservationHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 text-sm sm:text-base font-semibold text-white bg-[#C83226] hover:bg-[#A8241A] transition-colors rounded-xl"
                  >
                    <MessageCircle className="w-4 h-4" aria-hidden="true" />
                    <span>Send Request via WhatsApp</span>
                  </a>

                  <a
                    href={RESTAURANT_INFO.phoneHref}
                    className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-3 text-sm font-semibold text-[#161412] bg-[#F4F2EE] hover:bg-[#EAE6DF] transition-colors rounded-xl whitespace-nowrap"
                  >
                    <Phone className="w-4 h-4 text-[#C83226]" aria-hidden="true" />
                    <span>Call Restaurant</span>
                  </a>
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => setSubmittedDetails(null)}
                    className="text-xs font-semibold text-[#5C5650] hover:text-[#161412] underline underline-offset-2 cursor-pointer"
                  >
                    Edit reservation details
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="res-name"
                      className="block text-xs font-semibold text-[#161412] mb-1.5"
                    >
                      Customer Name *
                    </label>
                    <input
                      id="res-name"
                      name="name"
                      type="text"
                      required
                      autoComplete="name"
                      placeholder="Your full name"
                      value={form.name}
                      onChange={(e) => {
                        setForm((prev) => ({ ...prev, name: e.target.value }));
                        if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                      }}
                      className="w-full min-h-[46px] px-4 py-2.5 text-sm bg-[#FAFAF8] border border-black/[0.1] focus:border-[#C83226] focus:bg-white rounded-xl text-[#161412] placeholder:text-[#5C5650]/60 transition-colors"
                    />
                    {errors.name && (
                      <p role="alert" className="mt-1 text-xs text-[#C83226] font-medium">
                        {errors.name}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="res-phone"
                      className="block text-xs font-semibold text-[#161412] mb-1.5"
                    >
                      Phone Number *
                    </label>
                    <input
                      id="res-phone"
                      name="phone"
                      type="tel"
                      required
                      autoComplete="tel"
                      placeholder="+91 98XXX XXXXX"
                      value={form.phone}
                      onChange={(e) => {
                        setForm((prev) => ({ ...prev, phone: e.target.value }));
                        if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined }));
                      }}
                      className="w-full min-h-[46px] px-4 py-2.5 text-sm bg-[#FAFAF8] border border-black/[0.1] focus:border-[#C83226] focus:bg-white rounded-xl text-[#161412] placeholder:text-[#5C5650]/60 tabular-nums transition-colors"
                    />
                    {errors.phone && (
                      <p role="alert" className="mt-1 text-xs text-[#C83226] font-medium">
                        {errors.phone}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label
                      htmlFor="res-date"
                      className="flex items-center gap-1.5 text-xs font-semibold text-[#161412] mb-1.5"
                    >
                      <Calendar className="w-3.5 h-3.5 text-[#C83226]" aria-hidden="true" />
                      <span>Date *</span>
                    </label>
                    <input
                      id="res-date"
                      name="date"
                      type="date"
                      min={today}
                      required
                      value={form.date}
                      onChange={(e) => {
                        setForm((prev) => ({ ...prev, date: e.target.value }));
                        if (errors.date) setErrors((prev) => ({ ...prev, date: undefined }));
                      }}
                      className="w-full min-w-0 max-w-full appearance-none min-h-[46px] px-3.5 py-2.5 text-sm bg-[#FAFAF8] border border-black/[0.1] focus:border-[#C83226] focus:bg-white rounded-xl text-[#161412] tabular-nums transition-colors"
                    />
                    {errors.date && (
                      <p role="alert" className="mt-1 text-xs text-[#C83226] font-medium">
                        {errors.date}
                      </p>
                    )}
                  </div>

                  <div className="min-w-0">
                    <label
                      htmlFor="res-time"
                      className="flex items-center gap-1.5 text-xs font-semibold text-[#161412] mb-1.5"
                    >
                      <Clock className="w-3.5 h-3.5 text-[#C83226]" aria-hidden="true" />
                      <span>Preferred Time *</span>
                    </label>
                    <select
                      id="res-time"
                      name="time"
                      value={form.time}
                      onChange={(e) => setForm((prev) => ({ ...prev, time: e.target.value }))}
                      className="w-full min-w-0 max-w-full min-h-[46px] px-3.5 py-2.5 text-sm bg-[#FAFAF8] border border-black/[0.1] focus:border-[#C83226] focus:bg-white rounded-xl text-[#161412] tabular-nums transition-colors"
                    >
                      {TIME_SLOTS.map((slot) => (
                        <option key={slot} value={slot}>
                          {slot}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="min-w-0">
                    <label
                      htmlFor="res-guests"
                      className="flex items-center gap-1.5 text-xs font-semibold text-[#161412] mb-1.5"
                    >
                      <Users className="w-3.5 h-3.5 text-[#C83226]" aria-hidden="true" />
                      <span>Guests *</span>
                    </label>
                    <select
                      id="res-guests"
                      name="guests"
                      value={form.guests}
                      onChange={(e) => setForm((prev) => ({ ...prev, guests: e.target.value }))}
                      className="w-full min-w-0 max-w-full min-h-[46px] px-3.5 py-2.5 text-sm bg-[#FAFAF8] border border-black/[0.1] focus:border-[#C83226] focus:bg-white rounded-xl text-[#161412] transition-colors"
                    >
                      {GUEST_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="res-notes"
                    className="block text-xs font-semibold text-[#161412] mb-1.5"
                  >
                    Special Request (Optional)
                  </label>
                  <textarea
                    id="res-notes"
                    name="specialRequest"
                    rows={3}
                    placeholder="Seating preference, family celebration, dietary notes, or takeaway timing..."
                    value={form.specialRequest}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, specialRequest: e.target.value }))
                    }
                    className="w-full px-4 py-3 text-sm bg-[#FAFAF8] border border-black/[0.1] focus:border-[#C83226] focus:bg-white rounded-xl text-[#161412] placeholder:text-[#5C5650]/60 resize-y transition-colors"
                  />
                </div>

                <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-2 min-h-[50px] px-7 py-3 text-sm sm:text-base font-semibold text-white bg-[#C83226] hover:bg-[#A8241A] transition-colors rounded-xl whitespace-nowrap cursor-pointer shadow-[0_8px_22px_rgba(200,50,38,0.2)]"
                  >
                    <span>Request a Reservation</span>
                  </button>
                  <p className="text-xs text-[#5C5650]">
                    Sends a prefilled WhatsApp message for restaurant confirmation.
                  </p>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

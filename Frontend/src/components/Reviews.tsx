import { ExternalLink, Star } from 'lucide-react';
import { RESTAURANT_INFO, VERIFIED_REVIEWS } from '../data/restaurant';

export function Reviews() {
  return (
    <section
      id="reviews"
      aria-labelledby="reviews-heading"
      className="bg-[#FAFAF8] py-16 md:py-28"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-12">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-[#C83226] mb-3">Guest Reviews</p>
            <h2
              id="reviews-heading"
              className="font-serif text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold text-[#161412] leading-[1.12] tracking-[-0.015em]"
            >
              What Our Guests Say
            </h2>
          </div>

          <div className="inline-flex items-center gap-5 bg-white rounded-2xl px-6 py-4 shadow-[0_2px_12px_rgba(22,20,18,0.04)] self-start lg:self-auto">
            <div className="font-serif text-4xl font-semibold text-[#161412] leading-none tabular-nums">
              {RESTAURANT_INFO.googleRating}
              <span className="text-lg text-[#5C5650] font-normal">/5</span>
            </div>
            <div className="border-l border-black/[0.08] pl-5">
              <div
                className="flex items-center gap-0.5 text-[#D99B26]"
                aria-label={`${RESTAURANT_INFO.googleRating} out of 5 stars`}
              >
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className="w-4 h-4 fill-[#D99B26] text-[#D99B26]"
                    aria-hidden="true"
                  />
                ))}
              </div>
              <p className="text-xs font-medium text-[#5C5650] mt-1 tabular-nums">
                Based on {RESTAURANT_INFO.googleReviewCount} Google reviews
              </p>
            </div>
          </div>
        </div>

        {/* Authentic Supplied Customer Feedback */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {VERIFIED_REVIEWS.map((review) => (
            <article
              key={review.id}
              className="bg-white rounded-2xl p-6 sm:p-8 flex flex-col justify-between shadow-[0_2px_12px_rgba(22,20,18,0.04)]"
            >
              <div>
                <p className="text-xs font-semibold text-[#C83226] mb-4">{review.highlight}</p>
                <blockquote className="font-serif text-xl sm:text-2xl text-[#161412] leading-snug">
                  “{review.quote}”
                </blockquote>
              </div>

              <footer className="mt-7 pt-4 border-t border-black/[0.06] flex items-center justify-between text-xs text-[#5C5650]">
                <span>{review.source}</span>
                <span>Tarapur, Bihar</span>
              </footer>
            </article>
          ))}
        </div>

        <div className="mt-10 text-center">
          <a
            href={RESTAURANT_INFO.googleReviewsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 text-sm font-semibold text-[#161412] bg-white hover:bg-[#161412] hover:text-white border border-black/[0.1] transition-colors rounded-xl whitespace-nowrap"
          >
            <span>Read More Google Reviews</span>
            <ExternalLink className="w-4 h-4" aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}

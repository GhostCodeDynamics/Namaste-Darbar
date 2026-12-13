import { Clock, Scale, Sparkles, Users, UtensilsCrossed, Wallet } from 'lucide-react';
import { WHY_CHOOSE_ITEMS, type WhyChooseItem } from '../data/restaurant';

function renderIcon(iconName: WhyChooseItem['iconName']) {
  const props = {
    className: 'w-5 h-5 text-[#C83226]',
    strokeWidth: 1.75,
    'aria-hidden': true as const,
  };
  switch (iconName) {
    case 'utensils':
      return <UtensilsCrossed {...props} />;
    case 'sparkles':
      return <Sparkles {...props} />;
    case 'scale':
      return <Scale {...props} />;
    case 'clock':
      return <Clock {...props} />;
    case 'users':
      return <Users {...props} />;
    case 'wallet':
      return <Wallet {...props} />;
  }
}

export function WhyChooseUs() {
  return (
    <section
      id="why-choose-us"
      aria-labelledby="why-choose-heading"
      className="bg-[#F4F2EE] py-16 md:py-28"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-sm font-medium text-[#C83226] mb-3">Why Families Love Us</p>
          <h2
            id="why-choose-heading"
            className="font-serif text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold text-[#161412] leading-[1.12] tracking-[-0.015em]"
          >
            Built Around Good Food &amp; Warm Hospitality
          </h2>
          <p className="mt-4 text-base text-[#5C5650] leading-relaxed">
            Consistent flavors, polite service, and everyday value trusted across Tarapur and
            Munger.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {WHY_CHOOSE_ITEMS.map((item) => (
            <div
              key={item.number}
              className="rounded-2xl bg-white p-5 sm:p-7 shadow-[0_2px_12px_rgba(22,20,18,0.04)] hover:shadow-[0_10px_28px_rgba(22,20,18,0.07)] transition-shadow duration-200"
            >
              <div className="flex items-center justify-between mb-5">
                <div className="w-11 h-11 rounded-xl bg-[#FDF2F0] flex items-center justify-center">
                  {renderIcon(item.iconName)}
                </div>
                <span className="text-xs font-semibold text-[#5C5650]/65 tabular-nums">
                  {item.number}
                </span>
              </div>

              <h3 className="font-serif text-xl sm:text-2xl font-semibold text-[#161412] mb-2.5">
                {item.title}
              </h3>
              <p className="text-sm text-[#5C5650] leading-relaxed">{item.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

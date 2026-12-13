import { formatPrice, type Dietary, type MenuItem } from '../data/menu';

const DIET_STYLES: Record<Dietary, { border: string; dot: string; text: string; label: string }> = {
  veg: { border: 'border-[#157347]', dot: 'bg-[#157347]', text: 'text-[#157347]', label: 'Veg' },
  egg: { border: 'border-[#B07A0E]', dot: 'bg-[#D99B26]', text: 'text-[#8A5E05]', label: 'Egg' },
  'non-veg': {
    border: 'border-[#C83226]',
    dot: 'bg-[#C83226]',
    text: 'text-[#C83226]',
    label: 'Non-Veg',
  },
};

export function DietaryMark({ dietary, withLabel = true }: { dietary: Dietary; withLabel?: boolean }) {
  const style = DIET_STYLES[dietary] || DIET_STYLES.veg;
  return (
    <span className={`relative inline-flex items-center gap-1.5 text-[11px] font-medium ${style.text}`}>
      <span
        aria-hidden="true"
        className={`inline-flex items-center justify-center w-3 h-3 rounded-[2px] border ${style.border} shrink-0`}
      >
        <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
      </span>
      {withLabel && <span>{style.label}</span>}
      <span className="sr-only">{withLabel ? '' : style.label}</span>
    </span>
  );
}

export function PriceTag({ price, className = '' }: { price: string; className?: string }) {
  return (
    <span className={`font-semibold text-[#C83226] tabular-nums whitespace-nowrap ${className}`}>
      {formatPrice(price)}
    </span>
  );
}

/** One menu row: name + food mark on the left, price on the right. */
export function MenuItemRow({ item }: { item: MenuItem }) {
  return (
    <li className="py-3.5 border-b border-black/[0.06] last:border-b-0 flex items-start justify-between gap-4">
      <div className="min-w-0">
        <p className="text-[15px] font-semibold text-[#161412] leading-snug">{item.name}</p>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
          <DietaryMark dietary={item.dietary} />
          {item.featured && (
            <span className="text-[10px] font-bold uppercase tracking-wide text-[#8A5E05] bg-[#D99B26]/15 px-1.5 py-0.5 rounded">
              Chef&apos;s pick
            </span>
          )}
        </div>
        {item.description && (
          <p className="mt-1.5 text-xs text-[#5C5650] leading-relaxed">{item.description}</p>
        )}
      </div>
      <PriceTag price={item.price} className="text-sm shrink-0 pt-0.5" />
    </li>
  );
}

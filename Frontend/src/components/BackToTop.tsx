import { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';

export function BackToTop() {
  const [visible, setVisible] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setVisible(window.scrollY > 520);
    };
    const onCartBar = (e: Event) => {
      const detail = (e as CustomEvent<{ open?: boolean }>).detail;
      setCartOpen(Boolean(detail?.open));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('nd:cart-bar', onCartBar);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('nd:cart-bar', onCartBar);
    };
  }, []);

  if (!visible) return null;

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label="Back to top"
      className={`fixed right-4 sm:right-5 ${
        cartOpen ? 'bottom-[78px]' : 'bottom-4 sm:bottom-5'
      } z-30 w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center bg-[#161412]/90 hover:bg-[#C83226] text-white shadow-lg transition-all duration-200 hover:-translate-y-0.5 cursor-pointer`}
    >
      <ArrowUp className="w-5 h-5" aria-hidden="true" />
    </button>
  );
}

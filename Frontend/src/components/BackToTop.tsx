import { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';

export function BackToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setVisible(window.scrollY > 520);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!visible) return null;

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label="Back to top"
      className="fixed bottom-5 right-5 z-30 w-11 h-11 rounded-xl flex items-center justify-center bg-[#161412] hover:bg-[#C83226] text-white shadow-lg transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
    >
      <ArrowUp className="w-5 h-5" aria-hidden="true" />
    </button>
  );
}

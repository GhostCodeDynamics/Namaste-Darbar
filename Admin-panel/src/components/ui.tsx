import { type ReactNode, useEffect } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import type { Dietary } from '../lib/types';

/* ------------------------------- Button ------------------------------- */

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success';

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-[#161412] text-white hover:bg-black disabled:bg-[#161412]/40',
  secondary:
    'bg-white text-[#161412] border border-black/[0.12] hover:bg-[#F4F2EE] disabled:opacity-40',
  ghost: 'bg-transparent text-[#5C5650] hover:bg-[#F4F2EE] hover:text-[#161412] disabled:opacity-40',
  danger: 'bg-[#C83226] text-white hover:bg-[#A8241A] disabled:bg-[#C83226]/40',
  success: 'bg-[#157347] text-white hover:bg-[#0F5C39] disabled:opacity-40',
};

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  loading = false,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: 'sm' | 'md';
  loading?: boolean;
}) {
  return (
    <button
      {...props}
      disabled={props.disabled || loading}
      className={`inline-flex items-center justify-center gap-1.5 font-semibold rounded-xl transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap ${
        size === 'sm' ? 'min-h-[34px] px-3 py-1.5 text-xs' : 'min-h-[42px] px-4 py-2 text-sm'
      } ${BUTTON_VARIANTS[variant]} ${className}`}
    >
      {loading && (
        <span
          aria-hidden="true"
          className="w-3.5 h-3.5 rounded-full border-2 border-current border-t-transparent animate-spin"
        />
      )}
      {children}
    </button>
  );
}

/* -------------------------------- Card -------------------------------- */

export function Card({ className = '', children }: { className?: string; children: ReactNode }) {
  return (
    <div
      className={`bg-white rounded-2xl border border-black/[0.07] shadow-[0_2px_10px_rgba(22,20,18,0.03)] ${className}`}
    >
      {children}
    </div>
  );
}

/* -------------------------------- Inputs ------------------------------ */

const FIELD_CLASS =
  'w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white border border-black/[0.12] rounded-xl text-[#161412] placeholder:text-[#5C5650]/55 focus:border-[#C83226] focus:outline-none transition-colors';

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`${FIELD_CLASS} ${props.className || ''}`} />;
}

export function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={`${FIELD_CLASS} min-h-[88px] ${props.className || ''}`} />;
}

export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={`${FIELD_CLASS} pr-8 ${props.className || ''}`} />;
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="block text-xs font-semibold text-[#161412] mb-1.5">{label}</span>
      {children}
      {hint && <span className="block mt-1 text-[11px] text-[#5C5650] leading-snug">{hint}</span>}
    </label>
  );
}

/* -------------------------------- Badges ------------------------------ */

const DIET_META: Record<Dietary, { label: string; color: string; dot: string }> = {
  veg: { label: 'Veg', color: 'text-[#157347] border-[#157347]/40 bg-[#157347]/[0.07]', dot: 'bg-[#157347]' },
  egg: { label: 'Egg', color: 'text-[#B07A0E] border-[#D99B26]/50 bg-[#D99B26]/10', dot: 'bg-[#D99B26]' },
  'non-veg': { label: 'Non-Veg', color: 'text-[#C83226] border-[#C83226]/40 bg-[#C83226]/[0.07]', dot: 'bg-[#C83226]' },
};

export function DietaryBadge({ dietary }: { dietary: Dietary }) {
  const meta = DIET_META[dietary] || DIET_META.veg;
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide border rounded-md ${meta.color}`}
    >
      <span aria-hidden="true" className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
      {meta.label}
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    new: 'bg-[#D99B26]/15 text-[#8A5E05] border-[#D99B26]/40',
    preparing: 'bg-amber-500/15 text-amber-800 border-amber-500/35',
    ready: 'bg-emerald-500/15 text-emerald-800 border-emerald-500/35',
    confirmed: 'bg-[#157347]/10 text-[#157347] border-[#157347]/30',
    completed: 'bg-[#161412]/10 text-[#161412] border-black/20',
    seated: 'bg-[#161412]/8 text-[#161412] border-black/20',
    cancelled: 'bg-[#C83226]/10 text-[#C83226] border-[#C83226]/30',
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide border rounded-md ${
        colors[status] || 'bg-[#F4F2EE] text-[#5C5650] border-black/10'
      }`}
    >
      {status}
    </span>
  );
}

/* -------------------------------- Modal ------------------------------- */

export function Modal({
  open,
  title,
  onClose,
  children,
  footer,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#161412]/60 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[92vh] flex flex-col bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-black/[0.07] shrink-0">
          <h2 className="font-serif text-lg font-semibold text-[#161412]">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg bg-[#F4F2EE] text-[#161412] hover:bg-[#161412] hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="px-5 py-4 overflow-y-auto grow">{children}</div>
        {footer && (
          <div className="px-5 py-3.5 border-t border-black/[0.07] flex items-center justify-end gap-2 shrink-0 safe-bottom">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

/* --------------------------- Confirm dialog --------------------------- */

export function ConfirmDialog({
  open,
  title = 'Are you sure?',
  message,
  confirmLabel = 'Delete',
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title?: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal
      open={open}
      title={title}
      onClose={onCancel}
      footer={
        <>
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
          <Button variant="danger" onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="flex items-start gap-3">
        <span className="w-10 h-10 rounded-full bg-[#C83226]/10 text-[#C83226] flex items-center justify-center shrink-0">
          <AlertTriangle className="w-5 h-5" />
        </span>
        <p className="text-sm text-[#5C5650] leading-relaxed pt-1">{message}</p>
      </div>
    </Modal>
  );
}

/* ------------------------------ Misc bits ----------------------------- */

export function Banner({
  type = 'error',
  children,
}: {
  type?: 'error' | 'success' | 'info';
  children: ReactNode;
}) {
  const styles = {
    error: 'bg-[#C83226]/[0.07] border-[#C83226]/25 text-[#8F1F16]',
    success: 'bg-[#157347]/[0.08] border-[#157347]/25 text-[#0F5C39]',
    info: 'bg-[#D99B26]/10 border-[#D99B26]/30 text-[#7A5308]',
  };
  return (
    <div className={`text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border ${styles[type]}`}>
      {children}
    </div>
  );
}

export function Spinner({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2.5 py-14 text-sm text-[#5C5650]">
      <span
        aria-hidden="true"
        className="w-4 h-4 rounded-full border-2 border-[#C83226] border-t-transparent animate-spin"
      />
      {label}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  message,
  action,
}: {
  icon?: ReactNode;
  title: string;
  message?: string;
  action?: ReactNode;
}) {
  return (
    <div className="text-center py-12 px-4">
      {icon && (
        <div className="mx-auto w-12 h-12 rounded-2xl bg-[#F4F2EE] text-[#5C5650] flex items-center justify-center mb-3">
          {icon}
        </div>
      )}
      <p className="font-serif text-lg font-semibold text-[#161412]">{title}</p>
      {message && <p className="mt-1 text-sm text-[#5C5650] max-w-sm mx-auto">{message}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

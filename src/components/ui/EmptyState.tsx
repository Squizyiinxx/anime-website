import { AlertCircle, RefreshCw, SearchX } from 'lucide-react';

interface EmptyStateProps {
  title: string;
  description: string;
  variant?: 'empty' | 'error';
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  title,
  description,
  variant = 'empty',
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-white/8 bg-[#0E121C]/80 px-6 py-16 text-center">
      <div
        className={`mb-4 flex h-14 w-14 items-center justify-center rounded-2xl ${
          variant === 'error'
            ? 'bg-rose-500/15 text-rose-400'
            : 'bg-[#F5B731]/15 text-[#F5B731]'
        }`}
      >
        {variant === 'error' ? (
          <AlertCircle className="h-7 w-7" />
        ) : (
          <SearchX className="h-7 w-7" />
        )}
      </div>
      <h3 className="font-display text-xl font-bold text-white">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-400">{description}</p>
      {actionLabel && onAction ? (
        <button
          type="button"
          onClick={onAction}
          className="mt-6 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#F5B731] px-5 py-2.5 text-sm font-bold text-[#07090F] transition hover:bg-[#FFCA4B]"
        >
          <RefreshCw className="h-4 w-4" />
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}

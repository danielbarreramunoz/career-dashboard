import type { ReactNode } from "react";

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl bg-white px-6 py-12 text-center ring-1 ring-slate-200/70">
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-indigo-50 text-lg text-indigo-600">
        ✦
      </div>
      <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
      {description ? <p className="mt-1 max-w-sm text-sm text-slate-500">{description}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function LoadingState({ label = "Cargando…" }: { label?: string }) {
  return (
    <div className="grid gap-3" aria-busy="true" aria-label={label}>
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-16 animate-pulse rounded-2xl bg-slate-200/70" />
      ))}
      <span className="sr-only">{label}</span>
    </div>
  );
}

export function ErrorState({
  title = "Algo salió mal",
  description = "Reintenta la operación. Si persiste, revisa tu sesión.",
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="rounded-2xl bg-white px-6 py-10 text-center ring-1 ring-red-200">
      <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
      <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">{description}</p>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 h-9 rounded-lg bg-white px-4 text-sm font-medium text-slate-900 ring-1 ring-slate-200 hover:bg-slate-50"
        >
          Reintentar
        </button>
      ) : null}
    </div>
  );
}

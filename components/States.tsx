"use client";

import { Inbox, LoaderCircle } from "@/components/icons";
import { useUiLanguage } from "@/lib/i18n";

/* Shared app-ready states: skeleton rows, empty states, retryable errors. */

export function SkeletonRows({ rows = 4 }: { rows?: number }) {
  return (
    <div className="divide-y divide-hairline" aria-hidden="true">
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="flex items-center justify-between gap-4 py-5">
          <div className="min-w-0 flex-1 space-y-2.5">
            <div className="skeleton h-3 w-28" />
            <div className="skeleton h-4 w-3/4 max-w-md" />
            <div className="skeleton h-3 w-40" />
          </div>
          <div className="skeleton h-7 w-20 rounded-full" />
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center gap-3 py-12 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-neutral-chip text-muted">
        <Inbox size={22} />
      </span>
      <p className="type-body text-muted">{message}</p>
    </div>
  );
}

export function LoadingNote({ label }: { label?: string }) {
  const { t } = useUiLanguage();
  return (
    <p className="flex items-center gap-2 py-6 type-body text-muted">
      <LoaderCircle size={16} className="animate-spin text-primary" />
      {label ?? t("common_loading")}
    </p>
  );
}

export function ErrorNote({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  const { t } = useUiLanguage();
  return (
    <div
      role="alert"
      className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-danger/30 bg-danger-soft p-4 type-body text-danger"
    >
      <span>{message}</span>
      {onRetry && (
        <button type="button" onClick={onRetry} className="pearl-button !border-danger/30">
          {t("common_retry")}
        </button>
      )}
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { rewardsApi } from "@/shared/lib/api";
import type { RewardLedgerEntry, SellerRewardSummary } from "@/shared/lib/api/rewards";
import { cardCls, Skeleton } from "@/shared/components/ui";
import { formatPaise } from "@/shared/lib/money";

export default function SellerRewardsPage() {
  const [summary, setSummary] = useState<SellerRewardSummary | null>(null);
  const [ledger, setLedger] = useState<RewardLedgerEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    void Promise.all([rewardsApi.sellerSummary(), rewardsApi.sellerLedger(undefined, 50)]).then(
      ([summaryResult, ledgerResult]) => {
        if (!alive) return;
        if (summaryResult.success && summaryResult.data) setSummary(summaryResult.data);
        if (ledgerResult.success && ledgerResult.data) setLedger(ledgerResult.data.items);
        setLoading(false);
      },
    );
    return () => {
      alive = false;
    };
  }, []);

  if (loading) return <Skeleton className="h-72 w-full" />;
  const remainder = summary?.eligibleRemainderMinor ?? 0;
  const progress = Math.min(100, Math.max(0, (remainder / 10000) * 100));
  return (
    <div className="mx-auto max-w-6xl space-y-7">
      <header>
        <h1 className="text-[32px] font-bold leading-10 tracking-[-0.01em] text-foreground-heading">
          Seller rewards
        </h1>
        <p className="mt-1 text-sm text-foreground-muted">
          Earn 1 reward for every ₹100 of eligible product sales.
        </p>
      </header>

      <div className="grid gap-4 md:grid-cols-4">
        <section className={`${cardCls} border-primary/40`}>
          <div className="flex items-center gap-2 text-foreground-muted">
            <Star className="h-5 w-5 text-primary" />
            <p className="text-xs font-semibold uppercase tracking-[0.12em]">Available rewards</p>
          </div>
          <p className="mt-3 text-4xl font-bold text-foreground-heading">
            {summary?.availableCoins ?? 0}
          </p>
        </section>
        <Metric label="Lifetime earned" value={String(summary?.lifetimeEarnedCoins ?? 0)} />
        <Metric label="Eligible sales" value={formatPaise(summary?.eligibleSalesMinor ?? 0)} />
        <Metric label="Reversed" value={String(summary?.reversedCoins ?? 0)} />
      </div>

      <section className={cardCls}>
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-lg font-semibold text-foreground-heading">Progress to next reward</h2>
          <p className="text-sm font-semibold text-foreground-heading">
            {formatPaise(remainder)} <span className="text-foreground-muted">/ ₹100.00</span>
          </p>
        </div>
        <div
          className="mt-4 h-2.5 overflow-hidden rounded-full bg-surface-muted"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress)}
        >
          <div className="h-full rounded-full bg-primary" style={{ width: `${progress}%` }} />
        </div>
        <p className="mt-3 text-sm text-foreground-muted">
          {formatPaise(remainder)} carried forward toward the next ₹100.
        </p>
      </section>

      <section className="overflow-hidden rounded-2xl border border-border bg-surface-card">
        <h2 className="px-6 pb-3 pt-5 text-lg font-semibold text-foreground-heading">
          Reward history
        </h2>
        {ledger.length ? (
          <>
            <div className="hidden grid-cols-[minmax(0,2.6fr)_1fr_0.6fr] gap-4 border-y border-border px-6 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-foreground-muted sm:grid">
              <span>Reward</span>
              <span>Date</span>
              <span className="text-right">Change</span>
            </div>
            <ul>
              {ledger.map((entry) => (
                <li
                  key={entry.id}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 border-b border-border/70 px-6 py-4 last:border-b-0 sm:grid-cols-[minmax(0,2.6fr)_1fr_0.6fr]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground-heading">
                      {entry.reason}
                    </p>
                    <p className="truncate text-xs text-foreground-muted">
                      {entry.sourceTransactionId}
                    </p>
                  </div>
                  <time className="hidden text-sm text-foreground-muted sm:block">
                    {new Date(entry.effectiveAt).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </time>
                  <span
                    className={`text-right text-sm font-bold ${
                      entry.coinAmount > 0
                        ? "text-status-success"
                        : entry.coinAmount < 0
                          ? "text-status-danger"
                          : "text-foreground-muted"
                    }`}
                  >
                    {entry.coinAmount >= 0 ? `+${entry.coinAmount}` : entry.coinAmount} reward
                    {Math.abs(entry.coinAmount) === 1 ? "" : "s"}
                  </span>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="px-6 pb-6 text-sm text-foreground-muted">
            Complete eligible sales to start building your reward history.
          </p>
        )}
      </section>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <section className={cardCls}>
      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-foreground-muted">
        {label}
      </p>
      <p className="mt-3 text-2xl font-bold text-foreground-heading">{value}</p>
    </section>
  );
}

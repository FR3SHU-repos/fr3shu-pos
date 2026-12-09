"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Star } from "lucide-react";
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
  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-2 text-sm font-semibold text-primary"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Home
      </Link>
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-primary">
          Seller rewards
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-[-0.03em] text-foreground-heading">
          Your reward balance
        </h1>
        <p className="mt-1 text-sm text-foreground-muted">
          Earn 1 reward for every ₹100 of eligible product sales.
        </p>
      </header>
      <section className={`${cardCls} bg-primary-soft`}>
        <div className="flex items-center gap-3">
          <div className="rounded-2xl bg-surface-card p-3 text-primary">
            <Star className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-foreground-muted">
              Available rewards
            </p>
            <p className="mt-1 text-5xl font-bold text-foreground-heading">
              {summary?.availableCoins ?? 0}
            </p>
          </div>
        </div>
      </section>
      <div className="grid gap-4 sm:grid-cols-3">
        <Metric label="Lifetime earned" value={String(summary?.lifetimeEarnedCoins ?? 0)} />
        <Metric label="Eligible sales" value={formatPaise(summary?.eligibleSalesMinor ?? 0)} />
        <Metric label="Reversed" value={String(summary?.reversedCoins ?? 0)} />
      </div>
      <section className={cardCls}>
        <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-foreground-muted">
          Progress to next reward
        </h2>
        <p className="mt-2 text-sm text-foreground-muted">
          {formatPaise(summary?.eligibleRemainderMinor ?? 0)} carried forward toward the next ₹100.
        </p>
      </section>
      <section className={cardCls}>
        <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-foreground-muted">
          Reward history
        </h2>
        {ledger.length ? (
          <ul className="mt-3 divide-y divide-border">
            {ledger.map((entry) => (
              <li key={entry.id} className="flex items-center justify-between gap-4 py-4">
                <div className="min-w-0">
                  <p className="font-semibold text-foreground-heading">
                    {entry.coinAmount >= 0 ? `+${entry.coinAmount}` : entry.coinAmount} reward
                    {Math.abs(entry.coinAmount) === 1 ? "" : "s"}
                  </p>
                  <p className="truncate text-sm text-foreground-muted">
                    {entry.reason} · {entry.sourceTransactionId}
                  </p>
                </div>
                <time className="shrink-0 text-xs text-foreground-muted">
                  {new Date(entry.effectiveAt).toLocaleDateString("en-IN")}
                </time>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-foreground-muted">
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

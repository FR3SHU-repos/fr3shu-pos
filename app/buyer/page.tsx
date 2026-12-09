"use client";

import { useEffect, useState } from "react";
import { identityApi, receiptsApi, rewardsApi } from "@/shared/lib/api";
import type { BuyerReceiptSummary } from "@/shared/lib/api/receipts";
import type { PersonProfile } from "@/shared/lib/api/identity";
import type { RewardSummary } from "@/shared/lib/api/rewards";
import { Skeleton } from "@/shared/components/ui";
import { formatPaise } from "@/shared/lib/money";
import { ArrowRight, Bell, Check, ChevronRight, Coins, Loader2, Lock } from "lucide-react";
import Link from "next/link";
import toast from "react-hot-toast";
import { KomoEmptyState } from "@/shared/components/mascot";
import { buyerProfileReady, missingBuyerDetails } from "@/shared/lib/buyer/profile";

const PAGE_SIZE = 5;

export default function BuyerDashboardPage() {
  const [profile, setProfile] = useState<PersonProfile | null>(null);
  const [summary, setSummary] = useState<RewardSummary | null>(null);
  const [receipts, setReceipts] = useState<BuyerReceiptSummary[]>([]);
  const [claimableReceipts, setClaimableReceipts] = useState<receiptsApi.ReceiptClaimCandidate[]>(
    [],
  );
  const [claimingReceiptID, setClaimingReceiptID] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    void identityApi.profile().then(async (person) => {
      if (!person.success || !person.data) {
        setError(person.message);
        setLoading(false);
        return;
      }
      setProfile(person.data);
      if (!buyerProfileReady(person.data)) {
        setLoading(false);
        return;
      }
      const [rewards, purchases, claimable] = await Promise.all([
        rewardsApi.summary(),
        receiptsApi.list(PAGE_SIZE),
        receiptsApi.claimable(),
      ]);
      if (rewards.success) setSummary(rewards.data);
      else setError(rewards.message);
      if (purchases.success) setReceipts(purchases.data?.items ?? []);
      if (claimable.success) setClaimableReceipts(claimable.data?.items ?? []);
      setLoading(false);
    });
  }, []);

  async function claimReceipt(id: string) {
    if (claimingReceiptID) return;
    setClaimingReceiptID(id);
    const result = await receiptsApi.claim(id);
    if (!result.success) {
      toast.error(result.message || "Could not claim this receipt");
      setClaimingReceiptID(null);
      return;
    }
    setClaimableReceipts((previous) => previous.filter((receipt) => receipt.id !== id));
    const [summaryResult, receiptsResult] = await Promise.all([
      rewardsApi.summary(),
      receiptsApi.list(PAGE_SIZE),
    ]);
    if (summaryResult.success) setSummary(summaryResult.data);
    if (receiptsResult.success && receiptsResult.data) setReceipts(receiptsResult.data.items);
    toast.success("Receipt claimed. Rewards are now linked to your buyer account.");
    setClaimingReceiptID(null);
  }

  if (loading)
    return (
      <main className="mx-auto min-h-screen max-w-4xl space-y-4 bg-background p-4 pb-32 sm:p-8 sm:pb-32 xl:pb-8">
        <Skeleton className="h-12 w-72" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-72 w-full" />
      </main>
    );

  const profileReady = buyerProfileReady(profile);
  const missingDetails = missingBuyerDetails(profile);

  const lockedCoins = summary?.reservedCampaignCoins ?? 0;
  const card = "rounded-2xl border border-border bg-surface-card";
  const points = (summary?.availableCoins ?? 0).toLocaleString("en-IN");

  const hero = (
    <section
      aria-label="Komola Coin balance"
      className="flex flex-col gap-1.5 rounded-2xl border border-primary/30 bg-primary/10 p-6"
    >
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-foreground-body">Available points</p>
        {lockedCoins > 0 ? (
          <span className="inline-flex h-6 items-center gap-1 rounded-full border border-primary/30 bg-primary/15 px-2.5 text-xs font-semibold text-primary">
            <Lock className="h-3 w-3" />
            {lockedCoins.toLocaleString("en-IN")} locked
          </span>
        ) : null}
      </div>
      <p className="flex items-baseline gap-2 text-foreground-heading">
        <span className="text-6xl font-bold tracking-[-0.02em]">{points}</span>
        <span className="text-xl font-medium text-foreground-muted">pts</span>
      </p>
      <p className="text-sm text-foreground-body">
        {summary?.eligibleRemainderMinor
          ? `${formatPaise(summary.eligibleRemainderMinor)} carried toward your next coin`
          : "Shop at KOMOLA sellers to earn more points."}
      </p>
    </section>
  );

  const stats = (
    <section className="grid grid-cols-3 gap-4" aria-label="Purchase totals">
      {[
        ["Total spend", formatPaise(summary?.eligibleSpendMinor ?? 0)],
        ["Purchases", String(summary?.verifiedPurchaseCount ?? 0)],
        ["Coins earned", String(summary?.lifetimeEarnedCoins ?? 0)],
      ].map(([label, value]) => (
        <div key={label} className={`${card} flex flex-col gap-2 px-5 py-4`}>
          <p className="text-[13px] font-medium text-foreground-muted">{label}</p>
          <p className="text-[28px] font-bold leading-9 tracking-[-0.01em] text-foreground-heading">
            {value}
          </p>
        </div>
      ))}
    </section>
  );

  const claimBanner =
    claimableReceipts.length > 0 ? (
      <section
        className={`${card} border-primary/30 bg-primary/5 p-6`}
        aria-labelledby="receipt-claim-title"
      >
        <div className="flex items-start gap-3">
          <Bell className="mt-1 h-6 w-6 shrink-0 text-primary" />
          <div>
            <p className="text-sm font-semibold text-primary">Receipt claim notification</p>
            <h2 id="receipt-claim-title" className="mt-1 text-xl font-bold text-foreground-heading">
              An edited receipt is ready for your confirmation
            </h2>
            <p className="mt-1 text-sm text-foreground-muted">
              A seller corrected this receipt after checkout. Claim it only if this purchase is
              yours. This confirmation cannot move rewards from another buyer.
            </p>
          </div>
        </div>
        <ul className="mt-4 divide-y divide-border rounded-xl border border-border bg-surface">
          {claimableReceipts.map((receipt) => (
            <li
              key={receipt.id}
              className="flex flex-col justify-between gap-3 px-4 py-3 sm:flex-row sm:items-center"
            >
              <div>
                <p className="font-semibold text-foreground-heading">{receipt.storeName}</p>
                <p className="text-sm text-foreground-muted">
                  {receipt.receiptNo} · {new Date(receipt.purchasedAt).toLocaleString("en-IN")}
                </p>
                <p className="mt-1 text-sm font-medium">
                  {formatPaise(receipt.totalMinor)} · {receipt.locationName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void claimReceipt(receipt.id)}
                disabled={claimingReceiptID !== null}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 font-semibold text-primary-foreground disabled:opacity-50"
              >
                {claimingReceiptID === receipt.id ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Check className="h-4 w-4" />
                )}
                {claimingReceiptID === receipt.id ? "Claiming…" : "Claim this receipt"}
              </button>
            </li>
          ))}
        </ul>
      </section>
    ) : null;

  return (
    <main className="mx-auto min-h-screen max-w-6xl space-y-7 bg-background p-4 pb-32 sm:p-8 sm:pb-32 lg:px-10 lg:py-8 lg:pb-8">
      <header className="flex items-end justify-between gap-6">
        <div>
          <h1 className="text-[32px] font-bold leading-10 tracking-[-0.01em] text-foreground-heading">
            {profile?.displayName ? `Hello, ${profile.displayName}` : "Your rewards"}
          </h1>
          <p className="mt-1 text-[15px] text-foreground-muted">
            Show your buyer code at any KOMOLA seller to collect rewards.
          </p>
        </div>
        <span className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full border border-border bg-surface-card px-4 sm:mr-12 text-[15px] font-semibold text-foreground-heading">
          <Coins className="h-[18px] w-[18px] text-primary" />
          {points} pts
        </span>
      </header>

      {!profileReady ? (
        <section
          className={`${card} border-primary/30 bg-primary/5 p-6`}
          aria-labelledby="complete-profile-title"
        >
          <p className="text-sm font-semibold text-primary">Buyer account setup</p>
          <h2
            id="complete-profile-title"
            className="mt-1 text-xl font-bold text-foreground-heading"
          >
            Add your details to unlock your buyer account
          </h2>
          <p className="mt-1 text-sm text-foreground-muted">
            Enter {missingDetails.join(", ")} to get your buyer code and receive purchase rewards.
          </p>
          <Link
            href="/buyer/setup"
            className="mt-4 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 font-semibold text-primary-foreground"
          >
            Enter buyer details <ArrowRight className="h-4 w-4" />
          </Link>
        </section>
      ) : null}

      {error ? (
        <p role="alert" className="rounded-xl bg-status-danger-surface p-4 text-status-danger">
          {error}
        </p>
      ) : null}

      {claimBanner}

      <div className="flex flex-col gap-4">
        {hero}
        {stats}
      </div>

      <section className={`${card} overflow-hidden`} aria-labelledby="receipts-title">
        <div className="flex items-center justify-between px-6 pb-4 pt-5">
          <h2 id="receipts-title" className="text-xl font-semibold text-foreground-heading">
            Recent receipts
          </h2>
          <Link href="/buyer/receipts" className="text-sm font-semibold text-primary">
            View all receipts
          </Link>
        </div>
        {receipts.length === 0 ? (
          <div className="border-t border-border px-6 py-4">
            <KomoEmptyState
              action="shopping"
              title="No e-receipts yet"
              description="Receipts linked with your buyer code or verified mobile number will appear here."
            />
          </div>
        ) : (
          <>
            <div className="hidden h-10 grid-cols-[1.3fr_2.3fr_1fr_1fr_.8fr] items-center gap-3 border-t border-border bg-background/60 px-6 text-xs font-semibold uppercase tracking-[0.06em] text-foreground-muted md:grid">
              <span>Store</span>
              <span>Receipt no.</span>
              <span>Date</span>
              <span>Amount</span>
              <span>Coins</span>
            </div>
            <ul>
              {receipts.map((receipt) => (
                <li key={receipt.id} className="border-t border-border">
                  <Link
                    href={`/buyer/receipts/${receipt.id}`}
                    className="grid grid-cols-2 items-center gap-x-3 gap-y-1 px-6 py-3 transition hover:bg-surface-muted md:min-h-[60px] md:grid-cols-[1.3fr_2.3fr_1fr_1fr_.8fr] md:py-0"
                  >
                    <span className="text-[15px] font-semibold text-foreground-heading">
                      {receipt.storeName}
                    </span>
                    <span className="truncate font-mono text-[13px] text-foreground-body">
                      {receipt.receiptNo}
                    </span>
                    <span className="text-sm text-foreground-body">
                      {new Date(receipt.purchasedAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                    <span className="text-[15px] font-semibold text-foreground-heading">
                      {formatPaise(receipt.totalMinor)}
                    </span>
                    <span
                      className={`text-sm font-semibold ${receipt.coinsEarned > 0 ? "text-status-success" : "text-foreground-muted"}`}
                    >
                      {receipt.coinsEarned} coin{receipt.coinsEarned === 1 ? "" : "s"}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <div className="flex h-[68px] items-center justify-center border-t border-border">
              <Link
                href="/buyer/receipts"
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-border bg-surface-muted px-4 text-[15px] font-semibold text-foreground-heading"
              >
                Show more
                <ChevronRight className="h-4 w-4" />
              </Link>
            </div>
          </>
        )}
      </section>
    </main>
  );
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Coins, Gift, LockKeyhole, Share2, WalletCards } from "lucide-react";
import toast from "react-hot-toast";
import { campaignsApi, rewardsApi } from "@/shared/lib/api";
import type { BuyerRewardClaim, BuyerCampaign } from "@/shared/lib/api/campaigns";
import type { RewardSummary } from "@/shared/lib/api/rewards";
import { Skeleton } from "@/shared/components/ui";

const cardCls = "rounded-2xl border border-border bg-surface-card p-6";
import { copyText } from "@/shared/lib/clipboard";

export default function BuyerWalletPage() {
  const [summary, setSummary] = useState<RewardSummary | null>(null);
  const [claims, setClaims] = useState<BuyerRewardClaim[]>([]);
  const [available, setAvailable] = useState<BuyerCampaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [confirmingClaim, setConfirmingClaim] = useState<string | null>(null);

  useEffect(() => {
    void Promise.all([rewardsApi.summary(), campaignsApi.wallet(), campaignsApi.list()]).then(
      ([summaryResult, walletResult, campaignsResult]) => {
        if (summaryResult.success) setSummary(summaryResult.data);
        else setError(summaryResult.message);
        if (walletResult.success) setClaims(walletResult.data?.items ?? []);
        else setError(walletResult.message);
        if (campaignsResult.success) setAvailable(campaignsResult.data?.items ?? []);
        setLoading(false);
      },
    );
  }, []);

  if (loading)
    return (
      <main className="mx-auto min-h-screen max-w-5xl space-y-4 bg-background p-4 pb-32 sm:p-8 sm:pb-32 xl:pb-8">
        <Skeleton className="h-12 w-72" />
        <Skeleton className="h-44 w-full" />
        <Skeleton className="h-64 w-full" />
      </main>
    );

  return (
    <main className="mx-auto min-h-screen max-w-6xl bg-background p-4 pb-32 sm:p-8 sm:pb-32 lg:px-10 lg:py-8 lg:pb-8">
      <header className="mb-7">
        <h1 className="text-[32px] font-bold leading-10 tracking-[-0.01em] text-foreground-heading">
          Wallet
        </h1>
        <p className="mt-1 text-[15px] text-foreground-muted">Your points and claimed rewards.</p>
      </header>
      {error ? (
        <p role="alert" className="mb-4 rounded-lg bg-status-danger-surface p-4 text-status-danger">
          {error}
        </p>
      ) : null}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4" aria-label="Wallet balances">
        <WalletMetric
          icon={<Coins />}
          label="Available points"
          hero
          value={(summary?.availableCoins ?? 0).toLocaleString("en-IN")}
        />
        <WalletMetric
          icon={<LockKeyhole />}
          label="Locked points"
          value={(summary?.reservedCampaignCoins ?? 0).toLocaleString("en-IN")}
        />
        <WalletMetric icon={<Gift />} label="Rewards claimed" value={String(claims.length)} />
        <WalletMetric
          icon={<CheckCircle2 />}
          label="Points redeemed"
          value={(summary?.lifetimeRedeemedCoins ?? 0).toLocaleString("en-IN")}
        />
      </section>
      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_336px] lg:items-start">
        <section className={cardCls} aria-labelledby="claimed-title">
          <div className="mb-4 flex items-center gap-2">
            <WalletCards className="h-6 w-6 text-primary" />
            <h2 id="claimed-title" className="text-xl font-semibold text-foreground-heading">
              Claimed rewards
            </h2>
          </div>
          {claims.length === 0 ? (
            <p className="text-sm text-foreground-muted">
              Rewards you claim will appear here automatically.
            </p>
          ) : (
            <ul className="space-y-4">
              {claims.map((claim) => (
                <ClaimRow
                  key={claim.id}
                  claim={claim}
                  confirming={confirmingClaim === claim.id}
                  onConfirm={async () => {
                    setConfirmingClaim(claim.id);
                    const result = await campaignsApi.confirmReceipt(claim.id);
                    setConfirmingClaim(null);
                    if (!result.success || !result.data) {
                      setError(result.message || "Could not confirm reward receipt.");
                      return;
                    }
                    setClaims((current) =>
                      current.map((item) =>
                        item.id === claim.id
                          ? {
                              ...item,
                              status: "confirmed",
                              confirmedAt: result.data!.confirmedAt,
                            }
                          : item,
                      ),
                    );
                  }}
                />
              ))}
            </ul>
          )}
        </section>
        <section className={cardCls} aria-labelledby="available-title">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 id="available-title" className="text-xl font-semibold text-foreground-heading">
                Available rewards
              </h2>
              <p className="mt-1 text-sm text-foreground-muted">
                Published campaigns available for your registered location.
              </p>
            </div>
            <Link
              href="/buyer/campaigns"
              className="inline-flex h-9 shrink-0 items-center rounded-xl border border-border bg-surface-muted px-3.5 text-sm font-semibold text-foreground-heading"
            >
              View all offers
            </Link>
          </div>
          {available.length === 0 ? (
            <p className="text-sm text-foreground-muted">
              There are no available rewards right now.
            </p>
          ) : (
            <ul className="grid gap-3">
              {available.slice(0, 6).map((campaign) => (
                <li
                  key={campaign.id}
                  className="rounded-xl border border-border bg-surface-muted px-4 py-3.5"
                >
                  <Link
                    href={`/buyer/campaigns/${campaign.slug}`}
                    className="font-bold text-foreground-heading hover:text-primary"
                  >
                    {campaign.title}
                  </Link>
                  <p className="mt-1 text-sm text-foreground-muted">
                    Offered by {campaign.providerName} · {campaign.points.toLocaleString("en-IN")}{" "}
                    points
                  </p>
                  {campaign.buyerClaim ? (
                    <p className="mt-2 text-xs font-semibold text-primary">Already applied</p>
                  ) : (
                    <p className="mt-2 text-xs text-foreground-muted">
                      {campaign.claimsRemaining} remaining
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}

function WalletMetric({
  icon,
  label,
  value,
  hero = false,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  hero?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl border p-5 ${hero ? "col-span-2 border-primary/30 bg-primary/10 lg:col-span-1" : "border-border bg-surface-card"}`}
    >
      <div className="flex items-center gap-2 text-primary">
        {icon}
        <p className="m-0 text-sm font-semibold text-foreground-muted">{label}</p>
      </div>
      <p
        className={`m-0 mt-3 font-bold tracking-[-0.02em] text-foreground-heading text-[28px] leading-9`}
      >
        {value}
      </p>
    </div>
  );
}

function ClaimRow({
  claim,
  confirming,
  onConfirm,
}: {
  claim: BuyerRewardClaim;
  confirming: boolean;
  onConfirm: () => Promise<void>;
}) {
  const status =
    claim.status === "claimed"
      ? "Pending approval"
      : claim.status === "approved"
        ? "Ready to redeem"
        : claim.status === "delivered"
          ? "Reward delivered"
          : claim.status === "confirmed"
            ? "Receipt confirmed"
            : "Redeemed";
  const fulfilment =
    claim.fulfillmentMethod === "online_redemption"
      ? "Online redemption"
      : claim.fulfillmentMethod === "home_delivery"
        ? `Home delivery · ${formatAddress(claim.deliveryAddress)}`
        : `Collect in store · ${claim.pickupStoreName ?? "Store"} · ${claim.pickupStorePhone ?? ""}`;

  async function shareVerificationDetails() {
    const text = [
      "KOMOLA reward verification",
      `Reward: ${claim.campaign.title}`,
      `Claim code: ${claim.claimCode}`,
      `Buyer mobile: ${claim.buyerPhone || "Not available"}`,
    ].join("\n");
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${claim.campaign.title} reward claim`,
          text,
        });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
      }
    }
    if (await copyText(text)) {
      toast.success("Verification details copied");
    } else {
      toast.error("Could not share verification details");
    }
  }

  return (
    <li className="rounded-xl border border-border bg-surface-muted p-[18px]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            href={`/buyer/campaigns/${claim.campaign.slug}`}
            className="font-bold text-foreground-heading hover:text-primary"
          >
            {claim.campaign.title}
          </Link>
          <p className="mt-1 text-sm text-foreground-muted">
            Offered by {claim.campaign.providerName} · {claim.points.toLocaleString("en-IN")} points
          </p>
        </div>
        <span className="inline-flex h-6 items-center rounded-full border border-primary/30 bg-primary/10 px-2.5 text-xs font-semibold text-primary">
          {status}
        </span>
      </div>
      <div className="mt-3 text-sm">
        <p className="font-bold text-foreground-heading">
          Claim code: <span className="font-mono text-primary">{claim.claimCode}</span>
        </p>
        <p className="mt-1 text-foreground-muted">
          Buyer mobile: {claim.buyerPhone || "Not available"}
        </p>
        <p className="mt-1 text-foreground-muted">{fulfilment}</p>
        <button
          type="button"
          onClick={() => void shareVerificationDetails()}
          className="mt-3 inline-flex h-9 items-center gap-2 rounded-xl border border-border bg-surface-card px-3.5 text-sm font-semibold text-foreground-heading hover:border-primary hover:text-primary"
        >
          <Share2 className="h-4 w-4" />
          Share verification details
        </button>
        {claim.status === "delivered" ? (
          <button
            type="button"
            onClick={() => void onConfirm()}
            disabled={confirming}
            className="mt-3 inline-flex min-h-10 items-center justify-center rounded-lg bg-primary px-3 py-2 text-xs font-bold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
          >
            {confirming ? "Confirming…" : "Confirm reward received"}
          </button>
        ) : null}
      </div>
    </li>
  );
}

function formatAddress(address: Record<string, string>): string {
  return (
    [address.line1, address.line2, address.city, address.state, address.postalCode]
      .filter(Boolean)
      .join(", ") || "Address not available"
  );
}

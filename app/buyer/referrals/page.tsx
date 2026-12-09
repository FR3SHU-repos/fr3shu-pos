"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { Coins, Link2, Store, UsersRound } from "lucide-react";
import { identityApi } from "@/shared/lib/api";
import type { BuyerReferral, DiscoveryCode } from "@/shared/lib/api/identity";
import { QRCodeSVG } from "qrcode.react";
import { BuyerCodeQr } from "@/shared/components/buyer/BuyerCodeQr";
import { Skeleton } from "@/shared/components/ui";

const cardCls = "rounded-2xl border border-border bg-surface-card p-6";
import { formatPaise } from "@/shared/lib/money";

export default function BuyerReferralsPage() {
  const [referrals, setReferrals] = useState<BuyerReferral[]>([]);
  const [code, setCode] = useState<DiscoveryCode | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    void identityApi.discoveryCode().then((result) => {
      if (result.success && result.data) setCode(result.data);
    });
    void identityApi.referrals().then((result) => {
      if (!result.success) {
        setError(result.message || "Could not load your seller referrals.");
      } else {
        setReferrals(result.data?.items ?? []);
      }
      setLoading(false);
    });
  }, []);

  const totals = useMemo(
    () => ({
      linked: referrals.length,
      active: referrals.filter((referral) => referral.status === "active").length,
      awardedCoins: referrals.reduce((total, referral) => total + referral.awardedCoins, 0),
      eligibleSalesMinor: referrals.reduce(
        (total, referral) => total + referral.eligibleSalesMinor,
        0,
      ),
    }),
    [referrals],
  );

  if (loading) {
    return (
      <main className="mx-auto min-h-screen max-w-6xl space-y-4 bg-background p-4 pb-32 sm:p-8 sm:pb-32 xl:pb-8">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-24 w-80" />
        <div className="grid gap-4 sm:grid-cols-3">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
        <Skeleton className="h-72 w-full" />
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-screen max-w-6xl bg-background p-4 pb-32 sm:p-8 sm:pb-32 lg:px-10 lg:py-8 lg:pb-8">
      <header className="mb-7">
        <h1 className="text-[32px] font-bold leading-10 tracking-[-0.01em] text-foreground-heading">
          Referrals
        </h1>
        <p className="mt-1 text-[15px] text-foreground-muted">
          Sellers linked to your buyer code and the coins they earned you.
        </p>
      </header>

      {error ? (
        <p role="alert" className="mb-4 rounded-lg bg-status-danger-surface p-4 text-status-danger">
          {error}
        </p>
      ) : null}

      <section className="grid grid-cols-2 gap-4 sm:grid-cols-3" aria-label="Referral totals">
        <MetricCard
          icon={<UsersRound className="h-5 w-5" />}
          label="Linked sellers"
          value={totals.linked.toLocaleString("en-IN")}
          detail={`${totals.active.toLocaleString("en-IN")} active`}
        />
        <MetricCard
          icon={<Coins className="h-5 w-5" />}
          label="Referral points earned"
          value={totals.awardedCoins.toLocaleString("en-IN")}
          detail="Across all linked sellers"
        />
        <MetricCard
          icon={<Store className="h-5 w-5" />}
          label="Eligible seller sales"
          value={formatPaise(totals.eligibleSalesMinor)}
          detail="Cumulative eligible value"
        />
      </section>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_344px] lg:items-stretch">
        <section className={`${cardCls} flex flex-col`} aria-labelledby="linked-sellers-title">
          <div className="flex items-start gap-3">
            <div className="rounded-lg bg-primary/10 p-2 text-primary">
              <Link2 className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="linked-sellers-title"
                className="text-xl font-semibold text-foreground-heading"
              >
                Sellers using your code
              </h2>
              <p className="mt-1 text-sm text-foreground-muted">
                A seller appears here after they apply and link your buyer code.
              </p>
            </div>
          </div>

          {referrals.length === 0 ? (
            <div className="mt-4 flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-border p-8 text-center">
              <UsersRound className="mx-auto h-9 w-9 text-primary" />
              <h3 className="mt-3 font-semibold text-foreground-heading">No linked sellers yet</h3>
              <p className="mx-auto mt-1 max-w-md text-sm text-foreground-muted">
                Share your buyer code with an eligible agricultural seller. Their account will
                appear here after they link it.
              </p>
              {code ? (
                <div className="mt-4">
                  <BuyerCodeQr code={code.code} />
                </div>
              ) : null}
            </div>
          ) : (
            <ul className="mt-5 space-y-3">
              {referrals.map((referral) => (
                <ReferralRow key={referral.id} referral={referral} />
              ))}
            </ul>
          )}
        </section>

        <div className="flex flex-col gap-4">
          <section
            className={`${cardCls} flex flex-col items-center gap-4 text-center`}
            aria-labelledby="referral-code-title"
          >
            <div className="w-full text-left">
              <h2
                id="referral-code-title"
                className="text-[17px] font-semibold text-foreground-heading"
              >
                Your buyer code
              </h2>
              <p className="mt-0.5 text-[13px] text-foreground-muted">
                Sellers scan this to add rewards to your account.
              </p>
            </div>
            {code ? (
              <>
                <div className="rounded-2xl bg-white p-3">
                  <QRCodeSVG
                    value={code.code}
                    size={176}
                    level="M"
                    marginSize={0}
                    title="Buyer code QR"
                  />
                </div>
                <p className="font-mono text-[15px] font-semibold tracking-[0.04em] text-foreground-heading">
                  {code.code}
                </p>
                <BuyerCodeQr code={code.code} />
              </>
            ) : (
              <Link
                href="/buyer/setup"
                className="block w-full rounded-xl bg-status-warning-surface p-4 text-sm text-status-warning"
              >
                Enter your buyer details to generate your QR code.
              </Link>
            )}
          </section>
          <section className={cardCls} aria-labelledby="how-it-works-title">
            <h2 id="how-it-works-title" className="text-lg font-semibold text-foreground-heading">
              How it works
            </h2>
            <ol className="mt-4 space-y-4">
              {[
                "Share your buyer code with an eligible agricultural seller.",
                "The seller applies and links your code to their account.",
                "You earn Komo Coins when the seller completes eligible sales.",
              ].map((text, index) => (
                <li key={text} className="flex gap-3">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-primary/15 text-[13px] font-bold text-primary">
                    {index + 1}
                  </span>
                  <span className="text-sm text-foreground-body">{text}</span>
                </li>
              ))}
            </ol>
            <p className="mt-4 border-t border-border pt-4 text-[13px] text-foreground-muted">
              Your own purchases are excluded from seller referral rewards, to reduce self-referral
              abuse.
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}

function MetricCard({
  icon,
  label,
  value,
  detail,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <div className={cardCls}>
      <div className="flex items-center gap-2 text-primary">
        {icon}
        <p className="text-sm font-semibold">{label}</p>
      </div>
      <p className="mt-3 text-[28px] font-bold leading-9 tracking-[-0.01em] text-foreground-heading">
        {value}
      </p>
      <p className="mt-1 text-xs text-foreground-muted">{detail}</p>
    </div>
  );
}

function ReferralRow({ referral }: { referral: BuyerReferral }) {
  const status =
    referral.status === "active"
      ? "Active"
      : referral.status === "pending"
        ? "Pending first eligible sale"
        : "Paused";

  return (
    <li className="rounded-xl border border-border bg-surface-muted p-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="rounded-lg bg-primary/10 p-2 text-primary">
            <Store className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-semibold text-foreground-heading">
              {referral.sellerName || "KOMOLA seller"}
            </h3>
            <p className="mt-1 text-xs text-foreground-muted">
              Linked {new Date(referral.createdAt).toLocaleDateString("en-IN")}
              {referral.activatedAt
                ? ` · Activated ${new Date(referral.activatedAt).toLocaleDateString("en-IN")}`
                : ""}
            </p>
          </div>
        </div>
        <span className="inline-flex w-fit rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
          {status}
        </span>
      </div>
      <div className="mt-4 grid gap-3 border-t border-border pt-4 sm:grid-cols-2">
        <div>
          <p className="text-xs text-foreground-muted">Points earned from this seller</p>
          <p className="mt-1 text-xl font-bold text-status-success">
            {referral.awardedCoins.toLocaleString("en-IN")} coins
          </p>
        </div>
        <div>
          <p className="text-xs text-foreground-muted">Eligible sales through this seller</p>
          <p className="mt-1 text-xl font-bold text-foreground-heading">
            {formatPaise(referral.eligibleSalesMinor)}
          </p>
        </div>
      </div>
    </li>
  );
}

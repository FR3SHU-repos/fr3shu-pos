"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Palette, Pencil } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { BuyerCodeQr } from "@/shared/components/buyer/BuyerCodeQr";
import { KomoAvatar } from "@/shared/components/avatar/KomoAvatar";
import { Skeleton } from "@/shared/components/ui";
import { identityApi, rewardsApi } from "@/shared/lib/api";
import type { DiscoveryCode, PersonProfile } from "@/shared/lib/api/identity";
import { normaliseAvatar } from "@/shared/lib/avatar/avatar";
import type { BuyerAvatar } from "@/shared/lib/avatar/avatar";

export default function BuyerProfilePage() {
  const [profile, setProfile] = useState<PersonProfile | null>(null);
  const [avatar, setAvatar] = useState<BuyerAvatar | null>(null);
  const [code, setCode] = useState<DiscoveryCode | null>(null);
  const [coins, setCoins] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    void Promise.all([
      identityApi.profile(),
      identityApi.discoveryCode(),
      identityApi.avatar(),
      rewardsApi.summary(),
    ]).then(([person, discovery, avatarResult, rewards]) => {
      if (!person.success || !person.data) {
        setError(person.message || "Could not load your buyer profile");
        return;
      }
      setProfile(person.data);
      if (discovery.success) setCode(discovery.data);
      if (avatarResult.success && avatarResult.data)
        setAvatar(normaliseAvatar(avatarResult.data.avatar));
      if (rewards.success && rewards.data) setCoins(rewards.data.lifetimeEarnedCoins);
    });
  }, []);

  if (!profile && !error) {
    return (
      <main className="mx-auto min-h-screen max-w-6xl space-y-4 bg-background p-4 pb-32 sm:p-8">
        <Skeleton className="h-10 w-40" />
        <Skeleton className="h-56 w-full" />
      </main>
    );
  }

  const card = "rounded-2xl border border-border bg-surface-card";
  const phone =
    profile?.contacts.find((contact) => contact.type === "phone" && contact.primary) ??
    profile?.contacts.find((contact) => contact.type === "phone");
  const address = profile?.address;
  const addressLine = address
    ? [address.line1, address.line2, address.city, address.state].filter(Boolean).join(", ")
    : "";
  const details: [string, string, boolean?][] = [
    ["Full name", profile?.displayName ?? ""],
    ["Mobile number", phone ? phone.value.replace(/^\+91/, "") : "—"],
    ["Location", profile?.locationName || profile?.locationCode || "—"],
    ["PIN code", address?.postalCode || "—"],
    ["Address", addressLine || "—", true],
  ];

  return (
    <main className="mx-auto min-h-screen max-w-6xl space-y-7 bg-background p-4 pb-32 sm:p-8 lg:px-10 lg:py-8 lg:pb-8">
      <header>
        <h1 className="text-[32px] font-bold leading-10 tracking-[-0.01em] text-foreground-heading">
          My profile
        </h1>
        <p className="mt-1 text-[15px] text-foreground-muted">
          Your account, buyer code and details.
        </p>
      </header>

      {error ? (
        <p role="alert" className="rounded-2xl bg-status-danger-surface p-4 text-status-danger">
          {error}
        </p>
      ) : profile ? (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_344px] lg:items-start">
          <div className="space-y-4">
            <section
              className={`${card} flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:gap-6`}
              aria-label="Buyer details"
            >
              <KomoAvatar
                avatar={avatar}
                view="head"
                className="h-28 w-28 shrink-0 rounded-[22px]"
                priority
              />
              <div className="min-w-0 flex-1">
                <p className="text-[26px] font-bold leading-8 text-foreground-heading">
                  {profile.displayName}
                </p>
                <p className="mt-1.5 text-sm text-foreground-muted">
                  {profile.locationName || profile.locationCode || "Buyer account"}
                </p>
                <span className="mt-2 inline-flex h-6 items-center rounded-full border border-primary/30 bg-primary/10 px-2.5 text-xs font-semibold text-primary">
                  {coins} coins earned
                </span>
              </div>
              <Link
                href="/buyer/avatar"
                className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl bg-primary px-4 text-[15px] font-semibold text-primary-foreground"
              >
                <Pencil className="h-[18px] w-[18px]" />
                Edit avatar
              </Link>
            </section>

            <section className={`${card} p-6`} aria-labelledby="profile-details-title">
              <div className="flex items-center justify-between">
                <h2
                  id="profile-details-title"
                  className="text-lg font-semibold text-foreground-heading"
                >
                  Your details
                </h2>
                <Link
                  href="/buyer/profile/edit"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary"
                >
                  Edit details
                  <Pencil className="h-4 w-4" />
                </Link>
              </div>
              <dl className="mt-4 grid gap-x-6 gap-y-[18px] sm:grid-cols-2">
                {details.map(([label, value, wide]) => (
                  <div key={label} className={`flex flex-col gap-1 ${wide ? "sm:col-span-2" : ""}`}>
                    <dt className="text-xs font-semibold uppercase tracking-[0.06em] text-foreground-muted">
                      {label}
                    </dt>
                    <dd className="text-[15px] text-foreground-heading">{value}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <Link
              href="/buyer/appearance"
              className={`${card} flex items-center gap-3 p-5 text-sm font-semibold text-foreground-heading hover:bg-surface-muted`}
            >
              <Palette className="h-5 w-5 text-primary" />
              <span className="flex-1">Appearance</span>
              <span className="text-xs font-normal text-foreground-muted">
                Theme and accent colour
              </span>
            </Link>
          </div>

          <section
            className={`${card} flex flex-col items-center gap-4 p-6 text-center`}
            aria-labelledby="profile-code-title"
          >
            <div className="w-full text-left">
              <h2
                id="profile-code-title"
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
              <p className="w-full rounded-xl bg-status-warning-surface p-4 text-sm text-status-warning">
                Your buyer code is not available yet. Complete your buyer details first.
              </p>
            )}
          </section>
        </div>
      ) : null}
    </main>
  );
}

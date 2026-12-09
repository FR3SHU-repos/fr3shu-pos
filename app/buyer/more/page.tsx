"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { UsersRound } from "lucide-react";
import { KomoAvatar } from "@/shared/components/avatar/KomoAvatar";
import { identityApi } from "@/shared/lib/api";
import { normaliseAvatar } from "@/shared/lib/avatar/avatar";
import type { BuyerAvatar } from "@/shared/lib/avatar/avatar";

export default function BuyerMorePage() {
  const [avatar, setAvatar] = useState<BuyerAvatar | null>(null);

  useEffect(() => {
    void identityApi.avatar().then((result) => {
      if (result.success && result.data) setAvatar(normaliseAvatar(result.data.avatar));
    });
  }, []);

  const card =
    "flex flex-col gap-4 rounded-2xl border border-border bg-surface-card p-6 sm:flex-row sm:items-center sm:gap-5";

  return (
    <main className="mx-auto min-h-screen max-w-6xl space-y-7 bg-background p-4 pb-32 sm:p-8 lg:px-10 lg:py-8 lg:pb-8">
      <header>
        <h1 className="text-[32px] font-bold leading-10 tracking-[-0.01em] text-foreground-heading">
          More
        </h1>
        <p className="mt-1 text-[15px] text-foreground-muted">Extras for your buyer account.</p>
      </header>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className={card}>
          <KomoAvatar
            avatar={avatar}
            view="head"
            className="h-[72px] w-[72px] shrink-0 rounded-2xl"
            label="Your Komo avatar"
          />
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-semibold text-foreground-heading">Customize your Komo</h2>
            <p className="mt-1 text-sm text-foreground-muted">
              Outfits, looks and colours. Spend points to unlock items you keep forever.
            </p>
          </div>
          <Link
            href="/buyer/avatar"
            className="inline-flex h-10 shrink-0 items-center justify-center rounded-xl bg-primary px-[18px] text-[15px] font-semibold text-primary-foreground"
          >
            Avatars
          </Link>
        </section>
        <section className={card}>
          <span className="grid h-[72px] w-[72px] shrink-0 place-items-center rounded-2xl bg-primary/15 text-primary">
            <UsersRound className="h-8 w-8" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-semibold text-foreground-heading">Invite a seller</h2>
            <p className="mt-1 text-sm text-foreground-muted">
              Share your buyer code with an agri seller and earn Komo Coins.
            </p>
          </div>
          <Link
            href="/buyer/referrals"
            className="inline-flex h-10 shrink-0 items-center justify-center rounded-xl border border-border bg-surface-muted px-[18px] text-[15px] font-semibold text-foreground-heading"
          >
            Referrals
          </Link>
        </section>
      </div>
    </main>
  );
}

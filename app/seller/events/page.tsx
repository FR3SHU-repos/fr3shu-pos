"use client";

import Link from "next/link";
import { CalendarDays, ChevronRight, Plus, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { eventsApi } from "@/shared/lib/api";
import type { OrgEvent, SellerEvent } from "@/shared/lib/api/events";
import {
  cardCls,
  EmptyState,
  ghostBtnCls,
  inputCls,
  primaryBtnCls,
  SkeletonRows,
  StatusBadge,
} from "@/shared/components/ui";

export default function SellerEventsPage() {
  const [organised, setOrganised] = useState<OrgEvent[]>([]);
  const [selling, setSelling] = useState<SellerEvent[]>([]);
  const [code, setCode] = useState("");
  const [stallName, setStallName] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  async function load() {
    setLoading(true);
    const [mine, events] = await Promise.all([eventsApi.mine(), eventsApi.sellerEvents()]);
    if (mine.success) setOrganised(mine.data?.items ?? []);
    if (events.success) setSelling(events.data?.items ?? []);
    if (!mine.success || !events.success)
      setMessage((!mine.success ? mine.message : events.message) || "Could not load events");
    setLoading(false);
  }
  useEffect(() => {
    void load();
  }, []);
  async function join(event: React.FormEvent) {
    event.preventDefault();
    if (busy || !code.trim()) return;
    setBusy(true);
    setMessage("");
    const result = await eventsApi.joinSellerEvent({
      shareCode: code.trim(),
      stallName: stallName.trim() || undefined,
    });
    if (!result.success) setMessage(result.message);
    else {
      setCode("");
      setStallName("");
      setMessage("Request sent to the organizer.");
      await load();
    }
    setBusy(false);
  }
  return (
    <div className="mx-auto max-w-6xl space-y-7">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[32px] font-bold leading-10 tracking-[-0.01em] text-foreground-heading">
            Events
          </h1>
          <p className="mt-1 text-sm text-foreground-muted">
            Run your own event or join one as a seller.
          </p>
        </div>
        <Link href="/seller/events/new" className={primaryBtnCls}>
          <Plus className="h-4 w-4" />
          Create event
        </Link>
      </header>
      {message ? (
        <p
          role="status"
          className="rounded-xl border border-border bg-surface-muted p-3 text-sm text-foreground-body"
        >
          {message}
        </p>
      ) : null}
      <section className={`${cardCls} space-y-4`}>
        <div>
          <h2 className="text-lg font-semibold text-foreground-heading">Join an event</h2>
          <p className="text-sm text-foreground-muted">Ask the organizer for their share code.</p>
        </div>
        <form className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]" onSubmit={join}>
          <input
            className={inputCls}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Event share code, e.g. VIZ-8K2P"
            required
          />
          <input
            className={inputCls}
            value={stallName}
            onChange={(e) => setStallName(e.target.value)}
            placeholder="Stall name (optional)"
          />
          <button className={primaryBtnCls} disabled={busy}>
            {busy ? "Sending…" : "Request access"}
          </button>
        </form>
      </section>
      {loading ? (
        <SkeletonRows rows={4} />
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          <section className={`${cardCls} space-y-1`}>
            <div className="flex items-baseline justify-between">
              <h2 className="text-lg font-semibold text-foreground-heading">Events you organise</h2>
              {organised.length ? (
                <span className="text-sm text-foreground-muted">
                  {organised.length} event{organised.length === 1 ? "" : "s"}
                </span>
              ) : null}
            </div>
            {organised.length ? (
              organised.map((event) => (
                <Link
                  key={event.id}
                  href={`/seller/events/${event.id}`}
                  className="flex items-center gap-4 border-b border-border/70 py-4 last:border-b-0 hover:opacity-90"
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-surface-muted text-primary">
                    <CalendarDays className="h-5 w-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <strong className="block truncate text-sm text-foreground-heading">
                      {event.name}
                    </strong>
                    <span className="mt-0.5 block truncate text-xs text-foreground-muted">
                      {event.venueName}
                    </span>
                  </span>
                  <StatusBadge status={event.status} />
                  <ChevronRight className="h-4 w-4 shrink-0 text-foreground-muted" />
                </Link>
              ))
            ) : (
              <EmptyState
                icon={<CalendarDays className="h-7 w-7" />}
                title="No events yet"
                description="Create your first event to get started."
              />
            )}
          </section>
          <section className={`${cardCls} space-y-1`}>
            <h2 className="text-lg font-semibold text-foreground-heading">Events you sell at</h2>
            {selling.length ? (
              selling.map((event) => (
                <Link
                  key={event.id}
                  href={`/seller/events/${event.eventId}`}
                  className="flex items-center gap-4 border-b border-border/70 py-4 last:border-b-0 hover:opacity-90"
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-surface-muted text-primary">
                    <Users className="h-5 w-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <strong className="block truncate text-sm text-foreground-heading">
                      {event.eventName}
                    </strong>
                    <span className="mt-0.5 block truncate text-xs text-foreground-muted">
                      {event.productCount} products
                    </span>
                  </span>
                  <StatusBadge status={event.status} />
                  <ChevronRight className="h-4 w-4 shrink-0 text-foreground-muted" />
                </Link>
              ))
            ) : (
              <EmptyState
                icon={<Users className="h-7 w-7" />}
                title="No seller events"
                description="Join an event with a share code above."
              />
            )}
          </section>
        </div>
      )}
    </div>
  );
}

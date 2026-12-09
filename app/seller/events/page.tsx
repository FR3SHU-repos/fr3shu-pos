"use client";

import Link from "next/link";
import { CalendarDays, Plus, Users } from "lucide-react";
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
    <main className="mx-auto max-w-5xl space-y-6 p-4 pb-32 sm:p-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            Seller workspace
          </p>
          <h1 className="mt-1 text-3xl font-bold text-foreground-heading">Events</h1>
          <p className="mt-2 text-sm text-foreground-muted">
            Run your own event or join one as a seller.
          </p>
        </div>
        <Link href="/seller/events/new" className={primaryBtnCls}>
          <Plus className="h-4 w-4" />
          Create event
        </Link>
      </header>
      {message ? (
        <p role="status" className="rounded-xl bg-surface-muted p-3 text-sm">
          {message}
        </p>
      ) : null}
      <section className={`${cardCls} space-y-4`}>
        <div>
          <h2 className="text-lg font-bold">Join an event</h2>
          <p className="text-sm text-foreground-muted">Ask the organizer for their share code.</p>
        </div>
        <form className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]" onSubmit={join}>
          <input
            className={inputCls}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Event share code"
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
          <section className={`${cardCls} space-y-3`}>
            <h2 className="text-lg font-bold">Events you organise</h2>
            {organised.length ? (
              organised.map((event) => (
                <Link
                  key={event.id}
                  href={`/seller/events/${event.id}`}
                  className="flex items-center justify-between gap-3 rounded-2xl bg-surface p-4 hover:bg-surface-muted"
                >
                  <span>
                    <strong className="block">{event.name}</strong>
                    <span className="mt-1 block text-sm text-foreground-muted">
                      {event.status} · {event.venueName}
                    </span>
                  </span>
                  <CalendarDays className="h-5 w-5 text-primary" />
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
          <section className={`${cardCls} space-y-3`}>
            <h2 className="text-lg font-bold">Events you sell at</h2>
            {selling.length ? (
              selling.map((event) => (
                <Link
                  key={event.id}
                  href={`/seller/events/${event.eventId}`}
                  className="flex items-center justify-between gap-3 rounded-2xl bg-surface p-4 hover:bg-surface-muted"
                >
                  <span>
                    <strong className="block">{event.eventName}</strong>
                    <span className="mt-1 block text-sm text-foreground-muted">
                      {event.status} · {event.productCount} products
                    </span>
                  </span>
                  <Users className="h-5 w-5 text-primary" />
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
    </main>
  );
}

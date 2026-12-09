"use client";

import Link from "next/link";
import { CalendarDays, Clock, MapPin, Search, Store, Ticket } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { eventsApi } from "@/shared/lib/api";
import type { BuyerEvent } from "@/shared/lib/api/events";
import { EmptyState, SkeletonRows } from "@/shared/components/ui";

type Filter = "all" | "live" | "weekend" | "free" | string;

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "live", label: "Happening now" },
  { id: "weekend", label: "This weekend" },
  { id: "farmers_market", label: "Farmers markets" },
  { id: "organic", label: "Organic" },
  { id: "food", label: "Food" },
  { id: "handloom", label: "Handloom" },
  { id: "handicrafts", label: "Handicrafts" },
  { id: "free", label: "Free entry" },
];

const CATEGORY_LABEL: Record<string, string> = {
  organic: "Organic",
  food: "Food",
  handloom: "Handloom",
  handicrafts: "Handicrafts",
  farmers_market: "Farmers market",
  other: "Event",
};

const DAY_MS = 24 * 60 * 60 * 1000;

function dayStart(date: string) {
  return new Date(`${date}T00:00:00`);
}

function firstDay(event: BuyerEvent) {
  return event.days?.[0];
}

function lastDay(event: BuyerEvent) {
  return event.days?.[event.days.length - 1];
}

function startsInDays(event: BuyerEvent) {
  const first = firstDay(event);
  if (!first) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((dayStart(first.date).getTime() - today.getTime()) / DAY_MS);
}

function isLive(event: BuyerEvent) {
  return event.phase === "live";
}

function isThisWeekend(event: BuyerEvent) {
  const now = new Date();
  const sat = new Date(now);
  sat.setHours(0, 0, 0, 0);
  const dow = sat.getDay();
  const toSat = dow === 0 ? -1 : 6 - dow;
  sat.setDate(sat.getDate() + toSat);
  const mon = new Date(sat.getTime() + 2 * DAY_MS);
  return (event.days ?? []).some((d) => {
    const t = dayStart(d.date).getTime();
    return t >= sat.getTime() && t < mon.getTime();
  });
}

function timing(event: BuyerEvent) {
  if (isLive(event)) return "Live now";
  const n = startsInDays(event);
  if (n === null) return "Dates to be announced";
  if (n <= 0) return "Today";
  if (n === 1) return "Starts tomorrow";
  return `Starts in ${n} days`;
}

function dateRange(event: BuyerEvent) {
  const first = firstDay(event);
  const last = lastDay(event);
  if (!first || !last) return "Dates to be announced";
  const fmt = (d: string) =>
    dayStart(d).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  return first.date === last.date ? fmt(first.date) : `${fmt(first.date)} – ${fmt(last.date)}`;
}

function hours(event: BuyerEvent) {
  const first = firstDay(event);
  return first ? `${first.opens} – ${first.closes}` : "";
}

function sellers(n: number) {
  return `${n} ${n === 1 ? "seller" : "sellers"}`;
}

function fee(event: BuyerEvent) {
  if (!event.entryFeeMinor) return "Free entry";
  return `₹${(event.entryFeeMinor / 100).toLocaleString("en-IN")} entry`;
}

function badge(event: BuyerEvent) {
  const first = firstDay(event);
  if (!first) return null;
  const d = dayStart(first.date);
  return { month: d.toLocaleDateString("en-IN", { month: "short" }), day: d.getDate() };
}

function categoryLabel(event: BuyerEvent) {
  return CATEGORY_LABEL[event.category ?? ""] ?? "Event";
}

const tagCls = "inline-flex h-6 items-center rounded-full border px-2.5 text-xs font-semibold";

function Cover({ event, className }: { event: BuyerEvent; className: string }) {
  return (
    <div className={`bg-surface-muted ${className}`}>
      {event.coverImageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={event.coverImageUrl} alt="" className="h-full w-full object-cover" />
      ) : (
        <div className="grid h-full w-full place-items-center bg-gradient-to-br from-primary/20 via-surface-muted to-surface-card text-foreground-muted">
          <Ticket className="h-9 w-9" />
        </div>
      )}
    </div>
  );
}

export default function EventsPage() {
  const [items, setItems] = useState<BuyerEvent[]>([]);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load(value = query, active: Filter = filter) {
    setLoading(true);
    const isCategory = active in CATEGORY_LABEL;
    const result = await eventsApi.list({
      q: value.trim() || undefined,
      category: isCategory ? active : undefined,
      free: active === "free" ? true : undefined,
      limit: 30,
      offset: 0,
    });
    if (result.success) {
      setItems(result.data?.items ?? []);
      setError("");
    } else setError(result.message);
    setLoading(false);
  }
  useEffect(() => {
    void load("", "all");
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function pick(next: Filter) {
    setFilter(next);
    void load(query, next);
  }

  const sorted = useMemo(() => {
    const list = items.filter((e) =>
      filter === "live" ? isLive(e) : filter === "weekend" ? isThisWeekend(e) : true,
    );
    return [...list].sort(
      (a, b) =>
        Number(isLive(b)) - Number(isLive(a)) ||
        (firstDay(a)?.date ?? "9").localeCompare(firstDay(b)?.date ?? "9"),
    );
  }, [items, filter]);

  const city = items.find((e) => e.locationName)?.locationName;
  const featured = filter === "all" && !query.trim() ? sorted[0] : undefined;
  const rest = featured ? sorted.slice(1) : sorted;

  return (
    <main className="mx-auto max-w-6xl space-y-7 p-4 pb-32 sm:p-8 lg:px-10 lg:py-8 lg:pb-8">
      <header className="sm:pr-14">
        <h1 className="text-[32px] font-bold leading-10 tracking-[-0.01em] text-foreground-heading">
          Local events
        </h1>
        <p className="mt-1 text-[15px] text-foreground-muted">
          {city
            ? `Markets, fairs and community events in ${city}`
            : "Markets, fairs and community events near you"}
        </p>
      </header>

      <div className="space-y-4">
        <form
          className="flex gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            void load();
          }}
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-foreground-muted" />
            <input
              className="h-11 w-full rounded-xl border border-border bg-surface-card pl-10 pr-3 text-[15px] text-foreground-heading outline-none placeholder:text-foreground-muted focus:border-primary focus:ring-4 focus:ring-primary/20"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search events, venues, or markets"
              aria-label="Search events"
            />
          </div>
          <button className="inline-flex h-11 items-center rounded-xl bg-primary px-[18px] text-[15px] font-semibold text-primary-foreground">
            Search
          </button>
        </form>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter events">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={filter === f.id}
              onClick={() => pick(f.id)}
              className={`h-9 rounded-full border px-3.5 text-sm font-semibold transition ${
                filter === f.id
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-surface-card text-foreground-body hover:bg-surface-muted"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <p
          role="alert"
          className="rounded-xl bg-status-danger-surface p-4 text-sm text-status-danger"
        >
          {error}{" "}
          <button className="font-semibold underline" onClick={() => void load()}>
            Retry
          </button>
        </p>
      ) : null}

      {loading ? (
        <SkeletonRows rows={5} />
      ) : sorted.length === 0 ? (
        <EmptyState
          icon={<CalendarDays className="h-8 w-8" />}
          title="No events found"
          description="Try another search or filter, or check back soon."
        />
      ) : (
        <>
          {featured ? (
            <Link
              href={`/events/${featured.id}`}
              className="grid overflow-hidden rounded-2xl border border-border bg-surface-card transition hover:bg-surface-muted md:grid-cols-[1fr_1.1fr]"
            >
              <div className="relative min-h-56">
                <Cover event={featured} className="absolute inset-0" />
                <span
                  className={`${tagCls} absolute left-4 top-4 border-transparent bg-primary text-primary-foreground`}
                >
                  Next up
                </span>
              </div>
              <div className="space-y-3 p-6">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`${tagCls} border-border bg-surface-muted text-foreground-body`}>
                    {categoryLabel(featured)}
                  </span>
                  <span className={`${tagCls} border-primary/30 bg-primary/10 text-primary`}>
                    {timing(featured)}
                  </span>
                </div>
                <h2 className="text-2xl font-bold text-foreground-heading">{featured.name}</h2>
                <p className="line-clamp-3 text-[15px] text-foreground-muted">
                  {featured.description || "Explore stalls, products and sellers at this event."}
                </p>
                <div className="space-y-1.5 text-sm text-foreground-body">
                  <p className="flex items-center gap-2">
                    <CalendarDays className="h-4 w-4 text-primary" />
                    {dateRange(featured)}
                  </p>
                  {hours(featured) ? (
                    <p className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-primary" />
                      {hours(featured)}
                    </p>
                  ) : null}
                  <p className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-primary" />
                    {featured.venueName}
                  </p>
                  <p className="flex items-center gap-2">
                    <Store className="h-4 w-4 text-primary" />
                    {sellers(featured.sellerCount)}
                    {featured.productCount ? ` · ${featured.productCount} products` : ""} ·{" "}
                    {fee(featured)}
                  </p>
                </div>
                <div className="flex gap-2 pt-1">
                  <span className="inline-flex h-10 items-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground">
                    View event
                  </span>
                  <span className="inline-flex h-10 items-center rounded-xl border border-border bg-surface-muted px-4 text-sm font-semibold text-foreground-heading">
                    {featured.hasPlan ? "Plan saved" : "Plan my visit"}
                  </span>
                </div>
              </div>
            </Link>
          ) : null}

          {rest.length > 0 ? (
            <section className="space-y-4">
              {featured ? (
                <h2 className="text-lg font-semibold text-foreground-heading">
                  Happening now and upcoming
                </h2>
              ) : null}
              <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                {rest.map((event) => {
                  const b = badge(event);
                  return (
                    <Link
                      key={event.id}
                      href={`/events/${event.id}`}
                      className="group overflow-hidden rounded-2xl border border-border bg-surface-card transition hover:bg-surface-muted"
                    >
                      <Cover event={event} className="relative h-40" />
                      <div className="-mt-40 flex h-40 flex-col justify-between p-3">
                        <div className="flex items-start justify-between">
                          {b ? (
                            <span className="rounded-xl bg-surface-card px-2.5 py-1 text-center leading-tight shadow">
                              <span className="block text-[11px] font-semibold uppercase text-primary">
                                {b.month}
                              </span>
                              <span className="block text-lg font-bold text-foreground-heading">
                                {b.day}
                              </span>
                            </span>
                          ) : (
                            <span />
                          )}
                          {event.hasPlan ? (
                            <span
                              className={`${tagCls} border-transparent bg-primary text-primary-foreground`}
                            >
                              In your plan
                            </span>
                          ) : null}
                        </div>
                        <span
                          className={`${tagCls} w-fit border-transparent bg-surface-card text-foreground-heading`}
                        >
                          {timing(event)}
                        </span>
                      </div>
                      <div className="space-y-1.5 p-4">
                        <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                          {categoryLabel(event)}
                        </p>
                        <h3 className="text-[17px] font-semibold text-foreground-heading group-hover:text-primary">
                          {event.name}
                        </h3>
                        <p className="flex items-center gap-1.5 text-[13px] text-foreground-muted">
                          <CalendarDays className="h-3.5 w-3.5" />
                          {dateRange(event)}
                        </p>
                        <p className="flex items-center gap-1.5 text-[13px] text-foreground-muted">
                          <MapPin className="h-3.5 w-3.5" />
                          {event.venueName}
                        </p>
                        <div className="mt-2 flex items-center justify-between border-t border-border pt-3 text-[13px] text-foreground-muted">
                          <span>
                            {sellers(event.sellerCount)}
                            {event.productCount ? ` · ${event.productCount} products` : ""}
                          </span>
                          <span
                            className={`${tagCls} ${event.entryFeeMinor ? "border-border bg-surface-muted text-foreground-body" : "border-status-success/30 bg-status-success/10 text-status-success"}`}
                          >
                            {fee(event)}
                          </span>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          ) : null}
        </>
      )}
    </main>
  );
}

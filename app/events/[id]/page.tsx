"use client";

import Link from "next/link";
import {
  ArrowLeft,
  Bell,
  CalendarDays,
  Clock,
  ExternalLink,
  Globe,
  Instagram,
  MapPin,
  MessageCircle,
  Search,
  Store,
  Ticket,
} from "lucide-react";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { eventsApi } from "@/shared/lib/api";
import type { BuyerEvent, EventStall, VisitPlan } from "@/shared/lib/api/events";
import { EmptyState, Skeleton } from "@/shared/components/ui";

const card = "rounded-2xl border border-border bg-surface-card";
const tag = "inline-flex h-6 items-center rounded-full border px-2.5 text-xs font-semibold";
const CATEGORY: Record<string, string> = {
  organic: "Organic",
  food: "Food",
  handloom: "Handloom",
  handicrafts: "Handicrafts",
  farmers_market: "Farmers market",
  other: "Event",
};
type EventAd = {
  id: string;
  advertiser: string;
  title: string;
  description: string;
  imageUrl: string;
  websiteUrl: string;
  instagram: string;
  whatsapp: string;
  placeName: string;
  address: string;
  mapUrl: string;
  displayCount: number;
};

function socialUrl(kind: "instagram" | "whatsapp", v: string) {
  if (/^https?:\/\//i.test(v)) return v;
  const h = v.replace(/^@/, "");
  return kind === "instagram"
    ? `https://instagram.com/${h}`
    : `https://wa.me/${h.replace(/\D/g, "")}`;
}

function AdCard({
  ads,
  index,
  onPick,
  compact,
}: {
  ads: EventAd[];
  index: number;
  onPick: (i: number) => void;
  compact?: boolean;
}) {
  const ad = ads[index % ads.length];
  if (!ad) return null;
  const links = [
    ad.websiteUrl
      ? {
          href: /^https?:\/\//i.test(ad.websiteUrl) ? ad.websiteUrl : `https://${ad.websiteUrl}`,
          label: "Website",
          Icon: Globe,
        }
      : null,
    ad.instagram
      ? { href: socialUrl("instagram", ad.instagram), label: "Instagram", Icon: Instagram }
      : null,
    ad.whatsapp
      ? { href: socialUrl("whatsapp", ad.whatsapp), label: "WhatsApp", Icon: MessageCircle }
      : null,
    ad.mapUrl ? { href: ad.mapUrl, label: "Location", Icon: MapPin } : null,
  ].filter(Boolean) as { href: string; label: string; Icon: typeof Globe }[];
  return (
    <section className={`${card} overflow-hidden`} aria-label="Sponsored">
      <div className={compact ? "grid sm:grid-cols-[220px_1fr]" : ""}>
        {ad.imageUrl ? (
          /* eslint-disable-next-line @next/next/no-img-element */ <img
            src={ad.imageUrl}
            alt=""
            className={compact ? "h-full min-h-36 w-full object-cover" : "h-40 w-full object-cover"}
          />
        ) : null}
        <div className="space-y-2 p-4">
          <div className="flex items-center justify-between">
            <span className={`${tag} border-border bg-surface-muted text-foreground-muted`}>
              Sponsored
            </span>
            {ads.length > 1 ? (
              <span className="flex gap-1.5" role="group" aria-label="Ad position">
                {ads.map((a, i) => (
                  <button
                    key={a.id}
                    type="button"
                    aria-label={`Show ad ${i + 1}`}
                    onClick={() => onPick(i)}
                    className={`h-1.5 rounded-full transition-all ${i === index % ads.length ? "w-5 bg-primary" : "w-1.5 bg-border"}`}
                  />
                ))}
              </span>
            ) : null}
          </div>
          <p className="text-xs font-semibold text-primary">{ad.advertiser}</p>
          <h3 className="font-bold text-foreground-heading">{ad.title}</h3>
          {ad.description ? (
            <p className="line-clamp-3 text-sm text-foreground-muted">{ad.description}</p>
          ) : null}
          {ad.placeName || ad.address ? (
            <p className="flex items-start gap-1.5 text-xs text-foreground-muted">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {[ad.placeName, ad.address].filter(Boolean).join(" · ")}
            </p>
          ) : null}
          {links.length ? (
            <div className="flex flex-wrap gap-2 pt-1">
              {links.map(({ href, label, Icon }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noreferrer noopener sponsored"
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-surface-muted px-2.5 text-xs font-semibold text-foreground-heading hover:border-primary/50"
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </a>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

const SLOTS = [
  ["10-12", "10 – 12"],
  ["12-2", "12 – 2"],
  ["2-4", "2 – 4"],
  ["4-6", "4 – 6"],
  ["6-8", "6 – 8"],
] as const;
const slotText = (v: string) => SLOTS.find(([k]) => k === v)?.[1] ?? v;
const fmtDay = (d: string, opts: Intl.DateTimeFormatOptions) =>
  new Date(`${d}T00:00:00`).toLocaleDateString("en-IN", opts);

export default function EventDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [event, setEvent] = useState<BuyerEvent | null>(null);
  const [stalls, setStalls] = useState<EventStall[]>([]);
  const [plan, setPlan] = useState<VisitPlan | null>(null);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [ads, setAds] = useState<EventAd[]>([]);
  const [adIndex, setAdIndex] = useState(0);
  const [slots, setSlots] = useState<Record<string, string | undefined>>({});
  const [partySize, setPartySize] = useState(1);
  const [remind, setRemind] = useState(true);
  const [planMsg, setPlanMsg] = useState("");

  useEffect(() => {
    let active = true;
    void eventsApi.eventAds(id).then((r) => {
      if (active && r.success) setAds(r.data?.items ?? []);
    });
    return () => {
      active = false;
    };
  }, [id]);
  useEffect(() => {
    if (ads.length < 2) return;
    const t = setInterval(() => setAdIndex((i) => (i + 1) % ads.length), 30000);
    return () => clearInterval(t);
  }, [ads.length]);
  async function loadStalls(value = "") {
    const result = await eventsApi.stalls(id, value || undefined);
    if (result.success) setStalls(result.data?.items ?? []);
    else setError(result.message);
  }
  useEffect(() => {
    let active = true;
    void Promise.all([eventsApi.get(id), eventsApi.stalls(id), eventsApi.visitPlan(id)]).then(
      ([eventResult, stallResult, planResult]) => {
        if (!active) return;
        if (eventResult.success) setEvent(eventResult.data);
        else setError(eventResult.message);
        if (stallResult.success) setStalls(stallResult.data?.items ?? []);
        if (planResult.success) {
          setPlan(planResult.data);
          hydrate(planResult.data);
        }
        setLoading(false);
      },
    );
    return () => {
      active = false;
    };
  }, [id]);
  function hydrate(p: VisitPlan | null) {
    if (!p) return;
    setPartySize(p.partySize || 1);
    setRemind(p.remind);
    setSlots(Object.fromEntries((p.days ?? []).map((d) => [d.dayId, d.slot])));
  }
  async function savePlan() {
    if (!event || saving) return;
    const days = (event.days ?? [])
      .filter((d) => slots[d.id])
      .map((d) => ({ dayId: d.id, slot: slots[d.id] as string }));
    if (!days.length) {
      setPlanMsg("Pick at least one day and arrival time.");
      return;
    }
    setSaving(true);
    setPlanMsg("");
    const result = await eventsApi.saveVisitPlan(id, { partySize, remind, days });
    if (result.success) {
      setPlan(result.data);
      hydrate(result.data);
      setPlanMsg("Visit saved.");
    } else setPlanMsg(result.message);
    setSaving(false);
  }
  async function removePlan() {
    if (saving) return;
    setSaving(true);
    setPlanMsg("");
    const result = await eventsApi.removeVisitPlan(id);
    if (result.success) {
      setPlan(null);
      setSlots({});
      setPartySize(1);
      setRemind(true);
      setPlanMsg("Visit plan removed.");
    } else setPlanMsg(result.message);
    setSaving(false);
  }
  if (loading)
    return (
      <main className="mx-auto max-w-5xl space-y-4 p-4 sm:p-8">
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-64 w-full" />
      </main>
    );
  if (!event)
    return (
      <main className="mx-auto max-w-2xl p-4 sm:p-8">
        <p role="alert">{error || "Event not found"}</p>
      </main>
    );
  const planned = new Map((plan?.days ?? []).map((d) => [d.dayId, d.slot]));
  const fee = event.entryFeeMinor
    ? `₹${(event.entryFeeMinor / 100).toLocaleString("en-IN")}`
    : "Free";
  const live = event.phase === "live";
  const sellerCount = event.sellerCount ?? stalls.length;
  const venue = [event.venueName, event.venueAddress].filter(Boolean).join(" · ");
  return (
    <main className="mx-auto max-w-6xl space-y-6 p-4 pb-32 sm:p-8 lg:px-10 lg:py-8 lg:pb-8">
      <Link
        href="/events"
        className="inline-flex items-center gap-2 text-sm font-semibold text-foreground-muted hover:text-foreground-heading sm:pr-14"
      >
        <ArrowLeft className="h-4 w-4" />
        All events
      </Link>
      {error ? (
        <p
          role="alert"
          className="rounded-xl bg-status-danger-surface p-4 text-sm text-status-danger"
        >
          {error}
        </p>
      ) : null}
      <section className={`${card} relative overflow-hidden`}>
        <div className="relative h-56 bg-gradient-to-br from-primary/25 via-surface-muted to-surface-card sm:h-72">
          {event.coverImageUrl ? (
            /* eslint-disable-next-line @next/next/no-img-element */ <img
              src={event.coverImageUrl}
              alt=""
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="grid h-full place-items-center text-foreground-muted">
              <Ticket className="h-12 w-12" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 space-y-2 p-5 sm:p-7">
            <div className="flex flex-wrap gap-2">
              <span className={`${tag} border-transparent bg-surface-card text-foreground-heading`}>
                {CATEGORY[event.category ?? ""] ?? "Event"}
              </span>
              <span
                className={`${tag} border-transparent ${live ? "bg-primary text-primary-foreground" : "bg-surface-card text-foreground-heading"} capitalize`}
              >
                {live ? "Live now" : event.phase === "published" ? "Upcoming" : event.phase}
              </span>
            </div>
            <h1 className="text-3xl font-bold leading-tight text-white sm:text-4xl">
              {event.name}
            </h1>
            <p className="flex items-center gap-2 text-sm text-white/85">
              <MapPin className="h-4 w-4" />
              {event.venueName}
              {event.locationName ? ` · ${event.locationName}` : ""}
            </p>
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1fr_336px]">
        <div className="min-w-0 space-y-6">
          <section className={`${card} space-y-3 p-6`}>
            <h2 className="text-lg font-bold text-foreground-heading">About this event</h2>
            <p className="whitespace-pre-line text-[15px] leading-6 text-foreground-body">
              {event.description || "Explore stalls, products and sellers at this event."}
            </p>
            <p className="flex items-start gap-2 text-sm text-foreground-muted">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              {venue}
            </p>
          </section>

          {event.days?.length ? (
            <section className={`${card} space-y-4 p-6`}>
              <h2 className="text-lg font-bold text-foreground-heading">Schedule</h2>
              <ul className="grid gap-3 sm:grid-cols-2">
                {event.days.map((day) => (
                  <li
                    key={day.id}
                    className="flex items-center gap-4 rounded-xl border border-border bg-surface-muted p-4"
                  >
                    <span className="w-16 shrink-0 rounded-xl bg-surface-card py-2 text-center leading-tight">
                      <span className="block text-[11px] font-semibold uppercase tracking-wide text-primary">
                        {fmtDay(day.date, { month: "short" })}
                      </span>
                      <span className="block text-2xl font-bold text-foreground-heading">
                        {fmtDay(day.date, { day: "numeric" })}
                      </span>
                    </span>
                    <span className="min-w-0 flex-1 space-y-1">
                      <span className="block font-semibold text-foreground-heading">
                        {fmtDay(day.date, { weekday: "long" })}
                      </span>
                      <span className="flex items-center gap-1.5 whitespace-nowrap text-sm text-foreground-muted">
                        <Clock className="h-3.5 w-3.5 shrink-0" />
                        {day.opens} – {day.closes}
                      </span>
                      {planned.has(day.id) ? (
                        <span
                          className={`${tag} whitespace-nowrap border-primary/30 bg-primary/10 text-primary`}
                        >
                          You arrive {slotText(planned.get(day.id) as string)}
                        </span>
                      ) : null}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section className={`${card} space-y-4 p-6`}>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-foreground-heading">Stalls and sellers</h2>
                <p className="text-sm text-foreground-muted">
                  Browse what will be available at the event.
                </p>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void loadStalls(query);
                }}
              >
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground-muted" />
                  <input
                    className="h-10 w-56 rounded-xl border border-border bg-surface-muted pl-9 pr-3 text-sm text-foreground-heading outline-none placeholder:text-foreground-muted focus:border-primary focus:ring-4 focus:ring-primary/20"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search stalls"
                    aria-label="Search stalls"
                  />
                </div>
              </form>
            </div>
            {stalls.length ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {stalls.map((stall) => (
                  <Link
                    key={stall.id}
                    href={`/events/${id}/stalls/${stall.id}`}
                    className="group flex gap-3 rounded-xl border border-border bg-surface-muted p-4 transition hover:border-primary/50"
                  >
                    <span className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-surface-card text-primary">
                      {stall.logoUrl ? (
                        /* eslint-disable-next-line @next/next/no-img-element */ <img
                          src={stall.logoUrl}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Store className="h-5 w-5" />
                      )}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-semibold text-foreground-heading group-hover:text-primary">
                        {stall.stallName}
                      </span>
                      <span className="line-clamp-1 block text-sm text-foreground-muted">
                        {stall.description || "Seller stall"}
                      </span>
                      <span className="mt-1.5 block text-xs text-foreground-muted">
                        {stall.productCount} {stall.productCount === 1 ? "product" : "products"}
                        {stall.stallNumber ? ` · Stall ${stall.stallNumber}` : ""}
                        {stall.zone ? ` · ${stall.zone}` : ""}
                      </span>
                    </span>
                  </Link>
                ))}
              </div>
            ) : (
              <EmptyState title="No stalls found" description="Try a different search." />
            )}
          </section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
          <section className={`${card} space-y-4 p-5`}>
            <div className="flex items-end justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-foreground-muted">
                  Entry
                </p>
                <p className="text-2xl font-bold text-foreground-heading">{fee}</p>
              </div>
              <span className="text-sm text-foreground-muted">
                {sellerCount} {sellerCount === 1 ? "seller" : "sellers"}
                {event.productCount ? ` · ${event.productCount} products` : ""}
              </span>
            </div>
            <div className="space-y-4 border-t border-border pt-4">
              <h2 className="font-bold text-foreground-heading">Plan your visit</h2>
              {event.days?.map((day) => (
                <div key={day.id} className="space-y-2">
                  <p className="text-sm font-semibold text-foreground-heading">
                    {fmtDay(day.date, { weekday: "short", day: "numeric", month: "short" })}{" "}
                    <span className="font-normal text-foreground-muted">
                      · open {day.opens} – {day.closes}
                    </span>
                  </p>
                  <div
                    className="flex flex-wrap gap-1.5"
                    role="group"
                    aria-label={`Arrival time on ${day.date}`}
                  >
                    {SLOTS.map(([value, label]) => {
                      const on = slots[day.id] === value;
                      return (
                        <button
                          key={value}
                          type="button"
                          aria-pressed={on}
                          onClick={() =>
                            setSlots((c) => ({ ...c, [day.id]: on ? undefined : value }))
                          }
                          className={`h-8 rounded-lg border px-2.5 text-xs font-semibold transition ${on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-surface-muted text-foreground-body hover:border-primary/50"}`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-foreground-heading">
                  How many people?
                </span>
                <span className="flex items-center gap-3">
                  <button
                    type="button"
                    aria-label="One fewer person"
                    disabled={partySize <= 1}
                    onClick={() => setPartySize((n) => Math.max(1, n - 1))}
                    className="grid h-8 w-8 place-items-center rounded-lg border border-border bg-surface-muted text-lg font-semibold disabled:opacity-40"
                  >
                    −
                  </button>
                  <span
                    className="w-6 text-center font-bold text-foreground-heading"
                    aria-live="polite"
                  >
                    {partySize}
                  </span>
                  <button
                    type="button"
                    aria-label="One more person"
                    disabled={partySize >= 20}
                    onClick={() => setPartySize((n) => Math.min(20, n + 1))}
                    className="grid h-8 w-8 place-items-center rounded-lg border border-border bg-surface-muted text-lg font-semibold disabled:opacity-40"
                  >
                    +
                  </button>
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-sm font-semibold text-foreground-heading">
                  <Bell className="h-4 w-4 text-primary" />
                  Remind me
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={remind}
                  aria-label="Remind me"
                  onClick={() => setRemind((v) => !v)}
                  className={`relative h-6 w-11 rounded-full transition ${remind ? "bg-primary" : "bg-border"}`}
                >
                  <span
                    className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${remind ? "left-[22px]" : "left-0.5"}`}
                  />
                </button>
              </div>
              <button
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary text-[15px] font-semibold text-primary-foreground disabled:opacity-60"
                disabled={saving}
                onClick={() => void savePlan()}
              >
                <CalendarDays className="h-[18px] w-[18px]" />
                {saving ? "Saving…" : plan ? "Update visit plan" : "Save visit plan"}
              </button>
              {plan ? (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void removePlan()}
                  className="w-full text-center text-sm font-semibold text-status-danger disabled:opacity-60"
                >
                  Remove my plan
                </button>
              ) : null}
              {planMsg ? (
                <p role="status" className="text-center text-sm text-foreground-muted">
                  {planMsg}
                </p>
              ) : null}
            </div>
            {event.mapUrl ? (
              <a
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-border bg-surface-muted text-sm font-semibold text-foreground-heading"
                href={event.mapUrl}
                target="_blank"
                rel="noreferrer"
              >
                <ExternalLink className="h-4 w-4" />
                Open map
              </a>
            ) : null}
          </section>
          {ads.length ? <AdCard ads={ads} index={adIndex} onPick={setAdIndex} /> : null}
          {event.layoutImageUrl ? (
            <section className={`${card} space-y-3 p-5`}>
              <h2 className="font-bold text-foreground-heading">Event layout</h2>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <a href={event.layoutImageUrl} target="_blank" rel="noreferrer">
                <img
                  src={event.layoutImageUrl}
                  alt="Event layout map"
                  className="w-full rounded-xl border border-border bg-white object-contain"
                />
              </a>
            </section>
          ) : null}
        </aside>
      </div>
    </main>
  );
}

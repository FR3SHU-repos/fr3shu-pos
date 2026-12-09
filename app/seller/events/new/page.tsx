"use client";

import Link from "next/link";
import { ArrowLeft, ImageIcon, Plus, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { eventsApi } from "@/shared/lib/api";
import { identityApi } from "@/shared/lib/api";
import type { PlatformLocation } from "@/shared/lib/api/identity";
import { uploadProductImage } from "@/shared/lib/supabase/product-images";
import { cardCls, ghostBtnCls, inputCls, primaryBtnCls } from "@/shared/components/ui";

type Day = { date: string; opens: string; closes: string };

const CATEGORIES: Array<[string, string]> = [
  ["farmers_market", "Farmers market"],
  ["organic", "Organic"],
  ["food", "Food"],
  ["handloom", "Handloom"],
  ["handicrafts", "Handicrafts"],
  ["other", "Other"],
];

const STEPS = [
  "Save a draft and add the details.",
  "Invite sellers and coordinators.",
  "Submit for review. An admin approves it before buyers see it.",
  "Allocate stall numbers once sellers join.",
];

function Field({
  label,
  help,
  optional,
  children,
}: {
  label: string;
  help?: string;
  optional?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="grid gap-1.5 text-sm font-medium text-foreground-body">
      <span>
        {label}
        {optional ? (
          <span className="ml-1 font-normal text-foreground-muted">(optional)</span>
        ) : null}
      </span>
      {children}
      {help ? <span className="text-xs font-normal text-foreground-muted">{help}</span> : null}
    </label>
  );
}

export default function NewEventPage() {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [venueName, setVenueName] = useState("");
  const [venueAddress, setVenueAddress] = useState("");
  const [locations, setLocations] = useState<PlatformLocation[]>([]);
  const [locationCode, setLocationCode] = useState("");
  const [category, setCategory] = useState("farmers_market");
  const [mapUrl, setMapUrl] = useState("");
  const [entryFee, setEntryFee] = useState("0");
  const [days, setDays] = useState<Day[]>([{ date: "", opens: "10:00", closes: "18:00" }]);
  const [cover, setCover] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    void identityApi.locations().then((result) => {
      const items = result.success ? (result.data?.items ?? []) : [];
      const enabled = items.filter((item) => item.enabled);
      setLocations(enabled.length ? enabled : items);
      const first = (enabled.length ? enabled : items)[0];
      if (first) setLocationCode(first.code);
    });
  }, []);

  useEffect(() => {
    if (!cover) return;
    const url = URL.createObjectURL(cover);
    setCoverPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [cover]);

  function patchDay(index: number, patch: Partial<Day>) {
    setDays((items) => items.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const feeRupees = Number(entryFee);
    const result = await eventsApi.create({
      locationCode,
      name: name.trim(),
      description: description.trim(),
      venueName: venueName.trim(),
      venueAddress: venueAddress.trim(),
      mapUrl: mapUrl.trim() || undefined,
      category,
      entryFeeMinor: Number.isFinite(feeRupees) && feeRupees > 0 ? Math.round(feeRupees * 100) : 0,
      days,
    });
    if (result.success && result.data) {
      if (cover) {
        try {
          const coverImageUrl = await uploadProductImage(cover, "events");
          await eventsApi.update(result.data.id, { coverImageUrl });
        } catch {
          // The draft is saved; the cover can be added again from the event workspace.
        }
      }
      window.location.assign(`/seller/events/${result.data.id}`);
      return;
    }
    setMessage(result.message);
    setBusy(false);
  }

  return (
    <div className="mx-auto max-w-6xl space-y-7">
      <header>
        <Link
          href="/seller/events"
          className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-foreground-muted hover:text-foreground-heading"
        >
          <ArrowLeft className="h-4 w-4" />
          Events
        </Link>
        <h1 className="text-[32px] font-bold leading-10 tracking-[-0.01em] text-foreground-heading">
          Create an event
        </h1>
        <p className="mt-1 text-sm text-foreground-muted">
          Save a draft, invite sellers, then submit it for review.
        </p>
      </header>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <form className={`${cardCls} grid gap-4 p-7`} onSubmit={submit}>
          <h2 className="text-lg font-semibold text-foreground-heading">Event details</h2>
          <Field label="Event name">
            <input
              className={inputCls}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Vizag Organic Mela"
              required
              minLength={3}
            />
          </Field>
          <Field label="Description" help="Shown on the event page">
            <textarea
              className={inputCls}
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Tell visitors what to expect"
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Venue">
              <input
                className={inputCls}
                value={venueName}
                onChange={(e) => setVenueName(e.target.value)}
                placeholder="Venue name"
                required
              />
            </Field>
            <Field label="Address">
              <input
                className={inputCls}
                value={venueAddress}
                onChange={(e) => setVenueAddress(e.target.value)}
                placeholder="Street, area"
              />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="City">
              {locations.length > 0 ? (
                <select
                  className={inputCls}
                  value={locationCode}
                  onChange={(e) => setLocationCode(e.target.value)}
                  required
                >
                  {locations.map((location) => (
                    <option key={location.code} value={location.code}>
                      {location.name}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  className={inputCls}
                  value={locationCode}
                  onChange={(e) => setLocationCode(e.target.value)}
                  placeholder="Your enabled city code"
                  required
                />
              )}
            </Field>
            <Field label="Category">
              <select
                className={inputCls}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {CATEGORIES.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <Field
            label="Google Maps link"
            optional
            help="Visitors can open directions from the event page."
          >
            <input
              className={inputCls}
              type="url"
              value={mapUrl}
              onChange={(e) => setMapUrl(e.target.value)}
              placeholder="https://maps.google.com/…"
            />
          </Field>
          <Field label="Entry fee (₹)" help="Leave 0 for free entry.">
            <input
              className={inputCls}
              type="number"
              min="0"
              step="1"
              inputMode="numeric"
              value={entryFee}
              onChange={(e) => setEntryFee(e.target.value)}
            />
          </Field>
          <div className="space-y-3">
            <div className="mt-1 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-foreground-heading">Days and timings</h2>
              <button
                type="button"
                className={ghostBtnCls}
                onClick={() =>
                  setDays((items) => [...items, { date: "", opens: "10:00", closes: "18:00" }])
                }
              >
                <Plus className="h-4 w-4" />
                Add day
              </button>
            </div>
            {days.map((day, index) => (
              <div key={index} className="grid items-end gap-3 sm:grid-cols-[1.4fr_1fr_1fr_44px]">
                <Field label="Date">
                  <input
                    className={inputCls}
                    type="date"
                    value={day.date}
                    onChange={(e) => patchDay(index, { date: e.target.value })}
                    required
                  />
                </Field>
                <Field label="Opens">
                  <input
                    className={inputCls}
                    type="time"
                    value={day.opens}
                    onChange={(e) => patchDay(index, { opens: e.target.value })}
                    required
                  />
                </Field>
                <Field label="Closes">
                  <input
                    className={inputCls}
                    type="time"
                    value={day.closes}
                    onChange={(e) => patchDay(index, { closes: e.target.value })}
                    required
                  />
                </Field>
                {days.length > 1 ? (
                  <button
                    type="button"
                    className="grid h-12 w-11 place-items-center rounded-xl border border-border bg-surface-muted text-foreground-muted hover:text-foreground-heading"
                    onClick={() => setDays((items) => items.filter((_, i) => i !== index))}
                    aria-label="Remove day"
                  >
                    <X className="h-4 w-4" />
                  </button>
                ) : (
                  <span />
                )}
              </div>
            ))}
          </div>
          {message ? (
            <p
              role="alert"
              className="rounded-xl bg-status-danger-surface p-3 text-sm text-status-danger"
            >
              {message}
            </p>
          ) : null}
          <div className="mt-1 flex gap-3">
            <button className={primaryBtnCls} disabled={busy}>
              {busy ? "Saving…" : "Save draft"}
            </button>
            <Link href="/seller/events" className={ghostBtnCls}>
              Cancel
            </Link>
          </div>
        </form>

        <div className="space-y-4">
          <section className={`${cardCls} space-y-3 p-6`}>
            <div>
              <h2 className="text-lg font-semibold text-foreground-heading">Cover photo</h2>
              <p className="text-xs text-foreground-muted">
                Optional · JPG, PNG or WebP up to 5 MB
              </p>
            </div>
            <div className="grid h-36 place-items-center overflow-hidden rounded-xl border border-dashed border-border bg-surface-muted text-sm text-foreground-muted">
              {coverPreview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={coverPreview} alt="" className="h-full w-full object-cover" />
              ) : (
                <span className="flex items-center gap-2">
                  <ImageIcon className="h-4 w-4" />
                  Choose a cover photo
                </span>
              )}
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => setCover(e.target.files?.[0] ?? null)}
            />
            <button
              type="button"
              className={`${ghostBtnCls} w-full`}
              onClick={() => fileRef.current?.click()}
            >
              <ImageIcon className="h-4 w-4" />
              {cover ? "Change photo" : "Choose photo"}
            </button>
          </section>
          <aside className={`${cardCls} space-y-4 p-6`}>
            <h2 className="text-lg font-semibold text-foreground-heading">How it works</h2>
            {STEPS.map((text, i) => (
              <div key={text} className="flex items-start gap-3 text-sm text-foreground-body">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                  {i + 1}
                </span>
                <span>{text}</span>
              </div>
            ))}
          </aside>
        </div>
      </div>
    </div>
  );
}

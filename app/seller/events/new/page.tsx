"use client";

import Link from "next/link";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { eventsApi } from "@/shared/lib/api";
import { identityApi } from "@/shared/lib/api";
import { cardCls, ghostBtnCls, inputCls, primaryBtnCls } from "@/shared/components/ui";

type Day = { date: string; opens: string; closes: string };
export default function NewEventPage() {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [venueName, setVenueName] = useState("");
  const [venueAddress, setVenueAddress] = useState("");
  const [locationCode, setLocationCode] = useState("");
  const [days, setDays] = useState<Day[]>([{ date: "", opens: "10:00", closes: "18:00" }]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    void identityApi.locations().then((result) => {
      if (result.success && result.data?.items[0]) setLocationCode(result.data.items[0].code);
    });
  }, []);
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const result = await eventsApi.create({
      locationCode,
      name: name.trim(),
      description: description.trim(),
      venueName: venueName.trim(),
      venueAddress: venueAddress.trim(),
      days,
    });
    if (result.success && result.data) window.location.assign(`/events/${result.data.id}`);
    else setMessage(result.message);
    setBusy(false);
  }
  return (
    <main className="mx-auto max-w-3xl space-y-5 p-4 pb-32 sm:p-8">
      <Link href="/seller/events" className={ghostBtnCls}>
        <ArrowLeft className="h-4 w-4" />
        Events
      </Link>
      <header>
        <p className="text-xs font-semibold uppercase tracking-wider text-primary">Organizer</p>
        <h1 className="mt-1 text-3xl font-bold">Create an event</h1>
        <p className="mt-2 text-sm text-foreground-muted">
          Save a draft, invite sellers, then submit it for review.
        </p>
      </header>
      <form className={`${cardCls} grid gap-4`} onSubmit={submit}>
        <label>
          Event name
          <input
            className={inputCls}
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            minLength={3}
          />
        </label>
        <label>
          Description
          <textarea
            className={inputCls}
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label>
            Venue
            <input
              className={inputCls}
              value={venueName}
              onChange={(e) => setVenueName(e.target.value)}
              required
            />
          </label>
          <label>
            Address
            <input
              className={inputCls}
              value={venueAddress}
              onChange={(e) => setVenueAddress(e.target.value)}
            />
          </label>
        </div>
        <label>
          Location code
          <input
            className={inputCls}
            value={locationCode}
            onChange={(e) => setLocationCode(e.target.value)}
            placeholder="Your enabled city code"
            required
          />
        </label>
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Days and timings</h2>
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
            <div
              key={index}
              className="grid gap-2 rounded-2xl bg-surface p-3 sm:grid-cols-[1fr_1fr_1fr_auto]"
            >
              <input
                className={inputCls}
                type="date"
                value={day.date}
                onChange={(e) =>
                  setDays((items) =>
                    items.map((item, i) =>
                      i === index ? { ...item, date: e.target.value } : item,
                    ),
                  )
                }
                required
              />
              <input
                className={inputCls}
                type="time"
                value={day.opens}
                onChange={(e) =>
                  setDays((items) =>
                    items.map((item, i) =>
                      i === index ? { ...item, opens: e.target.value } : item,
                    ),
                  )
                }
                required
              />
              <input
                className={inputCls}
                type="time"
                value={day.closes}
                onChange={(e) =>
                  setDays((items) =>
                    items.map((item, i) =>
                      i === index ? { ...item, closes: e.target.value } : item,
                    ),
                  )
                }
                required
              />
              {days.length > 1 ? (
                <button
                  type="button"
                  className={ghostBtnCls}
                  onClick={() => setDays((items) => items.filter((_, i) => i !== index))}
                  aria-label="Remove day"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              ) : null}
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
        <button className={primaryBtnCls} disabled={busy}>
          {busy ? "Saving…" : "Save draft"}
        </button>
      </form>
    </main>
  );
}

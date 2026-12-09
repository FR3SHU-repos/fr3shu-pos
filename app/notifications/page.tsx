"use client";

import { Bell } from "lucide-react";
import { useEffect, useState } from "react";
import { identityApi } from "@/shared/lib/api";
import type { NotificationPreferences } from "@/shared/lib/api/identity";
import { Skeleton } from "@/shared/components/ui";

const defaults: NotificationPreferences = {
  marketing: true,
  productUpdates: true,
  reminders: true,
};

const rows: Array<{ key: keyof NotificationPreferences; title: string; description: string }> = [
  {
    key: "marketing",
    title: "Offers and updates",
    description: "Occasional KOMOLA offers and useful product news.",
  },
  {
    key: "productUpdates",
    title: "Product updates",
    description: "New tools, improvements, and important changes.",
  },
  {
    key: "reminders",
    title: "Reminders",
    description: "Helpful reminders about rewards, receipts, and actions.",
  },
];

export default function NotificationPreferencesPage() {
  const [value, setValue] = useState<NotificationPreferences>(defaults);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<keyof NotificationPreferences | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    void identityApi.notificationPreferences().then((result) => {
      if (result.success && result.data) setValue(result.data);
      else setMessage(result.message);
      setLoading(false);
    });
  }, []);

  async function toggle(key: keyof NotificationPreferences) {
    const next = { ...value, [key]: !value[key] };
    setValue(next);
    setSaving(key);
    setMessage("");
    const result = await identityApi.updateNotificationPreferences(next);
    if (!result.success) {
      setValue(value);
      setMessage(result.message);
    } else if (result.data) setValue(result.data);
    setSaving(null);
  }

  return (
    <main className="mx-auto max-w-6xl space-y-7 p-4 pb-32 sm:p-8 lg:px-10 lg:py-8 lg:pb-8">
      <header>
        <h1 className="text-[32px] font-bold leading-10 tracking-[-0.01em] text-foreground-heading">
          Notifications
        </h1>
        <p className="mt-1 text-[15px] text-foreground-muted">
          Choose the messages that are useful to you.
        </p>
      </header>
      <section className="max-w-3xl overflow-hidden rounded-2xl border border-border bg-surface-card">
        <p className="px-6 py-[18px] text-xs font-semibold uppercase tracking-[0.08em] text-foreground-muted">
          Account
        </p>
        {loading ? (
          <Skeleton className="m-6 h-36" />
        ) : (
          rows.map((row) => (
            <div
              key={row.key}
              className="flex items-center justify-between gap-4 border-t border-border px-6 py-5"
            >
              <div className="flex min-w-0 items-center gap-4">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary">
                  <Bell className="h-5 w-5" />
                </span>
                <span>
                  <span className="block text-base font-semibold text-foreground-heading">
                    {row.title}
                  </span>
                  <span className="block text-sm text-foreground-muted">{row.description}</span>
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={value[row.key]}
                aria-label={row.title}
                onClick={() => void toggle(row.key)}
                disabled={saving !== null}
                className={`relative h-[30px] w-[52px] shrink-0 rounded-full transition ${value[row.key] ? "bg-primary" : "bg-tertiary"}`}
              >
                <span
                  className={`absolute top-[3px] h-6 w-6 rounded-full bg-white transition-all ${value[row.key] ? "right-[3px]" : "left-[3px]"}`}
                />
              </button>
            </div>
          ))
        )}
        {message ? (
          <p
            role="alert"
            className="m-6 rounded-xl bg-status-danger-surface p-3 text-sm text-status-danger"
          >
            {message}
          </p>
        ) : null}
      </section>
      <p className="max-w-3xl text-[13px] text-foreground-muted">
        You can change these preferences at any time. Essential account and security messages may
        still be sent.
      </p>
    </main>
  );
}

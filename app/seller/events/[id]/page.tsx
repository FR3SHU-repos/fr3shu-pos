"use client";

import Link from "next/link";
import { ArrowLeft, Eye, ImageIcon, Send, Store, Users } from "lucide-react";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { eventsApi } from "@/shared/lib/api";
import { uploadProductImage } from "@/shared/lib/supabase/product-images";
import type { EventAnnouncement, OrgEvent, OrgSeller, TeamMember } from "@/shared/lib/api/events";
import {
  cardCls,
  ghostBtnCls,
  inputCls,
  primaryBtnCls,
  Skeleton,
  StatusBadge,
} from "@/shared/components/ui";

export default function SellerEventWorkspacePage() {
  const { id } = useParams<{ id: string }>();
  const [event, setEvent] = useState<OrgEvent | null>(null);
  const [sellers, setSellers] = useState<OrgSeller[]>([]);
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [announcements, setAnnouncements] = useState<EventAnnouncement[]>([]);
  const [sellerCode, setSellerCode] = useState("");
  const [phone, setPhone] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const photoRef = useRef<HTMLInputElement>(null);
  async function load() {
    const [eventResult, sellerResult, teamResult, announcementResult] = await Promise.all([
      eventsApi.get(id),
      eventsApi.sellers(id),
      eventsApi.team(id),
      eventsApi.announcements(id),
    ]);
    if (eventResult.success) setEvent(eventResult.data);
    if (sellerResult.success) setSellers(sellerResult.data?.items ?? []);
    if (teamResult.success) setTeam(teamResult.data?.items ?? []);
    if (announcementResult.success) setAnnouncements(announcementResult.data?.items ?? []);
    setLoading(false);
  }
  useEffect(() => {
    void load();
  }, [id]);
  async function action(fn: () => Promise<{ success: boolean; message: string }>, success: string) {
    setBusy(true);
    setMessage("");
    const result = await fn();
    setMessage(result.success ? success : result.message);
    if (result.success) await load();
    setBusy(false);
  }
  async function uploadCover(file: File | undefined) {
    if (!file) return;
    await action(async () => {
      try {
        const coverImageUrl = await uploadProductImage(file, "events");
        return await eventsApi.update(id, { coverImageUrl });
      } catch (error) {
        return {
          success: false,
          message: error instanceof Error ? error.message : "Could not upload the photo.",
        };
      }
    }, "Cover photo updated");
  }
  if (loading)
    return (
      <div className="mx-auto max-w-6xl">
        <Skeleton className="h-72 w-full" />
      </div>
    );
  if (!event)
    return (
      <div className="mx-auto max-w-6xl">
        <p role="alert">Event not found.</p>
      </div>
    );
  return (
    <div className="mx-auto max-w-6xl space-y-7">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link
            href="/seller/events"
            className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-foreground-muted hover:text-foreground-heading"
          >
            <ArrowLeft className="h-4 w-4" />
            Events
          </Link>
          <h1 className="text-[32px] font-bold leading-10 tracking-[-0.01em] text-foreground-heading">
            {event.name}
          </h1>
          <p className="mt-1 text-sm text-foreground-muted">
            {[event.locationName, event.venueName].filter(Boolean).join(" · ")}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <StatusBadge status={event.status} />
          <Link href={`/events/${id}`} className={ghostBtnCls}>
            <Eye className="h-4 w-4" />
            View as visitor
          </Link>
          {event.status === "draft" ? (
            <button
              className={primaryBtnCls}
              disabled={busy || event.status !== "draft"}
              onClick={() => void action(() => eventsApi.submit(id), "Event submitted for review")}
            >
              <Send className="h-4 w-4" />
              Submit for review
            </button>
          ) : null}
        </div>
      </header>
      {message ? (
        <p
          role="status"
          className="rounded-xl border border-border bg-surface-muted p-3 text-sm text-foreground-body"
        >
          {message}
        </p>
      ) : null}
      <section className={`${cardCls} flex flex-wrap items-center gap-6`}>
        <div className="grid h-28 w-56 shrink-0 place-items-center overflow-hidden rounded-xl border border-dashed border-border bg-surface-muted text-sm text-foreground-muted">
          {event.coverImageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={event.coverImageUrl} alt="" className="h-full w-full object-cover" />
          ) : (
            "Cover photo"
          )}
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-semibold text-foreground-heading">Event photos</h2>
          <p className="mb-3 mt-0.5 text-sm text-foreground-muted">
            Add a cover and photos so buyers recognise your event.
          </p>
          <input
            ref={photoRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => {
              void uploadCover(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          <button
            type="button"
            className={ghostBtnCls}
            disabled={busy}
            onClick={() => photoRef.current?.click()}
          >
            <ImageIcon className="h-4 w-4" />
            {event.coverImageUrl ? "Change photo" : "Upload photos"}
          </button>
        </div>
      </section>
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <section className={`${cardCls} space-y-4`}>
          <div>
            <h2 className="text-lg font-semibold text-foreground-heading">Seller requests</h2>
            <p className="text-sm text-foreground-muted">Invite sellers with their seller code</p>
          </div>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (sellerCode.trim())
                void action(() => eventsApi.inviteSeller(id, sellerCode.trim()), "Seller invited");
            }}
          >
            <input
              className={inputCls}
              value={sellerCode}
              onChange={(e) => setSellerCode(e.target.value)}
              placeholder="Seller code"
            />
            <button className={`${ghostBtnCls} min-h-12`} disabled={busy}>
              Invite
            </button>
          </form>
          <div className="space-y-2">
            {sellers.length ? (
              sellers.map((seller) => (
                <div
                  key={seller.id}
                  className="flex items-center justify-between gap-3 border-t border-border/70 pt-3 text-sm"
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-surface-muted text-primary">
                    <Store className="h-5 w-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <strong className="block truncate text-foreground-heading">
                      {seller.sellerName}
                    </strong>
                    <span className="text-foreground-muted">
                      {seller.stallName || "Stall pending"}
                    </span>
                  </span>
                  <StatusBadge status={seller.status} />
                  {seller.status === "requested" ? (
                    <button
                      className="text-xs font-semibold text-primary"
                      disabled={busy}
                      onClick={() =>
                        void action(
                          () =>
                            eventsApi.approveSeller(id, seller.id, { stallNumber: "", zone: "" }),
                          "Seller approved",
                        )
                      }
                    >
                      Approve
                    </button>
                  ) : null}
                </div>
              ))
            ) : (
              <p className="text-sm text-foreground-muted">No seller requests yet.</p>
            )}
          </div>
        </section>
        <section className={`${cardCls} space-y-4`}>
          <div>
            <h2 className="text-lg font-semibold text-foreground-heading">Event team</h2>
            <p className="text-sm text-foreground-muted">Coordinators can help run the event</p>
          </div>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (phone.trim())
                void action(
                  () => eventsApi.inviteCoordinator(id, phone.trim()),
                  "Coordinator invited",
                );
            }}
          >
            <input
              className={inputCls}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Coordinator phone"
            />
            <button className={`${ghostBtnCls} min-h-12`} disabled={busy}>
              Invite
            </button>
          </form>
          <div className="space-y-2">
            {team.map((member) => (
              <div
                key={member.id}
                className="flex items-center justify-between gap-3 border-t border-border/70 pt-3 text-sm"
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-surface-muted text-primary">
                  <Users className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <strong className="block truncate text-foreground-heading">
                    {member.name || member.phone}
                  </strong>
                  <span className="capitalize text-foreground-muted">{member.role}</span>
                </span>
                <StatusBadge status={member.status} />
                {!member.isYou ? (
                  <button
                    className="text-xs font-semibold text-status-danger"
                    onClick={() =>
                      void action(
                        () => eventsApi.removeTeamMember(id, member.id),
                        "Team member removed",
                      )
                    }
                  >
                    Remove
                  </button>
                ) : null}
              </div>
            ))}
          </div>
        </section>
      </div>
      <section className={`${cardCls} space-y-4`}>
        <div>
          <h2 className="text-lg font-semibold text-foreground-heading">Announcements</h2>
          <p className="text-sm text-foreground-muted">Visitors who plan a visit are notified</p>
        </div>
        <form
          className="grid gap-2 sm:grid-cols-[1fr_2fr_auto]"
          onSubmit={(e) => {
            e.preventDefault();
            if (title.trim() && body.trim())
              void action(
                () => eventsApi.publishAnnouncement(id, { title: title.trim(), body: body.trim() }),
                "Announcement published",
              );
          }}
        >
          <input
            className={inputCls}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Announcement title"
          />
          <input
            className={inputCls}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="What should visitors know?"
          />
          <button className={primaryBtnCls} disabled={busy}>
            <Send className="h-4 w-4" />
            Publish
          </button>
        </form>
        <div className="grid gap-2 sm:grid-cols-2">
          {announcements.map((item) => (
            <article key={item.id} className="rounded-xl border border-border bg-surface-muted p-4">
              <h3 className="font-semibold text-foreground-heading">{item.title}</h3>
              <p className="mt-1 text-sm text-foreground-muted">{item.body}</p>
              <button
                className="mt-2 text-xs font-semibold text-status-danger"
                onClick={() =>
                  void action(
                    () => eventsApi.deleteAnnouncement(id, item.id),
                    "Announcement removed",
                  )
                }
              >
                Delete
              </button>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

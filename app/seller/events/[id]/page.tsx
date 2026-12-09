"use client";

import Link from "next/link";
import { ArrowLeft, Megaphone, Send, Users } from "lucide-react";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { eventsApi } from "@/shared/lib/api";
import type { EventAnnouncement, OrgEvent, OrgSeller, TeamMember } from "@/shared/lib/api/events";
import { cardCls, ghostBtnCls, inputCls, primaryBtnCls, Skeleton } from "@/shared/components/ui";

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
  if (loading)
    return (
      <main className="mx-auto max-w-5xl p-4 sm:p-8">
        <Skeleton className="h-72 w-full" />
      </main>
    );
  if (!event)
    return (
      <main className="mx-auto max-w-5xl p-4 sm:p-8">
        <p role="alert">Event not found.</p>
      </main>
    );
  return (
    <main className="mx-auto max-w-5xl space-y-5 p-4 pb-32 sm:p-8">
      <Link href="/seller/events" className={ghostBtnCls}>
        <ArrowLeft className="h-4 w-4" />
        Events
      </Link>
      <header className={`${cardCls} flex flex-wrap items-start justify-between gap-4`}>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            Organizer workspace
          </p>
          <h1 className="mt-1 text-3xl font-bold">{event.name}</h1>
          <p className="mt-2 text-sm text-foreground-muted">
            {event.venueName} · {event.status}
          </p>
        </div>
        <button
          className={primaryBtnCls}
          disabled={busy || event.status !== "draft"}
          onClick={() => void action(() => eventsApi.submit(id), "Event submitted for review")}
        >
          {event.status === "draft" ? (
            <>
              <Send className="h-4 w-4" />
              Submit for review
            </>
          ) : (
            event.status
          )}
        </button>
      </header>
      {message ? (
        <p role="status" className="rounded-xl bg-surface-muted p-3 text-sm">
          {message}
        </p>
      ) : null}
      <div className="grid gap-5 lg:grid-cols-2">
        <section className={`${cardCls} space-y-4`}>
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" />
            <h2 className="text-lg font-bold">Seller requests</h2>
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
              className={`${inputCls} min-h-10`}
              value={sellerCode}
              onChange={(e) => setSellerCode(e.target.value)}
              placeholder="Seller code"
            />
            <button className={ghostBtnCls} disabled={busy}>
              Invite
            </button>
          </form>
          <div className="space-y-2">
            {sellers.length ? (
              sellers.map((seller) => (
                <div
                  key={seller.id}
                  className="flex items-center justify-between gap-3 rounded-xl bg-surface p-3 text-sm"
                >
                  <span>
                    <strong className="block">{seller.sellerName}</strong>
                    <span className="text-foreground-muted">
                      {seller.status} · {seller.stallName || "Stall pending"}
                    </span>
                  </span>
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
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" />
            <h2 className="text-lg font-bold">Event team</h2>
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
              className={`${inputCls} min-h-10`}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Coordinator phone"
            />
            <button className={ghostBtnCls} disabled={busy}>
              Invite
            </button>
          </form>
          <div className="space-y-2">
            {team.map((member) => (
              <div
                key={member.id}
                className="flex items-center justify-between rounded-xl bg-surface p-3 text-sm"
              >
                <span>
                  <strong>{member.name || member.phone}</strong>
                  <span className="ml-2 text-foreground-muted">
                    {member.role} · {member.status}
                  </span>
                </span>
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
        <div className="flex items-center gap-2">
          <Megaphone className="h-5 w-5 text-primary" />
          <h2 className="text-lg font-bold">Announcements</h2>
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
            Publish
          </button>
        </form>
        <div className="grid gap-2 sm:grid-cols-2">
          {announcements.map((item) => (
            <article key={item.id} className="rounded-xl bg-surface p-4">
              <h3 className="font-semibold">{item.title}</h3>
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
    </main>
  );
}

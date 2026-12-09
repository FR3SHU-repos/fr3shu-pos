import { request, type ApiResult } from "./client";

export type EventDay = { id: string; date: string; opens: string; closes: string };
export type BuyerEvent = {
  id: string;
  shareCode: string;
  name: string;
  description: string;
  venueName: string;
  venueAddress: string;
  coverImageUrl: string | null;
  phase: string;
  days: EventDay[];
  sellerCount: number;
  hasPlan: boolean;
  locationCode?: string;
  locationName?: string;
  mapUrl?: string;
  category?: string;
  entryFeeMinor?: number;
  layoutImageUrl?: string | null;
  productCount?: number;
};
export type EventStall = {
  id: string;
  stallName: string;
  description: string;
  contact: string;
  instagram?: string;
  contactVisible?: boolean;
  logoUrl: string | null;
  bannerUrl: string | null;
  stallNumber: string | null;
  zone: string | null;
  productCount: number;
};
export type Availability = "expected" | "limited" | "pre_order" | "sold_out" | "unknown";
export type StallProduct = {
  productId: string;
  name: string;
  imageUrl: string | null;
  availability: Availability;
  priceMinor?: number;
  category?: string | null;
};
export type StallDetail = EventStall & { showPrices: boolean; products: StallProduct[] };
export type VisitPlan = {
  eventId: string;
  partySize: number;
  remind: boolean;
  days: Array<{ dayId: string; date: string; slot: string }>;
};
export type OrgEvent = BuyerEvent & {
  status: string;
  showPrices: boolean;
  reviewNote?: string | null;
  isOrganizer?: boolean;
  coordinating?: boolean;
};
export type SellerEvent = {
  id: string;
  eventId: string;
  eventName: string;
  venueName: string;
  phase: string;
  status: string;
  stallName: string;
  description: string;
  contact: string;
  stallNumber: string | null;
  zone: string | null;
  productCount: number;
  days: EventDay[];
};
export type OrgSeller = {
  id: string;
  sellerName: string;
  stallName: string;
  status: string;
  stallNumber: string | null;
  stallAllocation: string;
  zone: string | null;
  productCount: number;
  createdAt: string;
};
export type TeamMember = {
  id: string;
  name: string;
  phone: string;
  role: string;
  status: string;
  isYou: boolean;
};
export type EventAnnouncement = {
  id: string;
  eventId: string;
  title: string;
  body: string;
  authorName: string;
  createdAt: string;
};

export const list = (query?: Record<string, string | number | boolean | undefined>) =>
  request<{ items: BuyerEvent[] }>("events", { query });
export const byCode = (code: string) =>
  request<BuyerEvent>(`event-links/${encodeURIComponent(code)}`);
export const get = (id: string) => request<OrgEvent>(`events/${encodeURIComponent(id)}`);
export const stalls = (id: string, q?: string) =>
  request<{ items: EventStall[] }>(`events/${encodeURIComponent(id)}/stalls`, { query: { q } });
export const stall = (id: string, stallId: string) =>
  request<StallDetail>(`events/${encodeURIComponent(id)}/stalls/${encodeURIComponent(stallId)}`);
export const search = (id: string, q: string) =>
  request<{
    items: Array<{
      stallId: string;
      stallName: string;
      stallNumber: string | null;
      matchedProduct: string | null;
    }>;
    products?: Array<{
      productId: string;
      name: string;
      availability: Availability;
      priceMinor?: number;
      stallId: string;
      stallName: string;
      stallNumber: string | null;
      zone: string | null;
    }>;
  }>(`events/${encodeURIComponent(id)}/search`, { query: { q } });
export const visitPlan = (id: string) =>
  request<VisitPlan>(`events/${encodeURIComponent(id)}/visit-plan`);
export const removeVisitPlan = (id: string) =>
  request<{ deleted: boolean }>(`events/${encodeURIComponent(id)}/visit-plan`, {
    method: "DELETE",
  });
export const saveVisitPlan = (
  id: string,
  body: { partySize: number; remind: boolean; days: Array<{ dayId: string; slot: string }> },
) => request<VisitPlan>(`events/${encodeURIComponent(id)}/visit-plan`, { method: "PUT", body });
export const deleteVisitPlan = (id: string) =>
  request(`events/${encodeURIComponent(id)}/visit-plan`, { method: "DELETE" });
export const eventAds = (id: string) =>
  request<{
    items: Array<{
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
    }>;
  }>(`events/${encodeURIComponent(id)}/ads`);
export const eventAnnouncements = (id: string) =>
  request<{ items: EventAnnouncement[] }>(`events/${encodeURIComponent(id)}/announcements`);

export const mine = () => request<{ items: OrgEvent[] }>("me/events");
export const create = (body: {
  locationCode: string;
  mapUrl?: string;
  name: string;
  description: string;
  venueName: string;
  venueAddress: string;
  category?: string;
  entryFeeMinor?: number;
  days: Array<{ date: string; opens: string; closes: string }>;
}) => request<OrgEvent>("events", { method: "POST", body });
export const update = (id: string, body: Record<string, unknown>) =>
  request<OrgEvent>(`events/${encodeURIComponent(id)}`, { method: "PATCH", body });
export const updateDays = (
  id: string,
  days: Array<{ date: string; opens: string; closes: string }>,
) => request<OrgEvent>(`events/${encodeURIComponent(id)}/days`, { method: "PUT", body: { days } });
export const submit = (id: string) =>
  request<OrgEvent>(`events/${encodeURIComponent(id)}/submit`, { method: "POST" });
export const sellers = (id: string, status?: string) =>
  request<{ items: OrgSeller[] }>(`events/${encodeURIComponent(id)}/sellers`, {
    query: { status },
  });
export const inviteSeller = (id: string, sellerCode: string) =>
  request<OrgSeller>(`events/${encodeURIComponent(id)}/seller-invites`, {
    method: "POST",
    body: { sellerCode },
  });
export const approveSeller = (
  id: string,
  sellerId: string,
  body: { stallNumber: string; zone: string; pair?: boolean },
) =>
  request<OrgSeller>(
    `events/${encodeURIComponent(id)}/sellers/${encodeURIComponent(sellerId)}/approve`,
    { method: "POST", body },
  );
export const decideSeller = (id: string, sellerId: string, action: "reject" | "remove") =>
  request<OrgSeller>(
    `events/${encodeURIComponent(id)}/sellers/${encodeURIComponent(sellerId)}/${action}`,
    { method: "POST" },
  );
export const team = (id: string) =>
  request<{ items: TeamMember[] }>(`events/${encodeURIComponent(id)}/team`);
export const inviteCoordinator = (id: string, phone: string) =>
  request<TeamMember>(`events/${encodeURIComponent(id)}/team-invites`, {
    method: "POST",
    body: { phone },
  });
export const removeTeamMember = (id: string, memberId: string) =>
  request(`events/${encodeURIComponent(id)}/team/${encodeURIComponent(memberId)}`, {
    method: "DELETE",
  });
export const announcements = eventAnnouncements;
export const publishAnnouncement = (id: string, body: { title: string; body: string }) =>
  request<EventAnnouncement>(`events/${encodeURIComponent(id)}/announcements`, {
    method: "POST",
    body,
  });
export const deleteAnnouncement = (id: string, announcementId: string) =>
  request(`events/${encodeURIComponent(id)}/announcements/${encodeURIComponent(announcementId)}`, {
    method: "DELETE",
  });

export const sellerEvents = () => request<{ items: SellerEvent[] }>("seller/events");
export const joinSellerEvent = (body: {
  shareCode: string;
  stallName?: string;
  description?: string;
  contact?: string;
}) => request(`seller/event-requests`, { method: "POST", body });
export const sellerStall = (id: string) =>
  request<{
    stall: EventStall;
    products: Array<{
      productId: string;
      name: string;
      imageUrl: string | null;
      eventPriceMinor: number | null;
      availability: Availability;
    }>;
    accountPhone?: string;
  }>(`seller/events/${encodeURIComponent(id)}/stall`);
export const updateSellerStall = (id: string, body: Record<string, unknown>) =>
  request(`seller/events/${encodeURIComponent(id)}/stall`, { method: "PUT", body });
export const saveSellerProducts = (id: string, items: unknown[]) =>
  request(`seller/events/${encodeURIComponent(id)}/products`, { method: "PUT", body: { items } });
export const sellerVisitors = (id: string) =>
  request(`seller/events/${encodeURIComponent(id)}/visitors`);
export const invitations = () =>
  request<{
    items: Array<{
      id: string;
      eventId: string;
      eventName: string;
      venueName: string;
      organizerName: string;
      days: EventDay[];
      createdAt: string;
    }>;
  }>("me/event-invitations");
export const answerInvitation = (id: string, accept: boolean) =>
  request(`me/event-invitations/${encodeURIComponent(id)}/${accept ? "accept" : "decline"}`, {
    method: "POST",
  });

export type EventApiResult<T> = ApiResult<T>;

import { request, type ApiResult } from "./client";
import type { AvatarItem, BuyerAvatar } from "@/shared/lib/avatar/avatar";

export interface VerifiedContact {
  id: string;
  type: "email" | "phone";
  value: string;
  verified: boolean;
  verifiedAt: string | null;
  primary: boolean;
  source: string;
}

export interface PersonProfile {
  id: string;
  displayName: string;
  status: "active" | "merged" | "suspended";
  buyer: boolean;
  contacts: VerifiedContact[];
  address?: UserAddress;
  locationId?: string;
  locationCode?: string;
  locationName?: string;
  /** The buyer's saved Komo look, or null/absent when never customised. */
  avatar?: BuyerAvatar | null;
}

export interface UserAddress {
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: "India";
}

export interface PlatformLocation {
  id: string;
  code: string;
  name: string;
  timezone: string;
  status: "enabled" | "disabled";
  enabled: boolean;
}

export interface Capabilities {
  personId: string;
  buyer: boolean;
  seller: boolean;
  availableExperiences: Array<"buyer" | "seller">;
}
export interface DiscoveryCode {
  code: string;
  url: string;
}
export interface BuyerReferral {
  id: string;
  sellerName: string;
  status: "pending" | "active" | "blocked";
  awardedCoins: number;
  eligibleSalesMinor: number;
  createdAt: string;
  activatedAt?: string | null;
}
export type PrivacyPurpose = "core_service" | "market_intelligence" | "marketing";
export interface PrivacyConsent {
  purposeCode: PrivacyPurpose;
  granted: boolean;
  noticeVersion: string;
  occurredAt?: string;
}
export type PrivacyRequestType = "access" | "correction" | "erasure" | "nomination" | "grievance";
export type PrivacyRequestStatus = "submitted" | "in_review" | "completed" | "rejected";
export interface PrivacyRequest {
  id: string;
  requestType: PrivacyRequestType;
  details: string;
  status: PrivacyRequestStatus;
  createdAt: string;
  dueAt?: string;
  resolvedAt?: string | null;
  responseNote?: string | null;
}
export interface PrivacyNotification {
  id: string;
  privacyRequestId?: string;
  kind: string;
  title: string;
  message: string;
  createdAt: string;
  readAt?: string | null;
}

export const profile = (): Promise<ApiResult<PersonProfile>> => request("me/profile");
export const capabilities = (accessToken?: string): Promise<ApiResult<Capabilities>> =>
  request("me/capabilities", {
    headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
  });
export const updateProfile = (
  displayName: string,
  buyer: boolean,
  phoneE164: string | undefined,
  locationCode: string | undefined,
  address: UserAddress,
): Promise<ApiResult<PersonProfile>> =>
  request("me/profile", {
    method: "PUT",
    body: { displayName, buyer, phoneE164, locationCode, address },
  });
/** The buyer's Komo look, the items they bought with reward points and their spendable points. */
export interface AvatarState {
  avatar: BuyerAvatar | null;
  owned: AvatarItem[];
  availableCoins: number;
  minPrice: number;
}
export const avatar = (): Promise<ApiResult<AvatarState>> => request("me/avatar");
export const saveAvatar = (next: BuyerAvatar): Promise<ApiResult<AvatarState>> =>
  request("me/avatar", { method: "PUT", body: next });
/** Buys items with reward points and saves the look in one transaction. */
export const unlockAvatar = (
  items: AvatarItem[],
  next: BuyerAvatar,
): Promise<ApiResult<AvatarState>> =>
  request("me/avatar/unlock", { method: "POST", body: { items, avatar: next } });
export const locations = (): Promise<ApiResult<{ items: PlatformLocation[] }>> =>
  request("locations");
export const discoveryCode = (): Promise<ApiResult<DiscoveryCode>> => request("me/discovery-code");
export const rotateDiscoveryCode = (): Promise<ApiResult<DiscoveryCode>> =>
  request("me/discovery-code/rotate", { method: "POST" });
export const referrals = (): Promise<ApiResult<{ items: BuyerReferral[] }>> =>
  request("me/referrals");
export const privacyConsents = (): Promise<ApiResult<{ items: PrivacyConsent[] }>> =>
  request("me/privacy/consents");
export const recordPrivacyConsent = (
  purposeCode: PrivacyPurpose,
  granted: boolean,
  noticeVersion = "1.0.0",
  source = "web",
): Promise<ApiResult<PrivacyConsent>> =>
  request("me/privacy/consents", {
    method: "POST",
    body: { purposeCode, action: granted ? "granted" : "withdrawn", noticeVersion, source },
  });
export const privacyRequests = (): Promise<
  ApiResult<{ items: PrivacyRequest[]; notifications?: PrivacyNotification[] }>
> => request("me/privacy/requests");
export const submitPrivacyRequest = (
  requestType: PrivacyRequestType,
  details: string,
): Promise<ApiResult<PrivacyRequest>> =>
  request("me/privacy/requests", { method: "POST", body: { requestType, details } });
export const privacyExport = (): Promise<ApiResult<Record<string, unknown>>> =>
  request("me/privacy/export");

export interface NotificationPreferences {
  marketing: boolean;
  productUpdates: boolean;
  reminders: boolean;
}

export const notificationPreferences = (): Promise<ApiResult<NotificationPreferences>> =>
  request("me/notification-preferences");

export const updateNotificationPreferences = (
  body: NotificationPreferences,
): Promise<ApiResult<NotificationPreferences>> =>
  request("me/notification-preferences", { method: "PATCH", body });

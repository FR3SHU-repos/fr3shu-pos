"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Lock } from "lucide-react";
import { useRouter } from "next/navigation";
import { identityApi, receiptsApi } from "@/shared/lib/api";
import type { ReceiptMatches } from "@/shared/lib/api/receipts";
import { normalizeIndianMobile } from "@/shared/lib/auth/phone";
import { LOCALITIES } from "@/shared/lib/localities";
import { cardCls, inputCls, primaryBtnCls } from "@/shared/components/ui";
import { createAuthBrowserClient } from "@/shared/lib/supabase/auth-client";

export default function BuyerDetailsForm({ edit = false }: { edit?: boolean }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [line1, setLine1] = useState("");
  const [line2, setLine2] = useState("");
  const [city, setCity] = useState("Visakhapatnam");
  const [state, setState] = useState("Andhra Pradesh");
  const [postalCode, setPostalCode] = useState("");
  const [locationCode, setLocationCode] = useState(LOCALITIES[0]?.code ?? "");
  const [coreServiceConsent, setCoreServiceConsent] = useState(false);
  const [marketIntelligenceConsent, setMarketIntelligenceConsent] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [matches, setMatches] = useState<ReceiptMatches | null>(null);
  const [canEdit, setCanEdit] = useState(!edit);

  useEffect(() => {
    if (edit) {
      void identityApi.privacyConsents().then((result) => {
        if (!result.success) {
          setError("Could not load your privacy settings. Reload to try again.");
        } else if (
          result.data?.items.some(
            (consent) => consent.purposeCode === "core_service" && consent.granted,
          )
        ) {
          setCanEdit(true);
        } else router.replace("/buyer/setup");
      });
    } else {
      void receiptsApi.matches().then((result) => {
        if (result.success) setMatches(result.data);
      });
    }
    void createAuthBrowserClient()
      .auth.getUser()
      .then(({ data }) => {
        const metadata = data.user?.user_metadata as Record<string, unknown> | undefined;
        const metadataName =
          typeof metadata?.display_name === "string"
            ? metadata.display_name
            : typeof metadata?.full_name === "string"
              ? metadata.full_name
              : typeof metadata?.name === "string"
                ? metadata.name
                : "";
        const metadataPhone =
          typeof data.user?.phone === "string" && data.user.phone
            ? data.user.phone
            : typeof metadata?.phone_e164 === "string"
              ? metadata.phone_e164
              : "";
        if (metadataName.trim()) setName((current) => current || metadataName.trim());
        if (metadataPhone.trim())
          setPhone(
            (current) =>
              current || metadataPhone.replace(/^\+91/, "").replace(/\D/g, "").slice(0, 10),
          );
      });
    void identityApi.profile().then((result) => {
      const profile = result.data;
      if (!result.success || !profile) return;
      if (profile.displayName.trim()) setName(profile.displayName);
      const existingPhone =
        profile.contacts.find((contact) => contact.type === "phone" && contact.primary) ??
        profile.contacts.find((contact) => contact.type === "phone");
      if (existingPhone)
        setPhone(existingPhone.value.replace(/^\+91/, "").replace(/\D/g, "").slice(0, 10));
      if (
        profile.locationCode &&
        LOCALITIES.some((location) => location.code === profile.locationCode)
      ) {
        setLocationCode(profile.locationCode);
      }
      if (profile.address) {
        setLine1(profile.address.line1 ?? "");
        setLine2(profile.address.line2 ?? "");
        setCity(profile.address.city ?? "Visakhapatnam");
        setState(profile.address.state ?? "Andhra Pradesh");
        setPostalCode(profile.address.postalCode ?? "");
      }
    });
  }, [edit, router]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!canEdit || busy) return;
    setError("");
    const phoneE164 = normalizeIndianMobile(phone);
    if (!phoneE164) {
      setError("Enter a valid 10-digit Indian mobile number.");
      return;
    }
    if (!line1.trim() || !city.trim() || !state.trim() || !/^\d{6}$/.test(postalCode.trim())) {
      setError("Enter your complete Indian address and 6-digit PIN code.");
      return;
    }
    if (!edit && !coreServiceConsent) {
      setError(
        "Please review the privacy notice and agree to the processing needed for your buyer account.",
      );
      return;
    }
    setBusy(true);
    const result = await identityApi.updateProfile(name.trim(), true, phoneE164, locationCode, {
      line1: line1.trim(),
      line2: line2.trim(),
      city: city.trim(),
      state: state.trim(),
      postalCode: postalCode.trim(),
      country: "India",
    });
    if (!result.success) {
      setBusy(false);
      setError(
        result.status === 409
          ? "This mobile number is already linked to another KOMOLA account."
          : result.message,
      );
      return;
    }
    if (edit) {
      router.replace("/buyer/profile");
      return;
    }
    const coreConsent = await identityApi.recordPrivacyConsent("core_service", true);
    const intelligenceConsent = await identityApi.recordPrivacyConsent(
      "market_intelligence",
      marketIntelligenceConsent,
    );
    setBusy(false);
    if (!coreConsent.success || !intelligenceConsent.success) {
      setError(
        "Your profile was saved, but we could not record your privacy choices. Please try again.",
      );
      return;
    }
    router.replace("/buyer");
  }

  const intro = (
    <>
      <p className="mt-1 text-[15px] text-foreground-muted">
        Sellers use these details to attach receipts and rewards to your account.
      </p>
      {matches?.verifiedPhone && matches.linkedCount + matches.pendingCount > 0 ? (
        <p className="mt-3 rounded-xl bg-surface-muted p-3 text-sm">
          We found {matches.linkedCount + matches.pendingCount} receipts for your verified mobile
          number.
          {matches.pendingCount > 0 ? ` ${matches.pendingCount} need your review.` : ""}
        </p>
      ) : null}
    </>
  );

  return (
    <main
      className={
        edit
          ? "mx-auto min-h-screen max-w-6xl space-y-7 bg-background p-4 pb-32 sm:p-8 lg:px-10 lg:py-8 lg:pb-8"
          : "flex min-h-screen items-center justify-center bg-background p-4 pb-32 xl:pb-4"
      }
    >
      {edit ? (
        <header>
          <Link
            href="/buyer/profile"
            className="mb-1.5 inline-flex items-center gap-1.5 text-sm font-medium text-foreground-muted hover:text-foreground-heading"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            My profile
          </Link>
          <h1 className="text-[32px] font-bold leading-10 tracking-[-0.01em] text-foreground-heading">
            Edit your details
          </h1>
          {intro}
        </header>
      ) : null}
      <div
        className={
          edit ? "grid gap-4 lg:grid-cols-[minmax(0,1fr)_296px] lg:items-start" : "w-full max-w-md"
        }
      >
        <form
          onSubmit={submit}
          className={`${cardCls} ${edit ? "space-y-7 !rounded-2xl border border-border p-8" : "w-full space-y-5"}`}
        >
          {!edit ? (
            <div>
              <p className="font-semibold text-primary">Buyer profile</p>
              <h1 className="mt-1 text-2xl font-semibold">Your details</h1>
              <p className="mt-2 text-sm text-foreground-muted">
                Sellers use these details to attach receipts and rewards to your account. Guest
                purchases recorded with this mobile number become available after you verify the
                number through KOMOLA sign-in.
              </p>
              {matches?.verifiedPhone && matches.linkedCount + matches.pendingCount > 0 ? (
                <p className="mt-3 rounded-xl bg-surface-muted p-3 text-sm">
                  We found {matches.linkedCount + matches.pendingCount} receipts for your verified
                  mobile number.
                  {matches.pendingCount > 0 ? ` ${matches.pendingCount} need your review.` : ""}
                </p>
              ) : null}
            </div>
          ) : null}
          <div>
            <label className="block text-sm font-semibold" htmlFor="buyer-name">
              Full name <span className="text-primary">*</span>
            </label>
            <input
              id="buyer-name"
              className={inputCls}
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
              minLength={2}
              autoComplete="name"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold" htmlFor="buyer-phone">
              Mobile number <span className="text-primary">*</span>
            </label>
            <input
              id="buyer-phone"
              className={inputCls}
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              placeholder="98765 43210"
              maxLength={10}
              pattern="[6-9][0-9]{9}"
              value={phone}
              onChange={(event) => setPhone(event.target.value.replace(/\D/g, "").slice(0, 10))}
              required
            />
            <p className="mt-1.5 text-xs text-foreground-muted">
              Enter 10 digits. This number is used for seller contact, sign-in, and rewards.
            </p>
          </div>
          <div>
            <label className="block text-sm font-semibold" htmlFor="buyer-location">
              Location <span className="text-primary">*</span>
            </label>
            <select
              id="buyer-location"
              className={inputCls}
              value={locationCode}
              onChange={(event) => {
                setLocationCode(event.target.value);
                const selected = LOCALITIES.find(
                  (location) => location.code === event.target.value,
                );
                if (selected) setCity(selected.name);
              }}
              required
            >
              {LOCALITIES.map((location) => (
                <option key={location.code} value={location.code}>
                  {location.name}
                </option>
              ))}
            </select>
            <p className="mt-1.5 text-xs text-foreground-muted">
              You will see rewards and offers enabled for this location.
            </p>
          </div>
          <fieldset className="space-y-4 rounded-2xl bg-surface-muted p-4">
            <legend className="px-1 text-sm font-semibold">
              Address <span className="text-primary">*</span>
            </legend>
            <div>
              <label className="block text-sm font-semibold" htmlFor="buyer-line1">
                Address line 1 <span className="text-primary">*</span>
              </label>
              <input
                id="buyer-line1"
                className={inputCls}
                value={line1}
                onChange={(event) => setLine1(event.target.value)}
                autoComplete="address-line1"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-semibold" htmlFor="buyer-line2">
                Address line 2{" "}
                <span className="text-xs font-normal text-foreground-muted">(optional)</span>
              </label>
              <input
                id="buyer-line2"
                className={inputCls}
                value={line2}
                onChange={(event) => setLine2(event.target.value)}
                autoComplete="address-line2"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-semibold" htmlFor="buyer-city">
                  City <span className="text-primary">*</span>
                </label>
                <input
                  id="buyer-city"
                  className={inputCls}
                  value={city}
                  onChange={(event) => setCity(event.target.value)}
                  autoComplete="address-level2"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-semibold" htmlFor="buyer-state">
                  State <span className="text-primary">*</span>
                </label>
                <input
                  id="buyer-state"
                  className={inputCls}
                  value={state}
                  onChange={(event) => setState(event.target.value)}
                  autoComplete="address-level1"
                  required
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-semibold" htmlFor="buyer-postal-code">
                PIN code <span className="text-primary">*</span>
              </label>
              <input
                id="buyer-postal-code"
                className={inputCls}
                value={postalCode}
                onChange={(event) =>
                  setPostalCode(event.target.value.replace(/\D/g, "").slice(0, 6))
                }
                inputMode="numeric"
                autoComplete="postal-code"
                maxLength={6}
                required
              />
            </div>
          </fieldset>
          {!edit ? (
            <fieldset className="space-y-3 rounded-2xl bg-surface-muted bg-surface p-4">
              <legend className="px-1 text-sm font-semibold">Privacy choices</legend>
              <label className="flex items-start gap-3 text-sm text-foreground-muted">
                <input
                  type="checkbox"
                  className="mt-1 h-4 w-4 accent-primary"
                  checked={coreServiceConsent}
                  onChange={(event) => setCoreServiceConsent(event.target.checked)}
                  required
                />
                <span>
                  I agree that KOMOLA may use my name, mobile number, location, and address to
                  create my buyer account, connect purchases, issue receipts and rewards, show
                  location-based offers, and fulfill reward claims.{" "}
                  <a
                    href="/privacy"
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold text-primary underline"
                  >
                    Read the privacy notice
                  </a>
                  . <span className="text-primary">*</span>
                </span>
              </label>
              <label className="flex items-start gap-3 text-sm text-foreground-muted">
                <input
                  type="checkbox"
                  className="mt-1 h-4 w-4 accent-primary"
                  checked={marketIntelligenceConsent}
                  onChange={(event) => setMarketIntelligenceConsent(event.target.checked)}
                />
                <span>
                  I allow KOMOLA to use pseudonymised purchase and location patterns to build
                  aggregated agricultural market insights and improve the service. This is optional
                  and can be withdrawn later.
                </span>
              </label>
            </fieldset>
          ) : null}
          {error && (
            <p
              role="alert"
              className="rounded-lg bg-status-danger-surface p-3 text-sm text-status-danger"
            >
              {error}
            </p>
          )}
          <button
            className={`${primaryBtnCls} min-h-12 ${edit ? "w-full sm:w-auto sm:min-w-[180px]" : "w-full"}`}
            disabled={busy || !canEdit}
          >
            {busy ? "Saving…" : edit ? "Save changes" : "Save and continue"}
          </button>
        </form>
        {edit ? (
          <aside className="space-y-3 rounded-2xl border border-border bg-surface-card p-6">
            <Lock className="h-[22px] w-[22px] text-primary" aria-hidden="true" />
            <h2 className="text-[17px] font-semibold text-foreground-heading">Why we ask</h2>
            <p className="text-sm text-foreground-muted">
              Sellers match purchases to your account using your mobile number. Guest purchases
              recorded with this number become available after you verify it through KOMOLA sign-in.
            </p>
          </aside>
        ) : null}
      </div>
    </main>
  );
}

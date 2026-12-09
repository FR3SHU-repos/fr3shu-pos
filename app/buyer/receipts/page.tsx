"use client";

import Link from "next/link";
import { ChevronRight, Eye } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { receiptsApi } from "@/shared/lib/api";
import type { BuyerReceiptSummary, ReceiptClaimCandidate } from "@/shared/lib/api/receipts";
import { ghostBtnCls, primaryBtnCls } from "@/shared/components/ui";
import { formatPaise } from "@/shared/lib/money";
import { BuyerQrScanner, extractReceiptCode } from "@/shared/components/pos/BuyerQrScanner";

export default function BuyerReceiptsPage() {
  const [receipts, setReceipts] = useState<BuyerReceiptSummary[]>([]);
  const [claims, setClaims] = useState<ReceiptClaimCandidate[]>([]);
  const [review, setReview] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [weekAgo, setWeekAgo] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [claimError, setClaimError] = useState("");
  const [scanCode, setScanCode] = useState("");
  const [scanning, setScanning] = useState(false);

  const loadReceipts = useCallback(async (next: number) => {
    setLoading(true);
    setError("");
    const result = await receiptsApi.list(25, next);
    if (result.success && result.data) {
      const data = result.data;
      setReceipts((previous) =>
        next === 1
          ? data.items
          : [
              ...previous,
              ...data.items.filter((item) => !previous.some((receipt) => receipt.id === item.id)),
            ],
      );
      setPage(next);
      setTotalPages(data.meta.totalPages);
    } else setError(result.message);
    setLoading(false);
  }, []);

  const loadClaims = useCallback(async () => {
    const result = await receiptsApi.claimable();
    if (result.success && result.data) {
      setClaims(result.data.items);
      setClaimError("");
    } else setClaimError(result.message);
  }, []);

  useEffect(() => {
    void loadReceipts(1);
    void loadClaims();
  }, [loadReceipts, loadClaims]);

  async function resolve(id: string, accept: boolean) {
    if (busy) return;
    setBusy(true);
    setClaimError("");
    const result = await (accept ? receiptsApi.claim(id) : receiptsApi.decline(id));
    if (result.success) {
      setClaims((previous) => previous.filter((item) => item.id !== id));
      setReview(null);
      if (accept) await loadReceipts(1);
    } else setClaimError(result.message);
    setBusy(false);
  }

  async function claimScanned(code: string) {
    if (scanning) return;
    setScanning(true);
    setClaimError("");
    const result = await receiptsApi.claimByScan(code);
    if (result.success) {
      setScanCode("");
      await loadReceipts(1);
      await loadClaims();
    } else setClaimError(result.message);
    setScanning(false);
  }

  const needle = query.trim().toLowerCase();
  const visible = receipts.filter(
    (receipt) =>
      (!needle ||
        [receipt.receiptNo, receipt.storeName, receipt.locationName].some((value) =>
          value?.toLowerCase().includes(needle),
        )) &&
      (filter !== "coins" || receipt.coinsEarned > 0) &&
      (filter !== "week" || new Date(receipt.purchasedAt).getTime() >= weekAgo),
  );

  const card = "rounded-2xl border border-border bg-surface-card";
  const field =
    "h-11 w-full rounded-xl border border-border bg-surface-muted px-3.5 text-[15px] text-foreground-heading outline-none placeholder:text-foreground-muted focus:border-primary focus:ring-4 focus:ring-primary/20";

  return (
    <main className="mx-auto max-w-6xl space-y-7 p-4 pb-32 sm:p-8 lg:px-10 lg:py-8 lg:pb-8">
      <header>
        <h1 className="text-[32px] font-bold leading-10 tracking-[-0.01em] text-foreground-heading">
          My receipts
        </h1>
        <p className="mt-1 text-[15px] text-foreground-muted">
          Every purchase recorded by a KOMOLA seller.
        </p>
      </header>
      <section
        className={`${card} flex flex-col gap-4 p-6 lg:flex-row lg:items-center lg:justify-between lg:gap-8`}
      >
        <div className="max-w-sm">
          <h2 className="text-lg font-semibold text-foreground-heading">Claim a receipt</h2>
          <p className="mt-1 text-sm text-foreground-muted">
            Scan the receipt QR from a seller to link the purchase and earn your coins.
          </p>
        </div>
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center lg:justify-end">
          <input
            className={`${field} sm:max-w-[300px]`}
            value={scanCode}
            onChange={(event) => setScanCode(event.target.value)}
            placeholder="Or paste a KOMOLA-RC1 code"
            aria-label="Receipt claim code"
          />
          <button
            className="inline-flex h-11 shrink-0 items-center justify-center whitespace-nowrap rounded-xl bg-primary px-[18px] text-[15px] font-semibold text-primary-foreground disabled:opacity-50"
            disabled={scanning || !extractReceiptCode(scanCode)}
            onClick={() => {
              const code = extractReceiptCode(scanCode);
              if (code) void claimScanned(code);
            }}
          >
            {scanning ? "Claiming…" : "Claim receipt"}
          </button>
          <BuyerQrScanner
            label="receipt"
            parseCode={extractReceiptCode}
            disabled={scanning}
            onScan={(code) => void claimScanned(code)}
          />
        </div>
      </section>
      {claims.length || claimError ? (
        <section className={`${card} space-y-3 p-6`}>
          <h2 className="text-lg font-semibold text-foreground-heading">Ready for review</h2>
          {claimError ? (
            <p role="alert" className="text-status-danger">
              {claimError}{" "}
              <button className={ghostBtnCls} onClick={() => void loadClaims()}>
                Retry
              </button>
            </p>
          ) : null}
          {claims.map((claim) => (
            <article key={claim.id} className="space-y-2 border-t border-border pt-3">
              <p className="font-semibold text-foreground-heading">
                {claim.storeName} · {formatPaise(claim.totalMinor)}
              </p>
              <p className="text-sm text-foreground-muted">
                {claim.receiptNo} · {new Date(claim.purchasedAt).toLocaleDateString("en-IN")}
              </p>
              {review === claim.id ? (
                <>
                  <p>Does this purchase belong to you?</p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      className={primaryBtnCls}
                      disabled={busy}
                      onClick={() => void resolve(claim.id, true)}
                    >
                      Confirm receipt
                    </button>
                    <button
                      className={ghostBtnCls}
                      disabled={busy}
                      onClick={() => void resolve(claim.id, false)}
                    >
                      This isn’t mine
                    </button>
                    <button className={ghostBtnCls} disabled={busy} onClick={() => setReview(null)}>
                      Cancel
                    </button>
                  </div>
                </>
              ) : (
                <button className={ghostBtnCls} disabled={busy} onClick={() => setReview(claim.id)}>
                  Review receipt
                </button>
              )}
            </article>
          ))}
        </section>
      ) : null}
      <section className={`${card} overflow-hidden`}>
        <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center">
          <input
            className={`${field} sm:max-w-[360px]`}
            placeholder="Search by store or receipt number"
            aria-label="Search receipts"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <select
            className={`${field} sm:max-w-[180px]`}
            aria-label="Filter receipts"
            value={filter}
            onChange={(event) => {
              setWeekAgo(Date.now() - 7 * 24 * 60 * 60 * 1000);
              setFilter(event.target.value);
            }}
          >
            <option value="all">All receipts</option>
            <option value="week">Last 7 days</option>
            <option value="coins">Earned coins</option>
          </select>
        </div>
        {error ? (
          <p role="alert" className="px-6 pb-4 text-status-danger">
            {error}{" "}
            <button className={ghostBtnCls} onClick={() => void loadReceipts(page + 1)}>
              Retry
            </button>
          </p>
        ) : null}
        <div className="hidden h-10 grid-cols-[1.2fr_2fr_1fr_1fr_.8fr_1.7fr] items-center gap-3 border-t border-border bg-background/60 px-6 text-xs font-semibold uppercase tracking-[0.06em] text-foreground-muted md:grid">
          <span>Store</span>
          <span>Receipt no.</span>
          <span>Date</span>
          <span>Amount</span>
          <span>Coins</span>
          <span />
        </div>
        {visible.length ? (
          <ul>
            {visible.map((receipt) => (
              <li
                key={receipt.id}
                className="grid grid-cols-2 items-center gap-x-3 gap-y-1 border-t border-border px-6 py-3 md:min-h-16 md:grid-cols-[1.2fr_2fr_1fr_1fr_.8fr_1.7fr] md:py-0"
              >
                <span className="text-[15px] font-semibold text-foreground-heading">
                  {receipt.storeName}
                </span>
                <span className="truncate font-mono text-[13px] text-foreground-body">
                  {receipt.receiptNo}
                </span>
                <span className="text-sm text-foreground-body">
                  {new Date(receipt.purchasedAt).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </span>
                <span className="text-[15px] font-semibold text-foreground-heading">
                  {formatPaise(receipt.totalMinor)}
                </span>
                <span
                  className={`text-sm font-medium ${receipt.coinsEarned > 0 ? "text-status-success" : "text-foreground-muted"}`}
                >
                  {receipt.coinsEarned} coin{receipt.coinsEarned === 1 ? "" : "s"}
                </span>
                <span className="col-span-2 md:col-span-1 md:justify-self-end">
                  <Link
                    href={`/buyer/receipts/${receipt.id}`}
                    className="inline-flex h-9 items-center gap-2 whitespace-nowrap rounded-xl border border-border bg-surface-muted px-3.5 text-sm font-semibold text-foreground-heading"
                  >
                    <Eye className="h-[18px] w-[18px]" />
                    View &amp; download
                  </Link>
                </span>
              </li>
            ))}
          </ul>
        ) : !loading && !error ? (
          <p className="border-t border-border px-6 py-5 text-foreground-muted">
            No matching receipts in the loaded results.
          </p>
        ) : null}
        {loading ? (
          <p role="status" className="border-t border-border px-6 py-5 text-foreground-muted">
            Loading receipts…
          </p>
        ) : null}
        {page > 0 && page < totalPages ? (
          <div className="flex items-center justify-between gap-3 border-t border-border px-6 py-4">
            <p className="text-sm text-foreground-muted">
              Search and filters apply to receipts loaded so far.
            </p>
            <button
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-surface-muted px-3.5 text-sm font-semibold text-foreground-heading disabled:opacity-50"
              disabled={loading}
              onClick={() => void loadReceipts(page + 1)}
            >
              Load more receipts
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        ) : null}
      </section>
    </main>
  );
}

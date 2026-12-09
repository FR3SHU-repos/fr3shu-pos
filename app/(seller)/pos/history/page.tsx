"use client";

import { Pagination } from "@/shared/components/Pagination";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { salesApi } from "@/shared/lib/api";
import { usePosUser } from "@/shared/context/PosUserContext";
import type { SaleDTO } from "@/shared/lib/api/sales";
import {
  combineSummary,
  inBounds,
  normalizePhoneSearch,
  periodBounds,
  PERIODS,
  type Period,
} from "@/shared/lib/pos/sales-period";
import { useApi } from "@/shared/hooks/useApi";
import {
  EmptyState,
  ErrorState,
  inputCls,
  SkeletonRows,
  StatusBadge,
} from "@/shared/components/ui";
import { formatPaise } from "@/shared/lib/money";
import {
  listOfflineSales,
  type OfflineSaleRecord,
  type OfflineScope,
} from "@/shared/lib/offline/sales";
import {
  activeOfflineCashSales,
  mergeSalesWithOffline,
} from "@/shared/lib/offline/session-summary";

export default function SalesHistoryPage() {
  const PAGE_SIZE = 10;
  const { user } = usePosUser();
  const [offlineSales, setOfflineSales] = useState<OfflineSaleRecord[]>([]);
  const [receiptNo, setReceiptNo] = useState("");
  const [phone, setPhone] = useState("");
  const [page, setPage] = useState(1);
  const [period, setPeriod] = useState<Period>("today");

  // Server page for the current filters. Debounced for the search boxes; a late
  // response for an older filter is discarded by useApi.
  const {
    data: list,
    error: listError,
    loading,
    refetch,
  } = useApi(
    () =>
      salesApi.list({
        page,
        limit: PAGE_SIZE,
        receiptNo: receiptNo.trim() || undefined,
        phone: normalizePhoneSearch(phone) || undefined,
        ...periodBounds(period),
      }),
    [page, receiptNo, phone, period],
    { debounceMs: 250 },
  );
  const items = useMemo<SaleDTO[]>(() => list?.items ?? [], [list]);
  const totalPages = Math.max(1, list?.meta.totalPages ?? 1);
  const summary = list?.summary ?? null;

  // Unsynced sales stored on this device; refreshed when the sync worker reports a change.
  useEffect(() => {
    let alive = true;
    const scope: OfflineScope | null = user
      ? { userId: user.id, orgId: user.orgId, locationId: user.locationId }
      : null;
    const loadLocal = async () => {
      const local = scope ? await listOfflineSales(scope) : [];
      if (alive) setOfflineSales(local);
    };
    void loadLocal();
    const onOfflineSalesChanged = () => {
      void loadLocal();
      void refetch();
    };
    window.addEventListener("komola:offline-sales-changed", onOfflineSalesChanged);
    return () => {
      alive = false;
      window.removeEventListener("komola:offline-sales-changed", onOfflineSalesChanged);
    };
  }, [user, refetch]);

  useEffect(() => {
    setPage(1);
  }, [receiptNo, phone, period]);

  const visibleItems = useMemo(() => {
    const receiptQuery = receiptNo.trim().toLowerCase();
    const phoneQuery = normalizePhoneSearch(phone);
    const filteredOffline = offlineSales
      .filter(
        (sale) =>
          !receiptQuery ||
          sale.receiptNo.toLowerCase().includes(receiptQuery) ||
          sale.serverReceiptNo?.toLowerCase().includes(receiptQuery),
      )
      .filter(
        (sale) => !phoneQuery || normalizePhoneSearch(sale.customerPhone ?? "") === phoneQuery,
      )
      .filter((sale) => inBounds(sale.soldAt ?? sale.createdAt ?? 0, periodBounds(period)));
    return mergeSalesWithOffline(
      items,
      filteredOffline,
      new Date().toISOString().slice(0, 10),
    ).slice(0, PAGE_SIZE);
  }, [items, offlineSales, phone, receiptNo, period]);

  // Unsynced offline sales in the selected period. They are not in the server
  // total yet, so they are shown as a separate, clearly labelled addition.
  const pendingOffline = useMemo(() => {
    const bounds = periodBounds(period);
    const inPeriod = activeOfflineCashSales(offlineSales).filter((sale) =>
      inBounds(sale.soldAt ?? sale.createdAt ?? 0, bounds),
    );
    return {
      count: inPeriod.length,
      totalPaise: inPeriod.reduce((sum, sale) => sum + sale.totalPaise, 0),
    };
  }, [offlineSales, period]);

  const combined = combineSummary(summary, pendingOffline);

  const groups = useMemo(() => {
    const labelFor = (iso: string) => {
      const d = new Date(iso);
      const startOf = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
      const diff = Math.round((startOf(new Date()) - startOf(d)) / 86400000);
      if (diff === 0) return "Today";
      if (diff === 1) return "Yesterday";
      return d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
    };
    const out: { label: string; rows: typeof visibleItems }[] = [];
    for (const row of visibleItems) {
      const label = labelFor(row.sale.soldAt);
      const last = out[out.length - 1];
      if (last && last.label === label) last.rows.push(row);
      else out.push({ label, rows: [row] });
    }
    return out;
  }, [visibleItems]);

  const periodLabel = PERIODS.find((p) => p.key === period)?.label ?? "";
  const averagePaise =
    combined.completedCount > 0 ? Math.round(combined.totalPaise / combined.completedCount) : 0;

  return (
    <div className="mx-auto max-w-6xl space-y-7">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[32px] font-bold leading-10 tracking-[-0.01em] text-foreground-heading">
            Sales
          </h1>
          <p className="mt-1 text-sm text-foreground-muted">
            Every receipt, including offline sales saved on this device.
          </p>
        </div>
        <div
          role="tablist"
          aria-label="Period"
          className="inline-flex rounded-xl border border-border bg-surface-card p-1"
        >
          {PERIODS.map((p) => (
            <button
              key={p.key}
              type="button"
              role="tab"
              aria-selected={period === p.key}
              onClick={() => setPeriod(p.key)}
              className={`min-h-9 rounded-lg px-4 text-sm font-semibold transition ${
                period === p.key
                  ? "bg-surface-muted text-foreground-heading"
                  : "text-foreground-muted hover:text-foreground-heading"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </header>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-border bg-surface-card p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-foreground-muted">
            {periodLabel} · completed sales
          </p>
          <p className="mt-3 text-3xl font-bold text-foreground-heading">
            {formatPaise(combined.totalPaise)}
          </p>
          {pendingOffline.count > 0 ? (
            <p className="mt-2 text-xs font-semibold text-status-warning">
              Includes {formatPaise(pendingOffline.totalPaise)} from {pendingOffline.count} offline
              sale{pendingOffline.count === 1 ? "" : "s"} waiting to sync
            </p>
          ) : (
            <p className="mt-2 text-xs text-foreground-muted">Cash, UPI and card</p>
          )}
        </div>
        <div className="rounded-2xl border border-border bg-surface-card p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-foreground-muted">
            Number of sales
          </p>
          <p className="mt-3 text-3xl font-bold text-foreground-heading">
            {combined.completedCount}
          </p>
          <p className="mt-2 text-xs text-foreground-muted">Completed in this period</p>
        </div>
        <div className="rounded-2xl border border-border bg-surface-card p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-foreground-muted">
            Average sale
          </p>
          <p className="mt-3 text-3xl font-bold text-foreground-heading">
            {formatPaise(averagePaise)}
          </p>
          <p className="mt-2 text-xs text-foreground-muted">Total divided by sales</p>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground-muted" />
          <input
            value={receiptNo}
            onChange={(e) => setReceiptNo(e.target.value)}
            placeholder="Search receipt number"
            className={`${inputCls} pl-10`}
          />
        </div>
        <input
          value={phone}
          onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
          placeholder="Customer phone (10 digits)"
          inputMode="numeric"
          maxLength={10}
          className={inputCls}
        />
      </div>

      {loading ? (
        <SkeletonRows rows={6} />
      ) : listError && visibleItems.length === 0 ? (
        <ErrorState
          title="Could not load sales"
          message={listError}
          onRetry={() => void refetch()}
        />
      ) : visibleItems.length === 0 ? (
        <EmptyState
          title="No sales found"
          description="Completed and locally saved offline sales will appear here."
        />
      ) : (
        <div className="space-y-4">
          <div className="overflow-hidden rounded-2xl border border-border bg-surface-card">
            <div className="hidden grid-cols-[minmax(0,1fr)_9rem_8rem] gap-4 border-b border-border px-6 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-foreground-muted sm:grid">
              <span>Receipt</span>
              <span>Status</span>
              <span className="text-right">Total</span>
            </div>
            {groups.map((group) => (
              <section key={group.label}>
                <h2 className="border-b border-border bg-surface-muted/50 px-6 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-foreground-muted">
                  {group.label}
                </h2>
                <ul>
                  {group.rows.map(({ sale: s, local, state, serverSaleId, serverReceiptNo }) => {
                    const href =
                      local && !serverSaleId ? null : `/pos/history/${serverSaleId ?? s._id}`;
                    const itemCount = s.items.length;
                    const rowCls =
                      "grid min-h-[72px] grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 border-b border-border/70 px-6 py-4 last:border-b-0 sm:grid-cols-[minmax(0,1fr)_9rem_8rem]";
                    const body = (
                      <>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-foreground-heading">
                            {s.receiptNo}
                          </p>
                          <p className="truncate text-xs text-foreground-muted">
                            {new Date(s.soldAt).toLocaleTimeString("en-IN", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                            {s.operatorName ? ` · ${s.operatorName}` : ""}
                            {itemCount > 0
                              ? ` · ${itemCount} item${itemCount === 1 ? "" : "s"}`
                              : ""}
                            {local
                              ? ` · ${serverReceiptNo ? `Server receipt ${serverReceiptNo}` : (offlineSales.find((sale) => sale.operationId === s.idempotencyKey)?.syncMessage ?? "offline sale")}`
                              : ""}
                          </p>
                        </div>
                        <span className="hidden sm:block">
                          <StatusBadge status={local ? state : s.status} />
                        </span>
                        <span className="text-right text-sm font-bold text-foreground-heading">
                          {formatPaise(s.totalPaise)}
                        </span>
                      </>
                    );
                    return (
                      <li key={`${local ? "local" : "server"}:${s._id}`}>
                        {href ? (
                          <Link href={href} className={`${rowCls} hover:bg-surface-muted`}>
                            {body}
                          </Link>
                        ) : (
                          <div className={rowCls}>{body}</div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
          <Pagination
            page={page}
            pages={totalPages}
            onPageChange={setPage}
            disabled={loading}
            label="Sales pages"
          />
        </div>
      )}
    </div>
  );
}

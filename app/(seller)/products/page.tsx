"use client";

import { Pagination } from "@/shared/components/Pagination";
import Image from "next/image";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Package, Plus, Search, Share2 } from "lucide-react";
import { productsApi } from "@/shared/lib/api";
import type { ProductDTO } from "@/shared/lib/api/products";
import {
  EmptyState,
  inputCls,
  primaryBtnCls,
  SkeletonRows,
  StatusBadge,
} from "@/shared/components/ui";
import { formatPaise } from "@/shared/lib/money";

export default function ProductsPage() {
  const [items, setItems] = useState<ProductDTO[]>([]);
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(0);
  const [total, setTotal] = useState<number | null>(null);
  const [status, setStatus] = useState("all");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [online, setOnline] = useState(true);

  useEffect(() => {
    const updateOnline = () =>
      setOnline(typeof navigator === "undefined" ? true : navigator.onLine);
    updateOnline();
    window.addEventListener("online", updateOnline);
    window.addEventListener("offline", updateOnline);
    return () => {
      window.removeEventListener("online", updateOnline);
      window.removeEventListener("offline", updateOnline);
    };
  }, []);

  useEffect(() => {
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      const res = await productsApi.list({
        q: q || undefined,
        page,
        limit: 10,
        status,
        signal: ctrl.signal,
      });
      if (ctrl.signal.aborted) return;
      setMessage(!res.success || res.code === "offline_cache" ? res.message : "");
      if (res.success && res.data) {
        setItems(res.data.items);
        setPages(res.data.meta.totalPages);
        setTotal(res.data.meta.total ?? null);
      }
      setLoading(false);
    }, 250);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [q, page, status]);

  const shareProduct = async (product: ProductDTO) => {
    const url = `${window.location.origin}/products/${product.slug ?? product._id}`;
    const text = `${product.name}${product.basePricePaise == null ? "" : ` · ${formatPaise(product.basePricePaise)} / ${product.saleUnit}`}`;
    try {
      if (navigator.share) await navigator.share({ title: product.name, text, url });
      else {
        await navigator.clipboard.writeText(url);
        setMessage("Product link copied to clipboard.");
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setMessage("Could not share this product link.");
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-7">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[32px] font-bold leading-10 tracking-[-0.01em] text-foreground-heading">
            Products
          </h1>
          <p className="mt-1 text-sm text-foreground-muted">
            {total === null
              ? "Your catalogue"
              : `${total} product${total === 1 ? "" : "s"} in your catalogue`}
          </p>
        </div>
        {online ? (
          <Link href="/products/new" className={primaryBtnCls}>
            <Plus className="h-4 w-4" />
            New product
          </Link>
        ) : (
          <button
            type="button"
            disabled
            className={`${primaryBtnCls} cursor-not-allowed opacity-50`}
            title="Connect to the internet to create products"
          >
            <Plus className="h-4 w-4" />
            New product
          </button>
        )}
      </header>
      {!online ? (
        <p role="status" className="text-sm text-status-warning">
          Product creation is disabled offline. Browse saved products and reconnect to create new
          catalogue items.
        </p>
      ) : null}

      <div className="flex flex-wrap gap-3">
        <div className="relative min-w-60 flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground-muted" />
          <input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Search by product name"
            className={`${inputCls} pl-10`}
          />
        </div>
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by status"
          className={`${inputCls} !w-48`}
        >
          <option value="all">All statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      {message && (
        <p role="status" className="text-sm text-foreground-muted">
          {message}
        </p>
      )}
      {loading ? (
        <SkeletonRows rows={6} />
      ) : items.length === 0 ? (
        <EmptyState
          title="No products found"
          description="Create your first agri product to start selling."
          action={
            online ? (
              <Link href="/products/new" className={primaryBtnCls}>
                <Plus className="h-4 w-4" />
                New product
              </Link>
            ) : (
              <button
                type="button"
                disabled
                className={`${primaryBtnCls} cursor-not-allowed opacity-50`}
                title="Connect to the internet to create products"
              >
                <Plus className="h-4 w-4" />
                New product
              </button>
            )
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border bg-surface-card">
          <div className="hidden grid-cols-[minmax(0,2.6fr)_1fr_1fr_1fr_44px] gap-4 border-b border-border px-6 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-foreground-muted md:grid">
            <span>Product</span>
            <span>Organic status</span>
            <span>Status</span>
            <span className="text-right">Price</span>
            <span />
          </div>
          <ul>
            {items.map((p) => (
              <li
                key={p._id}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 border-b border-border/70 px-6 py-4 last:border-b-0 hover:bg-surface-muted/40 md:grid-cols-[minmax(0,2.6fr)_1fr_1fr_1fr_44px]"
              >
                <div className="flex min-w-0 items-center gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-surface-muted">
                    {p.imageUrl ? (
                      <Image
                        src={p.imageUrl}
                        alt=""
                        width={48}
                        height={48}
                        unoptimized
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Package className="h-5 w-5 text-foreground-muted" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <Link
                      href={`/products/${p.slug ?? p._id}`}
                      className="block truncate text-sm font-semibold text-foreground-heading hover:text-primary"
                    >
                      {p.name}
                    </Link>
                    <p className="mt-0.5 truncate text-xs text-foreground-muted">
                      {p.sku} <span aria-hidden="true">·</span> {p.saleUnit}
                      {p.barcode ? ` · ${p.barcode}` : ""}
                    </p>
                  </div>
                </div>
                <div className="hidden md:block">
                  <StatusBadge status={p.organicStatus} />
                </div>
                <div className="hidden md:block">
                  <StatusBadge status={p.status} />
                </div>
                <span className="text-right text-sm font-bold text-foreground-heading">
                  {typeof p.basePricePaise === "number" ? formatPaise(p.basePricePaise) : "—"}
                </span>
                <button
                  type="button"
                  onClick={() => void shareProduct(p)}
                  className="hidden h-9 w-9 place-items-center rounded-full text-foreground-muted hover:bg-surface-muted hover:text-primary md:grid"
                  aria-label={`Share ${p.name}`}
                  title="Share product"
                >
                  <Share2 className="h-4 w-4" />
                </button>
                <div className="col-span-2 flex flex-wrap items-center gap-1.5 md:hidden">
                  <StatusBadge status={p.organicStatus} />
                  <StatusBadge status={p.status} />
                  <button
                    type="button"
                    onClick={() => void shareProduct(p)}
                    className="ml-auto grid h-9 w-9 place-items-center rounded-full text-foreground-muted hover:text-primary"
                    aria-label={`Share ${p.name}`}
                  >
                    <Share2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
          {pages > 1 ? (
            <Pagination
              page={page}
              pages={pages}
              onPageChange={setPage}
              bordered
              label="Product pages"
              className="mt-1"
            />
          ) : null}
        </div>
      )}
    </div>
  );
}

"use client";

import Link from "next/link";
import { ArrowLeft, MapPin, Package, Phone, Store } from "lucide-react";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { eventsApi } from "@/shared/lib/api";
import type { StallDetail } from "@/shared/lib/api/events";
import { cardCls, EmptyState, ghostBtnCls, Skeleton } from "@/shared/components/ui";

export default function StallDetailPage() {
  const { id, stallId } = useParams<{ id: string; stallId: string }>();
  const [stall, setStall] = useState<StallDetail | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    void eventsApi.stall(id, stallId).then((result) => {
      if (!active) return;
      if (result.success && result.data) setStall(result.data);
      else setError(result.message || "Could not load this stall.");
    });
    return () => {
      active = false;
    };
  }, [id, stallId]);

  if (!stall && !error)
    return (
      <main className="mx-auto max-w-4xl space-y-4 p-4 pb-32 sm:p-8">
        <Skeleton className="h-12 w-48" />
        <Skeleton className="h-52 w-full" />
        <Skeleton className="h-64 w-full" />
      </main>
    );

  return (
    <main className="mx-auto max-w-4xl space-y-5 p-4 pb-32 sm:p-8">
      <Link href={`/events/${id}`} className={ghostBtnCls}>
        <ArrowLeft className="h-4 w-4" />
        Back to event
      </Link>
      {error ? (
        <p
          role="alert"
          className="rounded-2xl bg-status-danger-surface p-4 text-sm text-status-danger"
        >
          {error}
        </p>
      ) : stall ? (
        <>
          <section className={`${cardCls} overflow-hidden p-0`}>
            <div className="h-48 bg-gradient-to-br from-primary/25 via-surface-muted to-surface-card">
              {stall.bannerUrl ? (
                <img src={stall.bannerUrl} alt="" className="h-full w-full object-cover" />
              ) : null}
            </div>
            <div className="space-y-3 p-6">
              <div className="flex items-start gap-4">
                {stall.logoUrl ? (
                  <img src={stall.logoUrl} alt="" className="h-16 w-16 rounded-2xl object-cover" />
                ) : (
                  <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-primary/15 text-primary">
                    <Store className="h-7 w-7" />
                  </div>
                )}
                <div>
                  <h1 className="text-3xl font-bold text-foreground-heading">{stall.stallName}</h1>
                  <p className="mt-1 text-sm text-foreground-muted">
                    {stall.description || "Seller stall"}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-4 text-sm text-foreground-muted">
                <span className="inline-flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-primary" />
                  {stall.stallNumber ? `Stall ${stall.stallNumber}` : "Event stall"}
                  {stall.zone ? ` · ${stall.zone}` : ""}
                </span>
                {stall.contactVisible && stall.contact ? (
                  <span className="inline-flex items-center gap-2">
                    <Phone className="h-4 w-4 text-primary" />
                    {stall.contact}
                  </span>
                ) : null}
              </div>
            </div>
          </section>
          <section className={`${cardCls} space-y-4`}>
            <div>
              <h2 className="text-xl font-bold text-foreground-heading">Products</h2>
              <p className="text-sm text-foreground-muted">
                {stall.products.length} products available at this stall.
              </p>
            </div>
            {stall.products.length ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {stall.products.map((product) => (
                  <div
                    key={product.productId}
                    className="flex gap-3 rounded-2xl border border-border bg-surface p-3"
                  >
                    {product.imageUrl ? (
                      <img
                        src={product.imageUrl}
                        alt=""
                        className="h-16 w-16 rounded-xl object-cover"
                      />
                    ) : (
                      <div className="grid h-16 w-16 shrink-0 place-items-center rounded-xl bg-surface-muted text-foreground-muted">
                        <Package className="h-5 w-5" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-foreground-heading">{product.name}</p>
                      <p className="mt-1 text-xs capitalize text-foreground-muted">
                        {product.availability.replace("_", " ")}
                        {stall.showPrices && product.priceMinor !== undefined
                          ? ` · ₹${(product.priceMinor / 100).toFixed(2)}`
                          : ""}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                title="No products listed"
                description="This seller has not added products for the event yet."
              />
            )}
          </section>
        </>
      ) : null}
    </main>
  );
}

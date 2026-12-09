"use client";

import Link from "next/link";
import { ArrowLeft, Save } from "lucide-react";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { eventsApi, productsApi } from "@/shared/lib/api";
import type { Availability } from "@/shared/lib/api/events";
import type { ProductDTO } from "@/shared/lib/api/products";
import { cardCls, ghostBtnCls, inputCls, primaryBtnCls, Skeleton } from "@/shared/components/ui";

const availability: Availability[] = ["expected", "limited", "pre_order", "sold_out", "unknown"];

export default function SellerStallPage() {
  const { id } = useParams<{ id: string }>();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [contact, setContact] = useState("");
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [chosen, setChosen] = useState<Record<string, Availability>>({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    void Promise.all([eventsApi.sellerStall(id), productsApi.list({ limit: 100 })]).then(
      ([stall, catalogue]) => {
        if (stall.success && stall.data) {
          setName(stall.data.stall.stallName);
          setDescription(stall.data.stall.description);
          setContact(stall.data.stall.contact);
          setChosen(
            Object.fromEntries(
              stall.data.products.map((item) => [item.productId, item.availability]),
            ),
          );
        }
        if (catalogue.success) setProducts(catalogue.data?.items ?? []);
        setLoading(false);
      },
    );
  }, [id]);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    const profile = await eventsApi.updateSellerStall(id, {
      stallName: name.trim(),
      description: description.trim(),
      contact: contact.trim(),
    });
    const productResult = await eventsApi.saveSellerProducts(
      id,
      Object.entries(chosen).map(([productId, itemAvailability]) => ({
        productId,
        availability: itemAvailability,
      })),
    );
    setMessage(
      profile.success && productResult.success
        ? "Stall updated."
        : profile.message || productResult.message,
    );
    setBusy(false);
  }

  if (loading)
    return (
      <div className="mx-auto max-w-6xl">
        <Skeleton className="h-96 w-full" />
      </div>
    );
  return (
    <div className="mx-auto max-w-6xl space-y-7">
      <header>
        <Link
          href={`/seller/events/${id}`}
          className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-foreground-muted hover:text-foreground-heading"
        >
          <ArrowLeft className="h-4 w-4" />
          Event workspace
        </Link>
        <h1 className="text-[32px] font-bold leading-10 tracking-[-0.01em] text-foreground-heading">
          Your event profile
        </h1>
        <p className="mt-1 text-sm text-foreground-muted">
          Tell visitors what to expect and keep availability current.
        </p>
      </header>
      <form className="space-y-5" onSubmit={save}>
        <section className={`${cardCls} grid gap-4 p-6`}>
          <h2 className="text-lg font-semibold text-foreground-heading">Stall details</h2>
          <label className="grid gap-1.5 text-sm font-medium text-foreground-body">
            Stall name
            <input
              className={inputCls}
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </label>
          <label className="grid gap-1.5 text-sm font-medium text-foreground-body">
            Description
            <textarea
              className={inputCls}
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </label>
          <label className="grid gap-1.5 text-sm font-medium text-foreground-body">
            Contact number
            <input
              className={inputCls}
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              inputMode="tel"
            />
          </label>
        </section>
        <section className={`${cardCls} space-y-1 p-6`}>
          <div>
            <h2 className="text-lg font-semibold text-foreground-heading">
              Products at this event
            </h2>
            <p className="text-sm text-foreground-muted">Choose what visitors should see.</p>
          </div>
          {products.map((product) => (
            <label
              key={product._id}
              className="flex items-center gap-3 border-b border-border/70 py-3 last:border-b-0"
            >
              <input
                type="checkbox"
                checked={Boolean(chosen[product._id])}
                onChange={(e) =>
                  setChosen((current) => {
                    const next = { ...current };
                    if (e.target.checked) next[product._id] = "expected";
                    else delete next[product._id];
                    return next;
                  })
                }
              />
              <span className="min-w-0 flex-1">
                <strong className="block truncate text-sm text-foreground-heading">
                  {product.name}
                </strong>
                <span className="text-xs text-foreground-muted">{product.saleUnit}</span>
              </span>
              {chosen[product._id] ? (
                <select
                  className="rounded-lg border border-border bg-surface-muted px-3 py-2 text-xs capitalize"
                  value={chosen[product._id]}
                  onChange={(e) =>
                    setChosen((current) => ({
                      ...current,
                      [product._id]: e.target.value as Availability,
                    }))
                  }
                >
                  {availability.map((item) => (
                    <option key={item} value={item}>
                      {item.replaceAll("_", " ")}
                    </option>
                  ))}
                </select>
              ) : null}
            </label>
          ))}
        </section>
        {message ? (
          <p
            role="status"
            className="rounded-xl border border-border bg-surface-muted p-3 text-sm text-foreground-body"
          >
            {message}
          </p>
        ) : null}
        <button className={primaryBtnCls} disabled={busy}>
          <Save className="h-4 w-4" />
          {busy ? "Saving…" : "Save stall"}
        </button>
      </form>
    </div>
  );
}

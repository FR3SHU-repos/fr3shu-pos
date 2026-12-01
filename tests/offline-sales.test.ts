import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import {
  buildOfflineSaleRecord,
  applyLocalStockDeductions,
  applyOfflineSaleLineRepair,
  commitOfflineCashSale,
  claimPendingOfflineSales,
  importOfflineSales,
  listPendingOfflineSales,
  localStockDeductions,
  offlineSaleToDTO,
  offlineSaleToSyncOperation,
  parseRupeesToPaise,
  saveOfflineReadiness,
  validateCashPayment,
  type OfflineSaleRecord,
  type OfflineScope,
} from "@/shared/lib/offline/sales";
import type { ProductDTO } from "@/shared/lib/api/products";
import type { SessionDTO } from "@/shared/lib/api/registers";
import type { CartLine } from "@/shared/components/pos/types";

const scope: OfflineScope = { userId: "user-1", orgId: "org-1", locationId: "loc-1" };
const session: SessionDTO = {
  _id: "shift-1",
  registerId: "register-1",
  status: "open",
  openedAt: "2026-09-13T05:00:00.000Z",
  closedAt: null,
  openingCashPaise: 10000,
  expectedCashPaise: 10000,
  countedCashPaise: 0,
  cashVariancePaise: 0,
  totals: {
    cashSalesPaise: 0,
    upiSalesPaise: 0,
    cardSalesPaise: 0,
    refundsPaise: 0,
    cashInPaise: 0,
    cashOutPaise: 0,
    saleCount: 0,
  },
};

beforeEach(async () => {
  await new Promise<void>((resolve, reject) => {
    const request = indexedDB.deleteDatabase("komola-offline-pos-v1");
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
  await saveOfflineReadiness(scope, {
    deviceId: "device-1",
    grantId: "grant-1",
    grantToken: "grant-token-1",
    registerId: session.registerId,
    terminalId: "terminal-1",
    shiftId: session._id,
    issuedAt: "2026-09-13T05:00:00.000Z",
    expiresAt: "2099-09-13T05:00:00.000Z",
    preparedAt: Date.now(),
    storage: { status: "ready", persisted: false, checkedAt: Date.now() },
  });
});

function product(overrides: Partial<ProductDTO> = {}): ProductDTO {
  return {
    _id: "sku-1",
    id: "sku-1",
    productId: "product-1",
    slug: "tomato",
    locationId: "loc-1",
    name: "Tomato",
    sku: "TOM-1",
    saleUnit: "kg",
    baseUnit: "g",
    basePerSaleUnit: 1000,
    basePricePaise: 6000,
    taxRateBps: 0,
    organicStatus: "Verified",
    status: "active",
    isPinned: false,
    availableBase: 5000,
    ...overrides,
  };
}

function line(overrides: Partial<CartLine> = {}): CartLine {
  return {
    key: "line-1",
    product: product(),
    qty: 1.5,
    saleUnit: "kg",
    discountPaise: 0,
    ...overrides,
  };
}

describe("offline cash sales", () => {
  it("restores a pending backup into the scoped outbox without overwriting it", async () => {
    const sale = buildOfflineSaleRecord(
      {
        scope,
        session,
        cashierId: "cashier-1",
        lines: [line()],
        cashReceivedPaise: 10000,
        customerName: "Asha",
        customerPhone: "9999999999",
        operationId: "restored-op-1",
      },
      1,
      new Date("2026-09-13T06:30:00.000Z"),
    );
    sale.syncState = "uploading";
    const payload = { exportedAt: new Date().toISOString(), scope, sales: [sale] };

    await expect(importOfflineSales(scope, payload)).resolves.toMatchObject({
      imported: 1,
      skipped: 0,
      errors: [],
    });
    expect((await listPendingOfflineSales(scope)).map((item) => item.operationId)).toEqual([
      "restored-op-1",
    ]);
    await expect(importOfflineSales(scope, payload)).resolves.toMatchObject({
      imported: 0,
      skipped: 1,
      errors: [],
    });
    expect((await listPendingOfflineSales(scope)).map((item) => item.operationId)).toEqual([
      "restored-op-1",
    ]);
  });

  it("rejects a backup from another location without changing local records", async () => {
    const sale = buildOfflineSaleRecord(
      {
        scope: { ...scope, locationId: "other-location" },
        session,
        cashierId: "cashier-1",
        lines: [line()],
        cashReceivedPaise: 10000,
        customerName: "Asha",
        customerPhone: "9999999999",
        operationId: "foreign-op-1",
      },
      1,
    );
    const result = await importOfflineSales(scope, {
      exportedAt: new Date().toISOString(),
      scope,
      sales: [sale],
    });
    expect(result.imported).toBe(0);
    expect(result.errors[0]).toContain("different user, organization, or location");
    expect(await listPendingOfflineSales(scope)).toEqual([]);
  });

  it("continues recording locally when a previous preparation grant has expired", async () => {
    await saveOfflineReadiness(scope, {
      deviceId: "device-1",
      grantId: "grant-expired",
      grantToken: "grant-token-expired",
      registerId: session.registerId,
      terminalId: "terminal-1",
      shiftId: session._id,
      issuedAt: "2020-09-13T05:00:00.000Z",
      expiresAt: "2020-09-13T06:00:00.000Z",
      preparedAt: Date.now(),
      storage: { status: "ready", persisted: false, checkedAt: Date.now() },
    });
    const sale = await commitOfflineCashSale({
      scope,
      session,
      cashierId: "cashier-1",
      lines: [line()],
      cashReceivedPaise: 10000,
      customerName: "Asha",
      customerPhone: "9999999999",
      operationId: "expired-grant-op",
    });
    expect(sale.syncState).toBe("pending");
    expect(sale.offlineGrantToken).toBe("grant-token-expired");
  });

  it("atomically persists the sale, outbox, and receipt sequence", async () => {
    const input = {
      scope,
      session,
      cashierId: "cashier-1",
      lines: [line()],
      cashReceivedPaise: 10000,
      customerName: "Asha",
      customerPhone: "9999999999",
      operationId: "atomic-op-1",
    };

    const sale = await commitOfflineCashSale(input);
    expect((await listPendingOfflineSales(scope)).map((item) => item.id)).toEqual([sale.id]);

    const replay = await commitOfflineCashSale(input);
    expect(replay.id).toBe(sale.id);
    expect((await listPendingOfflineSales(scope)).length).toBe(1);
  });

  it("leases a pending sale once and recovers it after lease expiry", async () => {
    const input = {
      scope,
      session,
      cashierId: "cashier-1",
      lines: [line()],
      cashReceivedPaise: 10000,
      customerName: "Asha",
      customerPhone: "9999999999",
      operationId: "lease-op-1",
    };
    await commitOfflineCashSale(input);
    const base = Date.now();
    const first = await claimPendingOfflineSales(scope, 10, 30_000, base);
    const second = await claimPendingOfflineSales(scope, 10, 30_000, base + 1_000);
    const recovered = await claimPendingOfflineSales(scope, 10, 30_000, base + 32_000);
    expect(first).toHaveLength(1);
    expect(second).toHaveLength(0);
    expect(recovered).toHaveLength(1);
  });

  it("parses rupee input into integer paise", () => {
    expect(parseRupeesToPaise("95")).toBe(9500);
    expect(parseRupeesToPaise("95.5")).toBe(9550);
    expect(parseRupeesToPaise("95.55")).toBe(9555);
    expect(parseRupeesToPaise("95.555")).toBeNull();
    expect(parseRupeesToPaise("-1")).toBeNull();
  });

  it("requires received cash to cover the sale total", () => {
    expect(validateCashPayment(9000, 10000)).toEqual({
      method: "cash",
      amountPaise: 9000,
      receivedPaise: 10000,
      changePaise: 1000,
    });
    expect(() => validateCashPayment(9000, 8999)).toThrow(
      "Cash received is less than the sale total.",
    );
  });

  it("lets a walk-in offline sale skip the customer mobile number", () => {
    const record = buildOfflineSaleRecord(
      {
        scope,
        session,
        cashierId: "cashier-1",
        lines: [line()],
        cashReceivedPaise: 10000,
        customerName: "",
        customerPhone: "",
      },
      1,
    );
    expect(record.customerPhone).toBe("");
  });

  it("rejects an invalid optional customer mobile number offline", () => {
    expect(() =>
      buildOfflineSaleRecord(
        {
          scope,
          session,
          cashierId: "cashier-1",
          lines: [line()],
          cashReceivedPaise: 10000,
          customerName: "Asha",
          customerPhone: "12345",
        },
        1,
      ),
    ).toThrow("customer mobile number");
  });

  it("builds an immutable pending sale and receipt DTO", () => {
    const sale = buildOfflineSaleRecord(
      {
        scope,
        session,
        cashierId: "cashier-1",
        lines: [line()],
        cashReceivedPaise: 10000,
        customerName: "Asha",
        customerPhone: "9999999999",
        operationId: "op-1",
      },
      7,
      new Date("2026-09-13T06:30:00.000Z"),
    );

    expect(sale.receiptNo).toBe("LOCAL-REGISTER-000007");
    expect(sale.totalPaise).toBe(9000);
    expect(sale.payment).toMatchObject({ receivedPaise: 10000, changePaise: 1000 });
    expect(sale.lines[0]).toMatchObject({ sku: "TOM-1", qtyBase: 1500, unitPricePaise: 6000 });
    expect(sale).toMatchObject({
      catalogueSnapshotVersion: "catalogue-unknown",
      pricingPolicyVersion: "pos-price-tax-manual-discount-v1",
      schemaVersion: 2,
    });

    const dto = offlineSaleToDTO(sale);
    expect(dto.syncState).toBe("pending");
    expect(dto.receiptNo).toBe(sale.receiptNo);
    expect(dto.totalPaise).toBe(9000);
    expect(offlineSaleToSyncOperation(sale)).toMatchObject({
      catalogueSnapshotVersion: "catalogue-unknown",
      catalogueEffectiveAt: "2026-09-13T06:30:00.000Z",
      pricingPolicyVersion: "pos-price-tax-manual-discount-v1",
    });
  });

  it("shows the canonical server receipt after offline sync", () => {
    const sale = buildOfflineSaleRecord(
      {
        scope,
        session,
        cashierId: "cashier-1",
        lines: [line()],
        cashReceivedPaise: 10000,
        customerName: "Asha",
        customerPhone: "9999999999",
        operationId: "canonical-receipt-op",
      },
      8,
    );
    sale.syncState = "synced";
    sale.serverSaleId = "sale-1";
    sale.serverReceiptNo = "POS-2026-000010";

    expect(offlineSaleToDTO(sale).receiptNo).toBe("POS-2026-000010");
  });

  it("rejects products that are not eligible for offline checkout", () => {
    expect(() =>
      buildOfflineSaleRecord(
        {
          scope,
          session,
          cashierId: "cashier-1",
          lines: [line({ product: product({ status: "inactive" }) })],
          cashReceivedPaise: 10000,
          customerName: "Asha",
          customerPhone: "9999999999",
        },
        1,
      ),
    ).toThrow("Tomato is not active.");

    expect(() =>
      buildOfflineSaleRecord(
        {
          scope,
          session,
          cashierId: "cashier-1",
          lines: [line({ product: product({ basePricePaise: undefined }) })],
          cashReceivedPaise: 10000,
          customerName: "Asha",
          customerPhone: "9999999999",
        },
        1,
      ),
    ).toThrow("Tomato has no saved price.");
  });

  it("subtracts local offline sales from cached stock", () => {
    const pending = buildOfflineSaleRecord(
      {
        scope,
        session,
        cashierId: "cashier-1",
        lines: [line()],
        cashReceivedPaise: 10000,
        customerName: "Asha",
        customerPhone: "9999999999",
        operationId: "op-1",
      },
      1,
      new Date("2026-09-13T06:00:00.000Z"),
    );
    const syncedBeforeSnapshot: OfflineSaleRecord = {
      ...pending,
      id: "op-2",
      operationId: "op-2",
      syncState: "synced",
      createdAt: "2026-09-13T05:00:00.000Z",
      inventoryCoveredAt: "2026-09-13T05:15:00.000Z",
    };
    const deductions = localStockDeductions(
      [pending, syncedBeforeSnapshot],
      Date.parse("2026-09-13T05:30:00.000Z"),
    );

    expect(deductions["sku-1"]).toBe(1500);
    expect(applyLocalStockDeductions([product()], deductions)[0].availableBase).toBe(3500);
  });

  it("does not subtract locally cancelled sales from cached stock", () => {
    const sale: OfflineSaleRecord = {
      ...buildOfflineSaleRecord(
        {
          scope,
          session,
          cashierId: "cashier-1",
          lines: [line()],
          cashReceivedPaise: 10000,
          customerName: "Asha",
          customerPhone: "9999999999",
          operationId: "op-cancelled",
        },
        3,
        new Date("2026-09-13T07:00:00.000Z"),
      ),
      syncState: "cancelled",
    };

    expect(localStockDeductions([sale])["sku-1"]).toBeUndefined();
  });

  it("allows overselling locally for later server reconciliation", () => {
    const sale = buildOfflineSaleRecord(
      {
        scope,
        session,
        cashierId: "cashier-1",
        lines: [line({ qty: 4 })],
        cashReceivedPaise: 24000,
        customerName: "Asha",
        customerPhone: "9999999999",
      },
      2,
      new Date("2026-09-13T06:30:00.000Z"),
      { "sku-1": 1500 },
    );
    expect(sale.lines[0].qty).toBe(4);
    expect(sale.syncState).toBe("pending");
  });
  it("repairs a blocked sale by reducing quantity and recalculating cash totals", () => {
    const sale = buildOfflineSaleRecord(
      {
        scope,
        session,
        cashierId: "cashier-1",
        lines: [line({ qty: 2 })],
        cashReceivedPaise: 12000,
        customerName: "Asha",
        customerPhone: "9999999999",
        operationId: "op-repair",
      },
      4,
      new Date("2026-09-13T07:30:00.000Z"),
    );

    const repaired = applyOfflineSaleLineRepair(sale, [{ productId: "sku-1", qty: 1 }]);

    expect(repaired.lines[0]).toMatchObject({ qty: 1, qtyBase: 1000, netPaise: 6000 });
    expect(repaired.totalPaise).toBe(6000);
    expect(repaired.payment).toMatchObject({
      receivedPaise: 12000,
      amountPaise: 6000,
      changePaise: 6000,
    });
  });

  it("blocks removing every line during repair", () => {
    const sale = buildOfflineSaleRecord(
      {
        scope,
        session,
        cashierId: "cashier-1",
        lines: [line()],
        cashReceivedPaise: 10000,
        customerName: "Asha",
        customerPhone: "9999999999",
        operationId: "op-remove-all",
      },
      5,
      new Date("2026-09-13T08:00:00.000Z"),
    );

    expect(() => applyOfflineSaleLineRepair(sale, [{ productId: "sku-1", remove: true }])).toThrow(
      "At least one product must remain",
    );
  });
});

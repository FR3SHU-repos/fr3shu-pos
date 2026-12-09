"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, RotateCcw, Save } from "lucide-react";
import { cardCls, ghostBtnCls, inputCls, primaryBtnCls } from "@/shared/components/ui";

type ThemeRoles = { primary: string; secondary: string; text: string };

const DEFAULT_THEME: ThemeRoles = { primary: "#0E0F11", secondary: "#F15D36", text: "#F4F5F6" };

const PRESETS: Array<{ name: string; roles: ThemeRoles }> = [
  { name: "KOMOLA", roles: DEFAULT_THEME },
  { name: "Daylight", roles: { primary: "#F2F2F7", secondary: "#E2512B", text: "#111214" } },
  { name: "Midnight", roles: { primary: "#0F172A", secondary: "#60A5FA", text: "#F8FAFC" } },
  { name: "Paper", roles: { primary: "#F7F3EA", secondary: "#B45309", text: "#1C1917" } },
  { name: "Forest", roles: { primary: "#0B1F17", secondary: "#34D399", text: "#ECFDF5" } },
  { name: "Mint", roles: { primary: "#EAF6EF", secondary: "#15803D", text: "#14281D" } },
  { name: "Plum", roles: { primary: "#1A1025", secondary: "#C084FC", text: "#F5F3FF" } },
  { name: "Lavender", roles: { primary: "#F1EEFB", secondary: "#6D28D9", text: "#1E1B4B" } },
  { name: "Teal", roles: { primary: "#071A1C", secondary: "#2DD4BF", text: "#F0FDFA" } },
  { name: "Sky", roles: { primary: "#EAF3FB", secondary: "#0369A1", text: "#0F172A" } },
  { name: "Gold", roles: { primary: "#171412", secondary: "#FBBF24", text: "#FFFBEB" } },
  { name: "Rose", roles: { primary: "#1C0F14", secondary: "#FB7185", text: "#FFF1F2" } },
  { name: "Blush", roles: { primary: "#FBEFF1", secondary: "#BE123C", text: "#3B0A1F" } },
  { name: "Ocean", roles: { primary: "#06141F", secondary: "#38BDF8", text: "#F0F9FF" } },
  { name: "Earth", roles: { primary: "#1A140E", secondary: "#D97706", text: "#FFF7ED" } },
  { name: "Graphite", roles: { primary: "#121212", secondary: "#E5E7EB", text: "#FAFAFA" } },
  { name: "Sunrise", roles: { primary: "#FFF4E8", secondary: "#D9482B", text: "#3B1710" } },
  { name: "Cocoa", roles: { primary: "#241713", secondary: "#F59E0B", text: "#FFF7ED" } },
  { name: "Saffron", roles: { primary: "#FFF8E1", secondary: "#C2410C", text: "#3F1D0B" } },
  { name: "Jade", roles: { primary: "#082F2A", secondary: "#2DD4BF", text: "#ECFEFF" } },
  { name: "Indigo", roles: { primary: "#111A4A", secondary: "#A5B4FC", text: "#EEF2FF" } },
  { name: "Berry", roles: { primary: "#351126", secondary: "#F472B6", text: "#FFF1F2" } },
  { name: "Citrus", roles: { primary: "#FFFBEA", secondary: "#65A30D", text: "#1A2E05" } },
  { name: "Stone", roles: { primary: "#E7E5E4", secondary: "#57534E", text: "#1C1917" } },
];

const ACCENTS = [
  "#F15D36",
  "#E2512B",
  "#FF7043",
  "#FB923C",
  "#F59E0B",
  "#FBBF24",
  "#22C55E",
  "#34D399",
  "#2DD4BF",
  "#22D3EE",
  "#38BDF8",
  "#60A5FA",
  "#3B82F6",
  "#818CF8",
  "#6366F1",
  "#A78BFA",
  "#C084FC",
  "#D946EF",
  "#F472B6",
  "#EC4899",
  "#FB7185",
  "#F43F5E",
  "#B45309",
  "#64748B",
];

function hexToRgb(value: string) {
  const hex = value.replace("#", "");
  if (!/^[0-9A-F]{6}$/i.test(hex)) return null;
  return {
    r: parseInt(hex.slice(0, 2), 16),
    g: parseInt(hex.slice(2, 4), 16),
    b: parseInt(hex.slice(4, 6), 16),
  };
}

function luminance(value: string) {
  const rgb = hexToRgb(value);
  if (!rgb) return 0;
  const channel = (part: number) => {
    const normalized = part / 255;
    return normalized <= 0.03928 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(rgb.r) + 0.7152 * channel(rgb.g) + 0.0722 * channel(rgb.b);
}

function mix(a: string, b: string, amount: number) {
  const left = hexToRgb(a);
  const right = hexToRgb(b);
  if (!left || !right) return a;
  const channel = (key: "r" | "g" | "b") =>
    Math.round(left[key] + (right[key] - left[key]) * amount)
      .toString(16)
      .padStart(2, "0");
  return `#${channel("r")}${channel("g")}${channel("b")}`;
}

function validRoles(value: unknown): value is ThemeRoles {
  return Boolean(
    value &&
    typeof value === "object" &&
    ["primary", "secondary", "text"].every((key) => {
      const item = (value as Record<string, unknown>)[key];
      return typeof item === "string" && Boolean(hexToRgb(item));
    }),
  );
}

function applyTheme(roles: ThemeRoles) {
  const root = document.documentElement;
  const dark = luminance(roles.primary) < 0.45;
  const surface = mix(roles.primary, roles.text, dark ? 0.08 : 0.04);
  const muted = mix(roles.primary, roles.text, dark ? 0.14 : 0.08);
  const raised = mix(roles.primary, roles.text, dark ? 0.18 : 0.12);
  const foregroundMuted = mix(roles.text, roles.primary, dark ? 0.42 : 0.48);
  const accentForeground = luminance(roles.secondary) > 0.45 ? "#111214" : "#FFFFFF";
  const hover = mix(roles.secondary, accentForeground, 0.16);
  root.dataset.theme = dark ? "dark" : "light";
  const variables: Record<string, string> = {
    "--background": roles.primary,
    "--foreground": roles.text,
    "--color-primary": roles.secondary,
    "--color-primary-hover": hover,
    "--color-primary-foreground": accentForeground,
    "--color-brand": roles.secondary,
    "--color-surface": surface,
    "--color-surface-card": surface,
    "--color-surface-muted": muted,
    "--color-surface-raised": raised,
    "--color-foreground-heading": roles.text,
    "--color-foreground-body": mix(roles.text, roles.primary, 0.12),
    "--color-foreground-muted": foregroundMuted,
    "--color-secondary": foregroundMuted,
    "--color-secondary-foreground": mix(roles.text, roles.primary, 0.2),
    "--color-tertiary": muted,
    "--color-tertiary-foreground": foregroundMuted,
    "--color-border": dark ? "rgba(255,255,255,0.10)" : "rgba(17,18,20,0.12)",
    "--color-border-focus": roles.secondary,
  };
  Object.entries(variables).forEach(([name, value]) => root.style.setProperty(name, value));
}

function same(a: ThemeRoles, b: ThemeRoles) {
  return (
    a.primary.toUpperCase() === b.primary.toUpperCase() &&
    a.secondary.toUpperCase() === b.secondary.toUpperCase() &&
    a.text.toUpperCase() === b.text.toUpperCase()
  );
}

export default function AppearanceSettings({ buyer = false }: { buyer?: boolean }) {
  const [draft, setDraft] = useState(DEFAULT_THEME);
  const [saved, setSaved] = useState(DEFAULT_THEME);
  const [customRole, setCustomRole] = useState<keyof ThemeRoles>("secondary");
  const [customValue, setCustomValue] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      const raw = localStorage.getItem("komola-appearance");
      const stored = raw ? JSON.parse(raw) : null;
      if (validRoles(stored)) {
        setDraft(stored);
        setSaved(stored);
        applyTheme(stored);
      }
    } catch {
      // Keep the default theme if storage is unavailable or malformed.
    }
  }, []);

  const dark = luminance(draft.primary) < 0.45;
  const previewSurface = mix(draft.primary, draft.text, dark ? 0.08 : 0.04);
  const changed = !same(draft, saved);
  const selectedPreset = useMemo(
    () => PRESETS.find((preset) => same(preset.roles, draft))?.name,
    [draft],
  );

  function update(role: keyof ThemeRoles, value: string) {
    setError("");
    setDraft((current) => ({ ...current, [role]: value.toUpperCase() }));
  }

  function save() {
    try {
      localStorage.setItem("komola-appearance", JSON.stringify(draft));
    } catch {
      // The appearance still applies for this session when storage is unavailable.
    }
    applyTheme(draft);
    setSaved(draft);
  }

  function reset() {
    localStorage.removeItem("komola-appearance");
    setDraft(DEFAULT_THEME);
    setSaved(DEFAULT_THEME);
    applyTheme(DEFAULT_THEME);
  }

  function applyCustomColour() {
    const value = customValue.trim().startsWith("#")
      ? customValue.trim()
      : `#${customValue.trim()}`;
    if (!hexToRgb(value)) {
      setError("Enter a six-digit hex colour, such as #27AE60.");
      return;
    }
    update(customRole, value);
    setCustomValue("");
  }

  return (
    <main className="mx-auto min-h-screen max-w-4xl bg-background p-4 pb-32 sm:p-8">
      <header>
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-primary">KOMOLA</p>
        <h1 className="mt-2 text-3xl font-bold tracking-[-0.03em] text-foreground-heading">
          Appearance
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-foreground-muted">
          Personalize your {buyer ? "rewards experience" : "workspace"} with a complete theme,
          accent, and text palette. This is saved on this browser and does not change account data.
        </p>
      </header>

      <section className={`${cardCls} mt-6`} aria-label="Theme preview">
        <div
          className="rounded-3xl border p-4"
          style={{ backgroundColor: draft.primary, borderColor: `${draft.text}22` }}
        >
          <div className="rounded-2xl p-5" style={{ backgroundColor: previewSurface }}>
            <p className="text-sm" style={{ color: `${draft.text}aa` }}>
              {buyer ? "Your coins" : "Today's sales"}
            </p>
            <p className="mt-1 text-3xl font-bold" style={{ color: draft.text }}>
              {buyer ? "210" : "₹3,315.00"}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <span
                className="rounded-full px-4 py-2 text-sm font-semibold"
                style={{
                  backgroundColor: draft.secondary,
                  color: luminance(draft.secondary) > 0.45 ? "#111214" : "#fff",
                }}
              >
                {buyer ? "My code" : "New sale"}
              </span>
              <span className="text-sm font-semibold" style={{ color: draft.secondary }}>
                View all
              </span>
              <span
                className="rounded-full px-3 py-1 text-xs font-semibold"
                style={{ backgroundColor: `${draft.secondary}25`, color: draft.secondary }}
              >
                Ready
              </span>
            </div>
          </div>
          <div
            className="mt-3 flex justify-around rounded-2xl border px-3 py-3 text-xs font-semibold"
            style={{ borderColor: `${draft.text}22`, color: `${draft.text}aa` }}
          >
            {(buyer
              ? ["Home", "Receipts", "Rewards", "Profile"]
              : ["Home", "Sell", "Sales", "More"]
            ).map((item, index) => (
              <span key={item} style={{ color: index === 0 ? draft.secondary : undefined }}>
                {item}
              </span>
            ))}
          </div>
        </div>
        <p className="mt-3 text-sm text-foreground-muted">
          {selectedPreset ? `${selectedPreset} theme` : "Custom theme"} · {dark ? "Dark" : "Light"}{" "}
          background
        </p>
      </section>

      <section className={`${cardCls} mt-4`}>
        <h2 className="text-lg font-semibold text-foreground-heading">Theme presets</h2>
        <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-6">
          {PRESETS.map((preset) => {
            const selected = same(preset.roles, draft);
            return (
              <button
                key={preset.name}
                type="button"
                onClick={() => {
                  setDraft(preset.roles);
                  setError("");
                }}
                aria-label={`${preset.name} theme`}
                aria-pressed={selected}
                className="group text-left"
              >
                <span
                  className="relative block aspect-square rounded-2xl border-2 p-2 transition group-hover:scale-[1.03]"
                  style={{
                    backgroundColor: preset.roles.primary,
                    borderColor: selected ? preset.roles.secondary : `${preset.roles.text}28`,
                  }}
                >
                  <span
                    className="absolute bottom-2 right-2 h-5 w-5 rounded-full"
                    style={{ backgroundColor: preset.roles.secondary }}
                  />
                  {selected ? (
                    <Check
                      className="absolute left-2 top-2 h-4 w-4"
                      style={{ color: preset.roles.text }}
                    />
                  ) : null}
                </span>
                <span className="mt-1 block truncate text-xs font-semibold text-foreground-heading">
                  {preset.name}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className={`${cardCls} mt-4`}>
        <h2 className="text-lg font-semibold text-foreground-heading">Accent colour</h2>
        <div className="mt-4 grid grid-cols-8 gap-3 sm:grid-cols-12">
          {ACCENTS.map((value) => (
            <button
              key={value}
              type="button"
              aria-label={`Accent ${value}`}
              aria-pressed={draft.secondary.toUpperCase() === value}
              onClick={() => update("secondary", value)}
              className="grid aspect-square place-items-center rounded-full border-2"
              style={{
                backgroundColor: value,
                borderColor: draft.secondary.toUpperCase() === value ? draft.text : "transparent",
              }}
            >
              {draft.secondary.toUpperCase() === value ? (
                <Check
                  className="h-4 w-4"
                  style={{ color: luminance(value) > 0.45 ? "#111214" : "#fff" }}
                />
              ) : null}
            </button>
          ))}
        </div>
      </section>

      <section className={`${cardCls} mt-4`}>
        <h2 className="text-lg font-semibold text-foreground-heading">Custom colour</h2>
        <p className="mt-1 text-sm text-foreground-muted">
          Fine-tune the background, accent, or text colour with a hex value.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {(Object.keys(draft) as Array<keyof ThemeRoles>).map((role) => (
            <button
              key={role}
              type="button"
              onClick={() => setCustomRole(role)}
              className={`${ghostBtnCls} ${customRole === role ? "ring-2 ring-primary/40" : ""}`}
            >
              <span className="h-4 w-4 rounded-full" style={{ backgroundColor: draft[role] }} />
              {role === "primary" ? "Background" : role === "secondary" ? "Accent" : "Text"}
            </button>
          ))}
        </div>
        <div className="mt-3 flex gap-2">
          <input
            className={inputCls}
            value={customValue}
            onChange={(event) => setCustomValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") applyCustomColour();
            }}
            placeholder={draft[customRole]}
            maxLength={7}
            aria-label={`Custom ${customRole} colour`}
          />
          <button type="button" className={primaryBtnCls} onClick={applyCustomColour}>
            Use
          </button>
        </div>
        {error ? (
          <p role="alert" className="mt-2 text-sm text-status-danger">
            {error}
          </p>
        ) : null}
      </section>

      <div className="sticky bottom-4 z-10 mt-5 flex gap-3 rounded-3xl border border-border bg-surface-card/95 p-3 shadow-xl backdrop-blur">
        <button type="button" className={`${ghostBtnCls} flex-1`} onClick={reset}>
          <RotateCcw className="h-4 w-4" />
          Reset
        </button>
        <button
          type="button"
          className={`${primaryBtnCls} flex-[2]`}
          disabled={!changed}
          onClick={save}
        >
          <Save className="h-4 w-4" />
          {changed ? "Save changes" : "Saved"}
        </button>
      </div>
    </main>
  );
}

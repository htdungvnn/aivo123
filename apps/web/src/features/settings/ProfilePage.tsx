import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import type { Identity } from "@aivo/auth-core";
import {
  preferencesSectionSchema,
  preferencesUpdateSchema,
  type PreferencesSection,
} from "../../../../../packages/contracts/src/index.ts";
import {
  AccountScopeChangedError,
  ApiRequestError,
  createMutationAttempt,
  createScopedApiClient,
} from "../../../../../packages/api-client/src/index.ts";
import { accountDataScope } from "../../auth/account-data";
import { apiURL } from "../../auth/client";
import logo from "../../assets/aivo-logo.svg";

const transport = (path: string, init?: RequestInit) =>
  fetch(`${apiURL}${path}`, {
    ...init,
    credentials: "include",
    cache: "no-store",
  });
const request = createScopedApiClient(accountDataScope, transport);
const emptyForm = { locale: "", theme: "", unitSystem: "", timezone: "" };
const inputClass =
  "mt-2 w-full min-w-0 rounded-lg border border-[#5a4136] bg-surface-low px-3.5 py-2.5 text-sm text-foreground disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-peach";
const buttonClass =
  "rounded-lg border border-[#5a4136] px-5 py-2.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50";

function Card({
  title,
  children,
  className = "",
}: {
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`min-w-0 rounded-xl border border-[#5a4136] bg-surface-card p-6 ${className}`}
    >
      <h2 className="mb-5 border-b border-[#5a4136]/60 pb-4 font-display text-xl font-semibold">
        {title}
      </h2>
      {children}
    </section>
  );
}
function Unavailable({ label, reason }: { label: string; reason: string }) {
  return (
    <div className="space-y-1 border-b border-[#5a4136]/40 py-3 last:border-0">
      <button
        type="button"
        disabled
        className="text-left text-sm font-semibold text-muted"
      >
        {label}
      </button>
      <p className="text-sm leading-5 text-muted">{reason}</p>
    </div>
  );
}

/** Stitch Profile layout; only the independently approved Preferences owner is editable. */
export default function ProfilePage({ identity }: { identity: Identity }) {
  const [section, setSection] = useState<PreferencesSection | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [busy, setBusy] = useState(true);
  const [blockedSave, setBlockedSave] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    request(
      "/api/preferences",
      (value) => preferencesSectionSchema.parse(value),
      { signal: controller.signal },
    )
      .then((value) => {
        if (controller.signal.aborted) return;
        setSection(value);
        if (value.status === "available") {
          setForm({
            locale: value.data.locale ?? "",
            theme: value.data.theme ?? "",
            unitSystem: value.data.unitSystem ?? "",
            timezone: value.data.timezone ?? "",
          });
        }
      })
      .catch((failure) => {
        if (
          !controller.signal.aborted &&
          !(failure instanceof AccountScopeChangedError)
        )
          setError("Unable to load preferences. Try again when connected.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setBusy(false);
      });
    return () => controller.abort();
  }, []);

  async function reviewLatest() {
    setBusy(true);
    setError("");
    try {
      const value = await request("/api/preferences", (input) =>
        preferencesSectionSchema.parse(input),
      );
      setSection(value);
      setBlockedSave(false);
      setMessage(
        "Latest preferences loaded. Your input is retained. Review it before saving again.",
      );
    } catch (failure) {
      if (!(failure instanceof AccountScopeChangedError))
        setError(
          "Unable to load latest preferences. Your input has not been sent again.",
        );
    } finally {
      setBusy(false);
    }
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (busy || blockedSave || !section) return;
    const values = Object.fromEntries(
      Object.entries(form).filter(([, value]) => value !== ""),
    );
    const parsed = preferencesUpdateSchema.safeParse({
      ...values,
      expectedVersion:
        section.status === "available" ? section.data.version : 0,
    });
    setMessage("");
    if (!parsed.success) {
      setError(
        "Choose at least one preference. Use a valid locale and a valid named timezone, not a numeric offset.",
      );
      return;
    }
    setBusy(true);
    setError("");
    try {
      const attempt = createMutationAttempt(
        accountDataScope,
        {
          kind: "draft",
          resource: "preferences",
          date: null,
          timezone: form.timezone || "unspecified",
          range: null,
          sourceRevision: section.sourceRevision,
        },
        {
          path: "/api/preferences",
          method: "PATCH",
          body: JSON.stringify(parsed.data),
        },
        transport,
      );
      try {
        const saved = await attempt.execute((value) =>
          preferencesSectionSchema.parse(value),
        );
        setSection(saved);
        setMessage(
          "Preferences saved. Only explicitly selected values were stored. Locale does not enable translations.",
        );
      } catch (failure) {
        if (failure instanceof AccountScopeChangedError) return;
        const state = attempt.read();
        const needsReview =
          state?.status === "conflict" ||
          state?.status === "reconcile_required";
        setBlockedSave(needsReview);
        setError(
          failure instanceof ApiRequestError && failure.status === 409
            ? "Preferences changed elsewhere. Your input is retained; review latest preferences before saving."
            : needsReview
              ? "The save result is uncertain. Review latest preferences before any new save. Your input is retained."
              : "Unable to save preferences. Your input is retained.",
        );
      }
    } catch (failure) {
      setBlockedSave(true);
      setError(
        failure instanceof AccountScopeChangedError
          ? "Your session changed. Wait for sign-in verification before saving."
          : "Unable to start the save. Review latest preferences before trying again.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-svh bg-surface text-foreground">
      <aside
        className={`${menuOpen ? "block" : "hidden"} fixed inset-y-0 left-0 z-30 w-64 border-r border-[#5a4136] bg-surface-card p-4 md:block`}
      >
        <a href="/app">
          <img src={logo} alt="AIVO" width="140" height="40" />
        </a>
        <p className="mt-1 px-2 text-xs text-peach">Health Intelligence</p>
        <nav
          aria-label="Primary navigation"
          className="mt-8 flex flex-col gap-2"
        >
          <a href="/app" className="rounded-lg px-3 py-2.5 text-sm text-peach">
            Dashboard
          </a>
          {["Fitness", "Nutrition", "Wellness", "Goals", "Reports"].map(
            (name) => (
              <button
                key={name}
                type="button"
                disabled
                title="Owner data and policy are not available yet."
                className="rounded-lg px-3 py-2.5 text-left text-sm text-muted"
              >
                {name} — unavailable
              </button>
            ),
          )}
          <a
            href="/app/settings"
            aria-current="page"
            className="rounded-lg bg-[#7b3409] px-3 py-2.5 text-sm font-semibold text-peach"
          >
            Settings
          </a>
        </nav>
        <p className="mt-8 break-all border-t border-[#5a4136] pt-4 text-sm text-peach">
          {identity.user.email}
        </p>
        {menuOpen && (
          <button
            type="button"
            onClick={() => setMenuOpen(false)}
            className={`${buttonClass} mt-4 md:hidden`}
          >
            Close navigation
          </button>
        )}
      </aside>
      <div className="min-w-0 md:pl-64">
        <header className="flex flex-wrap items-center gap-3 border-b border-[#5a4136] px-6 py-4">
          <button
            type="button"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(!menuOpen)}
            className={`${buttonClass} md:hidden`}
          >
            Navigation
          </button>
          <div>
            <h1 className="font-display text-[28px] font-bold leading-9">
              Profile &amp; Settings
            </h1>
            <p className="text-sm text-peach">
              Manage your personal experience.
            </p>
          </div>
        </header>
        <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
          <section className="flex flex-wrap items-center justify-between gap-6 rounded-xl border border-[#5a4136] bg-surface-card p-6">
            <div className="flex min-w-0 items-center gap-5">
              <span
                aria-hidden="true"
                className="grid size-20 shrink-0 place-content-center rounded-full border-2 border-brand/70 bg-[#282a2d] font-display text-3xl"
              >
                {identity.user.email.slice(0, 1).toUpperCase()}
              </span>
              <div className="min-w-0">
                <h2 className="font-display text-xl">
                  {identity.user.displayName || "Your account"}
                </h2>
                <p className="break-all text-sm text-peach">
                  {identity.user.email}
                </p>
                <p className="text-xs text-muted">
                  Subscription unavailable — billing is outside this release.
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled
              title="Account profile editing requires a reviewed owner API."
              className={buttonClass}
            >
              Edit Profile — unavailable
            </button>
          </section>
          <div className="grid gap-6 lg:grid-cols-12">
            <Card title="Personal Information" className="lg:col-span-7">
              <p className="mb-4 text-sm text-muted">
                Health profile editing is unavailable until input policies and
                the owner service are approved. No health values are assumed.
              </p>
              <div className="grid gap-5 sm:grid-cols-2">
                {["Full name", "Date of birth", "Height", "Weight"].map(
                  (label) => (
                    <label key={label} className="text-sm text-peach">
                      {label}
                      <input
                        disabled
                        value=""
                        readOnly
                        placeholder="Unavailable"
                        className={inputClass}
                      />
                    </label>
                  ),
                )}
              </div>
            </Card>
            <Card title="Health Preferences" className="lg:col-span-5">
              {[
                "Primary fitness goal",
                "Activity preferences",
                "Nutrition preferences",
                "Wellness preferences",
              ].map((label) => (
                <Unavailable
                  key={label}
                  label={label}
                  reason="Owner contracts and health policies are not available yet."
                />
              ))}
            </Card>
          </div>
          <div className="grid gap-6 lg:grid-cols-12">
            <Card title="Application Preferences" className="lg:col-span-6">
              {busy && (
                <p role="status" className="mb-4 text-sm text-peach">
                  Loading or saving preferences…
                </p>
              )}
              {section?.status === "no_data" && (
                <p className="mb-4 text-sm text-peach">
                  No preferences saved. Make an explicit selection; nothing is
                  preselected.
                </p>
              )}
              {section?.status === "available" && (
                <details className="mb-4 text-sm text-peach">
                  <summary>
                    Saved version {section.data.version} — review stored values
                  </summary>
                  <dl className="mt-2 space-y-1 break-words">
                    {["locale", "theme", "unitSystem", "timezone"].map(
                      (name) => (
                        <div key={name}>
                          <dt className="inline font-semibold">{name}: </dt>
                          <dd className="inline">
                            {Object.entries(section.data).find(
                              ([key]) => key === name,
                            )?.[1] ?? "Not selected"}
                          </dd>
                        </div>
                      ),
                    )}
                  </dl>
                  <p className="mt-2 text-xs text-muted">
                    Updated {section.updatedAt}. Source revision{" "}
                    {section.sourceRevision}. Partial preferences, not health
                    onboarding.
                  </p>
                </details>
              )}
              <form
                onSubmit={(event) => void save(event)}
                className="space-y-4"
                aria-busy={busy}
              >
                <fieldset
                  disabled={busy || !section}
                  className="grid min-w-0 gap-4 sm:grid-cols-2"
                >
                  <label
                    className="text-sm text-peach"
                    htmlFor="preference-locale"
                  >
                    Locale
                    <input
                      id="preference-locale"
                      autoComplete="off"
                      className={inputClass}
                      value={form.locale}
                      onChange={(event) =>
                        setForm({ ...form, locale: event.target.value })
                      }
                      placeholder="Not selected"
                    />
                  </label>
                  <label
                    className="text-sm text-peach"
                    htmlFor="preference-timezone"
                  >
                    Reporting timezone
                    <input
                      id="preference-timezone"
                      autoComplete="off"
                      className={inputClass}
                      value={form.timezone}
                      onChange={(event) =>
                        setForm({ ...form, timezone: event.target.value })
                      }
                      placeholder="Not selected"
                    />
                  </label>
                  <label
                    className="text-sm text-peach"
                    htmlFor="preference-units"
                  >
                    Measurement units
                    <select
                      id="preference-units"
                      className={inputClass}
                      value={form.unitSystem}
                      onChange={(event) =>
                        setForm({ ...form, unitSystem: event.target.value })
                      }
                    >
                      <option value="">Not selected</option>
                      <option value="metric">Metric</option>
                      <option value="imperial">Imperial</option>
                    </select>
                  </label>
                  <label
                    className="text-sm text-peach"
                    htmlFor="preference-theme"
                  >
                    Theme preference
                    <select
                      id="preference-theme"
                      className={inputClass}
                      value={form.theme}
                      onChange={(event) =>
                        setForm({ ...form, theme: event.target.value })
                      }
                    >
                      <option value="">Not selected</option>
                      <option value="dark">Dark</option>
                      <option value="light">Light</option>
                      <option value="system">System</option>
                    </select>
                  </label>
                </fieldset>
                <p className="text-xs leading-5 text-muted">
                  Blank fields leave saved values unchanged. Locale records your
                  preference; translations are not enabled. Theme selection is
                  saved; this approved preview remains Dark Orange. Canonical
                  health units are never changed.
                </p>
                {error && (
                  <p role="alert" className="text-sm text-[#ffb4ab]">
                    {error}
                  </p>
                )}
                {message && (
                  <p role="status" className="text-sm text-peach">
                    {message}
                  </p>
                )}
                <div className="flex flex-wrap gap-3">
                  <button
                    type="submit"
                    disabled={busy || blockedSave || !section}
                    className={`${buttonClass} bg-brand text-surface`}
                  >
                    Save preferences
                  </button>
                  {(blockedSave || !section) && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void reviewLatest()}
                      className={buttonClass}
                    >
                      Review latest preferences
                    </button>
                  )}
                </div>
              </form>
              <Unavailable
                label="Date format"
                reason="Not included in the approved Preferences contract."
              />
              <Unavailable
                label="Daily Readiness Alerts"
                reason="Reminder schedule and activation are not approved; no notification permission is granted."
              />
              <Unavailable
                label="Weekly Intelligence Digest"
                reason="Email digest delivery is not enabled."
              />
            </Card>
            <Card title="Account Security" className="lg:col-span-6">
              <p className="mb-4 break-all text-sm text-peach">
                {identity.user.email} —{" "}
                {identity.user.emailVerified ? "Verified" : "Not verified"}
              </p>
              <p className="rounded-lg border border-[#5a4136] bg-surface-low p-3.5 text-sm">
                Email codes only. AIVO does not use a password. Use Sign out in
                the account header to end this session.
              </p>
              <Unavailable
                label="Connected login providers"
                reason="Provider linking is not enabled. No connected accounts are assumed."
              />
              <Unavailable
                label="Other active sessions"
                reason="Session listing and remote revocation are not enabled."
              />
            </Card>
          </div>
          <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#ffb4ab]/40 bg-surface-card p-6">
            <div>
              <h2 className="font-display text-xl text-[#ffb4ab]">
                Danger Zone
              </h2>
              <p className="mt-2 max-w-prose text-sm text-muted">
                Account export and deletion remain unavailable until retention,
                recent OTP reauthentication and cleanup policies are approved.
              </p>
            </div>
            <button type="button" disabled className={buttonClass}>
              Delete account — unavailable
            </button>
          </section>
        </main>
      </div>
    </div>
  );
}

import {
  preferencesSectionSchema,
  preferencesUpdateSchema,
  type PreferencesSection,
} from "../../../../../packages/contracts/src/index.ts";
import {
  AccountDataScope,
  AccountScopeChangedError,
  ApiRequestError,
  createMutationAttempt,
  createScopedApiClient,
} from "../../../../../packages/api-client/src/index.ts";
import type {
  AccountScopeToken,
  ApiTransport,
} from "../../../../../packages/api-client/src/index.ts";

/** Publish the pending snapshot synchronously; never wait for GET to show loading. */
export async function loadSettingsPreferences(
  model: SettingsPreferences,
  publish: (state: ReturnType<SettingsPreferences["read"]>) => void,
): Promise<void> {
  const pending = model.load();
  publish(model.read());
  await pending;
  publish(model.read());
}

type FormValues = {
  locale: string;
  theme: string;
  unitSystem: string;
  timezone: string;
};
export class SettingsPreferences {
  #scope: AccountDataScope;
  #token: AccountScopeToken;
  #transport: ApiTransport;
  #form: FormValues = { locale: "", theme: "", unitSystem: "", timezone: "" };
  #section: PreferencesSection | null = null;
  #busy = false;
  #blockedSave = false;
  #error = "";
  #message = "";
  constructor(scope: AccountDataScope, transport: ApiTransport) {
    const token = scope.capture();
    if (!token) throw new AccountScopeChangedError();
    this.#scope = scope;
    this.#token = token;
    this.#transport = transport;
  }
  #assertCurrent() {
    if (!this.#scope.isCurrent(this.#token))
      throw new AccountScopeChangedError();
  }
  read() {
    this.#assertCurrent();
    return {
      form: { ...this.#form },
      section: this.#section,
      busy: this.#busy,
      blockedSave: this.#blockedSave,
      error: this.#error,
      message: this.#message,
    };
  }
  edit(field: keyof FormValues, value: string) {
    this.#assertCurrent();
    if (!this.#busy) this.#form = { ...this.#form, [field]: value };
  }
  async load(preserveDraft = false) {
    this.#assertCurrent();
    if (this.#busy) return;
    this.#busy = true;
    this.#error = "";
    try {
      const request = createScopedApiClient(this.#scope, this.#transport);
      const section = await request("/api/preferences", (value) =>
        preferencesSectionSchema.parse(value),
      );
      this.#assertCurrent();
      this.#section = section;
      if (!preserveDraft)
        this.#form =
          section.status === "available"
            ? {
                locale: section.data.locale ?? "",
                theme: section.data.theme ?? "",
                unitSystem: section.data.unitSystem ?? "",
                timezone: section.data.timezone ?? "",
              }
            : { locale: "", theme: "", unitSystem: "", timezone: "" };
      this.#blockedSave = false;
      this.#message = preserveDraft
        ? "Latest preferences loaded. Review your retained input before saving."
        : "";
    } catch {
      this.#assertCurrent();
      this.#error =
        "Unable to load preferences. Your input is retained. Try again when connected.";
    } finally {
      this.#busy = false;
    }
  }
  async save() {
    this.#assertCurrent();
    if (this.#busy || this.#blockedSave || !this.#section) return;
    this.#message = "";
    const values = Object.fromEntries(
      Object.entries(this.#form).filter(([, value]) => value !== ""),
    );
    const parsed = preferencesUpdateSchema.safeParse({
      ...values,
      expectedVersion:
        this.#section.status === "available" ? this.#section.data.version : 0,
    });
    if (!parsed.success) {
      this.#error =
        "Choose at least one preference, a valid locale and a valid named timezone (not a numeric offset).";
      return;
    }
    this.#busy = true;
    this.#error = "";
    try {
      const attempt = createMutationAttempt(
        this.#scope,
        {
          kind: "draft",
          resource: "preferences",
          date: null,
          timezone: this.#form.timezone || "unspecified",
          range: null,
          sourceRevision: this.#section.sourceRevision,
        },
        {
          path: "/api/preferences",
          method: "PATCH",
          body: JSON.stringify(parsed.data),
        },
        this.#transport,
      );
      try {
        this.#section = await attempt.execute((value) =>
          preferencesSectionSchema.parse(value),
        );
        this.#assertCurrent();
        this.#message = "Preferences saved. No unselected defaults were added.";
      } catch (error) {
        this.#assertCurrent();
        const state = attempt.read();
        this.#blockedSave =
          state?.status === "conflict" ||
          state?.status === "reconcile_required";
        this.#error =
          error instanceof ApiRequestError && error.status === 409
            ? "Preferences changed elsewhere. Review latest preferences; your input is retained."
            : this.#blockedSave
              ? "The save result is uncertain. Review latest preferences before a new save."
              : "Unable to save preferences. Your input is retained.";
      }
    } finally {
      this.#busy = false;
    }
  }
}

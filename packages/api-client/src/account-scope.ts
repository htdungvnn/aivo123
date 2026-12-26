import { createApiClient } from "./request.ts";
import type { ApiTransport, ResponseParser } from "./request.ts";

export type AccountScopeToken = Readonly<{ userId: string }>;
export type AccountDataKey = Readonly<{
  kind: "read" | "draft";
  resource: string;
  date: string | null;
  timezone: string;
  range: string | null;
  sourceRevision: string | null;
}>;

function serializeKey(key: AccountDataKey): string {
  return JSON.stringify([key.kind, key.resource, key.date, key.timezone, key.range, key.sourceRevision]);
}

/** A per-client memory boundary; callers must renew it on every authenticated session change. */
export class AccountDataScope {
  #current: AccountScopeToken | null = null;
  #values = new Map<string, unknown>();

  beginSession(userId: string): AccountScopeToken {
    if (!userId) throw new TypeError("An authenticated user ID is required.");
    this.clear();
    this.#current = Object.freeze({ userId });
    return this.#current;
  }

  clear(): void {
    this.#current = null;
    this.#values.clear();
  }

  capture(): AccountScopeToken | null {
    return this.#current;
  }

  isCurrent(token: AccountScopeToken): boolean {
    return this.#current === token;
  }

  accept(token: AccountScopeToken, key: AccountDataKey, value: unknown): boolean {
    if (!this.isCurrent(token)) return false;
    this.#values.set(serializeKey(key), value);
    return true;
  }

  peek(key: AccountDataKey): unknown {
    return this.#current ? this.#values.get(serializeKey(key)) : undefined;
  }
}

export class AccountScopeChangedError extends Error {
  constructor() {
    super("The account session changed. Discard this request result.");
    this.name = "AccountScopeChangedError";
  }
}

/** Rejects stale successes/errors without replaying a request or altering auth transport. */
export function createScopedApiClient(scope: AccountDataScope, transport: ApiTransport) {
  const request = createApiClient(transport);
  return async function scopedRequest<T>(path: string, parse: ResponseParser<T>, init?: RequestInit): Promise<T> {
    const token = scope.capture();
    if (!token) throw new AccountScopeChangedError();
    try {
      const value = await request(path, (input) => {
        if (!scope.isCurrent(token)) throw new AccountScopeChangedError();
        return parse(input);
      }, init);
      if (!scope.isCurrent(token)) throw new AccountScopeChangedError();
      return value;
    } catch (error) {
      if (!scope.isCurrent(token)) throw new AccountScopeChangedError();
      throw error;
    }
  };
}

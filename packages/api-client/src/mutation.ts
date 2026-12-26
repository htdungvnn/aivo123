import {
  AccountDataScope,
  AccountScopeChangedError,
  createScopedApiClient,
} from "./account-scope.ts";
import type { AccountDataKey } from "./account-scope.ts";
import { ApiRequestError } from "./request.ts";
import type { ApiTransport, ResponseParser } from "./request.ts";

export type MutationIntent = Readonly<{
  path: string;
  method: "POST" | "PATCH" | "PUT" | "DELETE";
  body: string;
  idempotencyKey?: string;
}>;
export type MutationAttemptState = Readonly<{
  status:
    | "ready"
    | "pending"
    | "succeeded"
    | "conflict"
    | "rejected"
    | "reconcile_required";
  intent: MutationIntent;
}>;

export class MutationAlreadyAttemptedError extends Error {
  constructor() {
    super(
      "Review or reconcile the original mutation before creating another attempt.",
    );
    this.name = "MutationAlreadyAttemptedError";
  }
}

/** Memory-only intent retention. This is not a retry queue or proof of owner reconciliation. */
export function createMutationAttempt(
  scope: AccountDataScope,
  key: AccountDataKey,
  intent: MutationIntent,
  transport: ApiTransport,
) {
  const token = scope.capture();
  if (!token) throw new AccountScopeChangedError();
  if (key.kind !== "draft")
    throw new TypeError("Mutation intent requires a draft key.");
  const savedIntent = Object.freeze({ ...intent });
  const request = createScopedApiClient(scope, transport);
  let attempted = false;
  let state: MutationAttemptState = Object.freeze({
    status: "ready",
    intent: savedIntent,
  });
  scope.accept(token, key, state);
  const write = (status: MutationAttemptState["status"]) => {
    if (!scope.isCurrent(token) || scope.peek(key) !== state) return;
    state = Object.freeze({ status, intent: savedIntent });
    scope.accept(token, key, state);
  };
  return {
    read(): MutationAttemptState | undefined {
      return scope.isCurrent(token) && scope.peek(key) === state
        ? state
        : undefined;
    },
    async execute<T>(
      parse: ResponseParser<T>,
      signal?: AbortSignal,
    ): Promise<T> {
      if (!scope.isCurrent(token)) throw new AccountScopeChangedError();
      if (attempted || scope.peek(key) !== state)
        throw new MutationAlreadyAttemptedError();
      attempted = true;
      write("pending");
      try {
        const result = await request(savedIntent.path, parse, {
          method: savedIntent.method,
          headers: {
            "Content-Type": "application/json",
            ...(savedIntent.idempotencyKey
              ? { "Idempotency-Key": savedIntent.idempotencyKey }
              : {}),
          },
          body: savedIntent.body,
          signal,
        });
        write("succeeded");
        return result;
      } catch (error) {
        if (!scope.isCurrent(token)) throw new AccountScopeChangedError();
        // A missing/invalid ACK or a server error may follow an already committed write.
        const status =
          error instanceof ApiRequestError &&
          error.code !== "INVALID_RESPONSE" &&
          error.status < 500
            ? error.status === 409
              ? "conflict"
              : "rejected"
            : "reconcile_required";
        write(status);
        throw error;
      }
    },
  };
}

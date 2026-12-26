import { AccountDataScope } from "../../../../packages/api-client/src/index.ts";

/** Health reads/drafts stay memory-only; SecureStore remains credential-only. */
export const accountDataScope = new AccountDataScope();

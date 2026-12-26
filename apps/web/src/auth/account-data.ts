import { AccountDataScope } from "../../../../packages/api-client/src/index.ts";

/** Only verified identity may begin this memory-only scope; auth transitions purge it. */
export const accountDataScope = new AccountDataScope();

import assert from "node:assert/strict";
import { validateDeployment } from "./validate-deployment.mjs";
import { checkPublicHttp } from "./smoke-http.mjs";

assert.deepEqual(
  validateDeployment(process.env),
  [],
  "Production deployment configuration is invalid.",
);
const origin = new URL(process.env.BETTER_AUTH_URL).origin;
await checkPublicHttp(origin);
console.log(
  "Public app and first-party API smoke checks passed. No OTP email was sent.",
);

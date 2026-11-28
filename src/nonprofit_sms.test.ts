import assert from "node:assert/strict";
import { buildSmsDecision, reminderRequest } from "./nonprofit_sms.ts";

const request = reminderRequest.parse({
  campaignId: "receipt-42",
  kind: "donor_receipt",
  recipients: [
    { phone: "+15550001", name: "Lee", optedOut: true },
    { phone: "+15550002", name: "Ari", optedOut: false }
  ],
  message: "Thanks {name} for supporting the pantry."
});
const decision = buildSmsDecision(request);
assert.deepEqual(decision.suppressed, ["+15550001"]);
assert.deepEqual(decision.messages, [{ to: "+15550002", body: "Thanks Ari for supporting the pantry." }]);
console.log("suppression decision passed");

import { sendNonprofitSms } from "./nonprofit_sms.ts";

const recipient = process.env.DEMO_PHONE;
if (!recipient) throw new Error("DEMO_PHONE is required");

const result = await sendNonprofitSms({
  campaignId: "spring-food-drive",
  kind: "volunteer_reminder",
  recipients: [{ phone: recipient, name: "Sam", optedOut: false }],
  message: "Hi {name}, your food-drive shift starts Saturday at 9am. Reply STOP to opt out."
});
console.log(JSON.stringify({ campaignId: result.campaignId, sent: result.sent, suppressed: result.suppressed }, null, 2));

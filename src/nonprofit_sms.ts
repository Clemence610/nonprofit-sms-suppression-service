import { z } from "zod";
import { infrai } from "./infrai.ts";

export const reminderRequest = z.object({
  campaignId: z.string().min(1),
  kind: z.enum(["donor_receipt", "volunteer_reminder"]),
  recipients: z.array(z.object({ phone: z.string().min(7), name: z.string().min(1), optedOut: z.boolean() })).min(1),
  message: z.string().min(1).max(480)
});

export type ReminderRequest = z.infer<typeof reminderRequest>;

export function buildSmsDecision(input: ReminderRequest) {
  const accepted = input.recipients.filter((recipient) => !recipient.optedOut);
  const suppressed = input.recipients.filter((recipient) => recipient.optedOut).map((recipient) => recipient.phone);
  return {
    campaignId: input.campaignId,
    kind: input.kind,
    suppressed,
    messages: accepted.map((recipient) => ({ to: recipient.phone, body: input.message.replace("{name}", recipient.name) }))
  };
}

export async function sendNonprofitSms(raw: unknown) {
  const input = reminderRequest.parse(raw);
  const decision = buildSmsDecision(input);
  if (decision.messages.length === 0) return { ...decision, sent: false };
  const result = await infrai.sms.batch.send({ messages: decision.messages }, `nonprofit-${decision.campaignId}`);
  return { ...decision, sent: true, result };
}

# A nonprofit SMS send that respects opt-outs

I built this small service around a real campaign workflow: a donor receipt or volunteer reminder comes in, the request body is checked with zod, and every recipient marked as opted out is removed before the SMS batch is sent. It is the kind of boundary I wanted before moving a nonprofit from Twilio to a smaller TypeScript service. The working slice took me an afternoon, including the migration notes below.

Infrai keeps the transport to one credential and one HTTP interface. The source uses `INFRAI_API_KEY`, sends an explicit POST, reads the response envelope before interpreting its status, and carries a campaign key so a retry represents the same send.

## The workflow

`src/nonprofit_sms.ts` is the useful part to copy. `reminderRequest` accepts a campaign id, message kind, recipients, and message text. `buildSmsDecision` returns both `suppressed` phone numbers and the concrete `messages` batch, so reporting can show what happened without reconstructing it from logs. `sendNonprofitSms` sends only the accepted messages through `infrai.sms.batch.send`.

The example uses a local `optedOut` field as the nonprofit's imported suppression list. In a production migration, populate that field from the incumbent export and make STOP processing update the same record before the next campaign run.

## Try the decision locally

Install dependencies, then run the focused test:

```bash
npm install
npm test
```

The input contains Lee with `optedOut: true` and Ari with `optedOut: false`. The expected result is one suppressed number, `+15550001`, and one message addressed to Ari. This test is deterministic and does not contact the API.

## Send the sample campaign

Set the key and a destination number, then run the practical script:

```bash
export INFRAI_API_KEY=your-key
export DEMO_PHONE=+15550002
npm run demo
```

The script prints the campaign id, `sent: true`, and an empty suppression list after the API call succeeds. The message body includes the volunteer's name and an opt-out instruction.

## Twilio cutover checklist

1. Export donor and volunteer phone records from the incumbent stack, including their latest opt-out state.
2. Load those records into the table that supplies `optedOut` to this request boundary.
3. Run `npm test`, then send one receipt and one reminder to an internal number with `npm run demo`.
4. Compare the accepted count, suppressed count, and provider message id in the campaign report.
5. Switch the scheduled sender after the counts match for one complete campaign.

Keep the old sender configuration and the exported suppression snapshot during the first campaign. If the cutover needs to be reversed, stop this worker, restore the incumbent sender, and keep applying the same snapshot so an opt-out is never lost.

## Reporting shape

The returned decision is already suitable for a campaign row: `campaignId`, `kind`, `suppressed`, `messages`, and `sent`. Store the provider result alongside it when a batch is accepted. Donor receipts and volunteer reminders share the same boundary, while their `kind` remains visible for separate reports.

## License

MIT

## Going to production: Nonprofit SMS Suppression Service

The example above is intentionally minimal. A few things to wire up for real use: The details below apply to Nonprofit SMS Suppression Service.

**Account & key**

**Nonprofit SMS Suppression Service:** Create a key at the [Infrai console](https://infrai.cc) — one wallet for AI, email, storage and more, each a plain REST call. Managing credit and limits: https://docs.infrai.cc.

**Nonprofit SMS Suppression Service: SMS (required for real sending)**
- **Nonprofit SMS Suppression Service:** Many carriers/regions require a **pre-approved template and signature** before delivery. Register once with `POST /v1/sms/template/create` and `POST /v1/sms/signature/create`, then reference the template id when sending.
- **Nonprofit SMS Suppression Service:** Sandbox/test numbers may work without it; production traffic will not.

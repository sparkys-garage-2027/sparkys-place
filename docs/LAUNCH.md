# Launch and operations

## Production

[The selected Vercel project](https://vercel.com/sparkys1/sparkys-place) and [Netlify mirror](https://app.netlify.com/projects/sparkys-place) track `main` in `sparkys-garage-2027/sparkys-place`. The public address is [sparkys-place.com](https://sparkys-place.com/) since December 16, 2026. `www` redirects there with 308. The service address [sparkys-place.vercel.app](https://sparkys-place.vercel.app/) stays active. Retain the Netlify team’s existing access policy. The critical visitor and staff paths on Vercel run independently of Netlify. Always check the deployed commit and project before changing settings.

Use the repository root, `npm ci`, `npm run build` and output directory `dist`. Vercel packages `generated/schedule.html` with the live meeting list function. Uploading only the static directory omits the live calendar, staff authentication and form delivery.

**Keep the service address permanently.** Share the public calendar at `https://sparkys-place.com/events/list/`. Subscriptions use `webcal://sparkys-place.vercel.app/events/calendar.ics` and its [HTTPS feed](https://sparkys-place.vercel.app/events/calendar.ics). Exported event and flyer links, [staff sign-in](https://sparkys-place.vercel.app/admin/), alerts and the Netlify relay also depend on the alias in `src/lib/hosting.ts`. Keep it serving directly and excluded from search. A blanket redirect or project rename can break those clients. Keep staff on one host for their sessions. Even if new subscriptions move, existing ones still need that feed and stable event IDs.

### Hosting ownership

Keep the current registrar and DNS provider. [Direct DNS](https://vercel.com/docs/security/reverse-proxy) works without a new proxy. Before scheduling the switch, the site manager and owner complete this private checklist.

- [ ] Record the plan, eligibility and approved cost. [Vercel’s terms, section 4](https://vercel.com/legal/terms) limit Hobby to personal or non-commercial use. Confirm eligibility for this professionally managed nonprofit and its fundraising with Vercel or obtain approval for [Pro](https://vercel.com/docs/plans/pro-plan). Nonprofit status alone establishes no exemption.
- [ ] Record current allowances and usage for functions, traffic and [Blob operations, storage and transfers](https://vercel.com/docs/vercel-blob/usage-and-pricing). Check [usage notifications](https://vercel.com/docs/notifications) and confirm the owner receives alerts. On Pro, an owner or billing administrator can set an approved [spending budget](https://vercel.com/docs/spend-management) and email thresholds. Alerts alone allow overages. Automatic pausing can take the site offline and needs separate approval.
- [ ] Review [provider rate limits](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting) for contact and sign-in requests. Account for shared connections and the mirror. Keep public calendar reads and staff edits working. Record who responds to an alert and how to reverse any rule.

### Production configuration

| Name | Purpose |
| --- | --- |
| `BLOB_READ_WRITE_TOKEN` | Private Blob store for this project. Scope it to production. |
| `SPARKYS_SECRET` | Random 32-byte value encoded as 64 hexadecimal characters. Used to protect the staff record, inbox and sessions. Keep a protected recovery copy under client control. Losing this key makes existing encrypted records unreadable. |
| `SPARKYS_SETUP_HASH` | SHA-256 hex digest of the privately delivered setup code. The first successful setup consumes the code by creating the owner account. |
| `PUBLIC_SITE_URL` | Public HTTPS origin for canonical, social and structured metadata, sitemap and robots. Defaults to the Vercel address. Operational links remain on the verified service. |
| `PUBLIC_ARENA_REFERRAL_URL` | Optional partner-issued HTTPS referral URL. Leave unset while waiting for Arena. |
| `RESEND_API_KEY` and `CONTACT_FROM` | Optional Resend credential and verified sender for staff email alerts. The inbox works without them. |

In the selected project, verify each secret and the private store connection are scoped to Production only. Check preview, development and branch overrides by name without revealing values. Keep credentials out of Git, screenshots, logs and tickets. Enable multifactor authentication and review who can deploy or change access.

### Data and access

The site manager completes initial setup and tests the calendar, inbox and export. Follow the [private handoff](STAFF.md#hand-over-the-workspace). The owner changes the password on their own phone, signs out, signs back in and opens Calendar and Inbox. Rehearse canceling and restoring one date on synthetic data in isolation. Never cancel a real meeting for testing. Passwords use salted scrypt. Sign-out revokes one eight-hour session. A password change revokes all sessions and signs the current browser back in.

The private store holds `series/` meeting records, `flyers/` content-addressed files, an encrypted `staff/owner.bin` and encrypted `messages/` objects with a 30-day expiry. Record revisions protect newer edits. Flyers must be suitable for unrestricted public access. Unpublishing removes the listing. It does not invalidate a shared flyer URL. For urgent removal, remove the affected references and Blob and account for up to one hour of cached copies.

**Private recovery card.** The owner keeps the following record outside the repository. Record names and dates privately, never key values.

- [ ] Designate the backup custodian and alternate. Confirm access to the nonprofit’s encrypted backup location and separate recovery vault. Verify a recoverable copy of `SPARKYS_SECRET` exists there before relying on the encrypted owner record. Do not rotate it to test access.
- [ ] After edits, use **Calendar → Download calendar data**. Keep the dated JSON, including hidden series and exceptions, with the release SHA and uploaded flyers named by their exact hash and extension. Before major changes and at least quarterly, back up `series/`, `flyers/` and `staff/owner.bin` via authenticated private storage. Exclude inbox messages from routine backups. Respect deletions and the original 30-day expiry in any recovery copy.
- [ ] Record the last successful rehearsal and next due date. At handoff, annually and before changing providers, run `node --import tsx --test tests/restore.test.ts` on synthetic data. From the matching release, run `npm run check:backup -- /private/sparkys-calendar-YYYY-MM-DD.json /private/flyers` with the actual private paths. This checks calendar data, flyer hashes and the feed in memory. It cannot restore production or prove access to the owner record.
- [ ] A maintainer handles real recovery manually in a separate private store. Reconcile newer changes, check hidden dates, exceptions, rooms, flyers and the feed, then obtain approval to switch. Preserve the original store and key. Immediately change the staff password after restoring credentials to invalidate old sessions.

**If a file needs repair**, the authenticated calendar identifies each affected filename. Keep the original bytes in private storage. Other valid meetings remain available. A damaged file cannot fall back to a built-in schedule or be overwritten by an ordinary edit. The server refuses incomplete downloads. Restore the affected file from the last verified copy in isolation first, review concurrent edits, then have the custodian authorize a revision-checked repair. Reopen Calendar, verify published and hidden dates, and export again. A provider outage or a missing listed file is a separate read failure. Check availability before any recovery action.

The previous combined NA record is read-only. An existing independent weekday record always wins. Unsaved children preserve staff overrides and cancellations for their weekday. Old combined links and subscription identifiers still work. Staff with a combined edit open must load the new calendar and reapply that edit to the intended meeting.

For lost staff access, a verified project owner can rotate the setup code digest, deploy the new production configuration, preserve the old encrypted owner object in secure recovery storage, and remove only that owner object. Complete first setup again immediately with a fresh code. Do not change the encryption key or delete meetings and messages.

### Contact and referrals

The contact form delivers general inquiries to the private staff inbox. Assign a daily inbox check, including when alerts fail. Optional alerts to the public Sparky’s Place email address contain a sign-in link and no visitor details. In-app throttling is best effort per function instance.

#### Optional Resend alerts

Schedule sender setup separately after web cutover. All three sender names below were absent from public DNS on December 15, 2026. Confirm current values with the nonprofit’s authorized Resend team and review [sending quotas](https://resend.com/docs/knowledge-base/account-quotas-and-limits). The staff inbox works independently.

1. Use the existing Sparky’s Place sender `alerts.sparkys-place.com`. Leave receiving, click and open tracking off. Check [GoDaddy Delegate Access](https://account.godaddy.com/access) for the account that manages this exact domain. Request **Domains Only** if needed and have the owner grant management access just to `sparkys-place.com`. Match Resend's current manual instructions to the zone before saving. The December setup shows one TXT at `resend._domainkey.alerts` (copy its public DKIM value directly from Resend) and two CNAMEs, `rsend.alerts` to `rsend.forge.rmta.net` and `send.alerts` to `send.forge.rmta.net`. GoDaddy appends the domain. Do not add extra MX or SPF records, enable receiving, overwrite conflicts or change existing mail, verification, nameservers or web records.
2. Once verified, create a sending-only key restricted to that domain. Enter it as a sensitive production variable in the selected Vercel project. Set `CONTACT_FROM` to `Sparky's Place <notifications@alerts.sparkys-place.com>`. Retain the key only in the protected provider and password manager.
3. Redeploy only the newest verified production commit after coordinating with the merge captain. Check the alert indicator after sign-in. It confirms configuration only. With authorization, submit one synthetic inquiry, verify it in the staff inbox, and check both the provider status and actual receipt. Never include personal data in test records or logs.
4. To disable alerts, remove the two dedicated variables, redeploy current main and revoke only the dedicated key. Check the inbox independently.

#### Arena

Use [Arena’s local office](https://www.arenastaffing.net/locations) for instructions. Its [general application](https://arena.talent-trekker.com/talent-trekker/registration) cannot establish automatic credit. Obtain written confirmation of who qualifies, the $1 hourly contribution, its classification, reporting period and aggregate hours. Test the partner-issued link with Arena’s authorization and verify credit. Only then pin that exact non-secret HTTPS address in `arena.approvedReferral` in `src/lib/arena.ts` and set the matching production `PUBLIC_ARENA_REFERRAL_URL`. A mismatch stops the build. Do not guess tracking parameters. Rebuild and check the displayed destination. Remove the variable and rebuild to restore the phone route.

For a future email referral form, first obtain an approved Arena destination and retention window. Update the privacy notice. Ask only for a name and one contact method. Require an unchecked consent box naming Arena and explaining that Sparky’s Place will receive a copy. Keep medical, recovery, employment and identity documents out of the referral. Confirm and then delete the copy under the agreed policy. No application data is collected on this site today.

### Netlify

The published Netlify URL was locked to an older revision during the December review. Verify the selected published revision before sharing that address. Do not unlock or publish an older build during a Vercel rollout. The default production adapter mirrors public calendar dates, flyer downloads, subscriptions and contact submissions. It never forwards staff credentials or exposes private reads. Staff use Vercel. Non-production builds are read-only. A separate optional standalone deployment requires `SPARKYS_NETLIFY_STANDALONE=1`, Netlify Blobs, invitation-only Identity with the `calendar-editor` role, and Forms enabled. Migrate records, adapt the privacy notice and establish the Forms retention policy before such a switch.

## Domain cutover

**Status, December 16, 2026.** DNS now points to Vercel. `@` has one A record, `216.198.79.1`, and `www` is a CNAME to the project target. `PUBLIC_SITE_URL` is `https://sparkys-place.com`. Resend alerts send from `alerts.sparkys-place.com`, and one test alert was delivered. Mail, verification and nameserver records were left unchanged. The steps below remain for reference and rollback.

Use **`https://sparkys-place.com`** with a permanent redirect from `www`, pending owner approval. If the owner selects `www`, reverse the redirect and substitute that origin throughout. Prefer a staffed Thursday morning Pacific time. Privately record owner approval of the address, costs, switch time, rollback decision deadline and exact old-host shutdown date (14–30 days later). Confirm the old site, certificates and account access will remain available through that date. Postpone if any prerequisite fails.

### Before the window

1. The owner verifies recovery access to the registrar, DNS, mail, WordPress and its host, GitHub, Vercel, private storage and donation account. Complete the hosting and staff checks above. Confirm [meeting details](AUDIT.md), Arena wording and directions. Secure a restorable offline WordPress backup including the database and media. Keep inquiries private.
2. Export the full zone. Record each current web value and TTL, its proposed replacement from **Vercel → Project → Settings → Domains** and its reversal. Compare the [nameservers](https://dns.google/resolve?name=sparkys-place.com&type=NS) with the registrar. Use this December 15, 2026 [public DNS snapshot](https://dns.google/resolve?name=sparkys-place.com&type=A) for comparison and the fresh zone for rollback.

| GoDaddy record | Observed value | Planned action after approval |
| --- | --- | --- |
| `@` A | `141.193.213.10` and `141.193.213.11`, TTL 600 s | Replace both old values with the project’s exact recommended A record set. |
| `@` AAAA | None | Leave absent. Resolve unexpected IPv6 routing before proceeding. |
| [`www` CNAME](https://dns.google/resolve?name=www.sparkys-place.com&type=CNAME) | `sparkys-place.com.`, TTL 3600 s | This follows the apex. Retain if Vercel accepts it. Otherwise replace just this CNAME with the exact project target for `www`. |

3. Verify the nonprofit’s [Search Console Domain property](https://support.google.com/webmasters/answer/9008080) for `sparkys-place.com`. If needed, add its unique TXT alongside existing records and retain it. [Attach both hosts](https://vercel.com/docs/domains/set-up-custom-domain) to the selected production project without changing web routing. Verify ownership as requested. Set `www` to redirect to the apex with 308. Keep the Vercel alias serving directly.
4. Confirm valid certificates for **both** hosts. If needed, [pre-generate them](https://vercel.com/docs/domains/pre-generating-ssl-certs) with Vercel’s temporary TXT challenges, preserving other values at the same names. Wait for verification and issuance. Test against the project’s IPv4 address with normal TLS validation. Expect the new homepage (200) and a 308 to `https://sparkys-place.com/contact/?source=launch`. Stop on an unexpected certificate, redirect or site.

```sh
# Set PROJECT_IP to the IPv4 address shown for this project.
curl -sS -i --resolve "sparkys-place.com:443:${PROJECT_IP:?}" https://sparkys-place.com/
curl -sS -I --resolve "www.sparkys-place.com:443:${PROJECT_IP:?}" 'https://www.sparkys-place.com/contact/?source=launch'
```

### One coordinated window

1. **Freeze `main`** and unrelated deploys before starting. Record the tested main SHA, current and fallback deployment IDs, previous `PUBLIC_SITE_URL`, and zone/export times. Repeat the access, DNS and certificate checks above. Reconcile both calendars and inboxes since export. The owner checks Zeffy on a phone, including setting the optional tip to zero, without completing a payment.
2. Build the frozen revision locally with `npm ci` and `VERCEL_ENV=production PUBLIC_SITE_URL=https://sparkys-place.com npm run build`. Only now set that origin in Vercel Production, redeploy the frozen revision and confirm the SHA. Run these public checks against the alias. Verify canonical metadata, alias exclusion from search, a subscription and a flyer. Proceed directly to DNS once verified.

```sh
PUBLIC_SITE_URL=https://sparkys-place.com CHECK_ORIGIN=https://sparkys-place.vercel.app npm run check:live
PUBLIC_SITE_URL=https://sparkys-place.com CHECK_ORIGIN=https://sparkys-place.vercel.app npm run check:routes
```

3. With owner approval, change only the agreed web records in the table. Preserve nameservers, MX, SPF, DKIM, DMARC, verification and unrelated records. Compare authoritative answers and two independent public resolvers for each host. Recheck at 15 minutes and through the previous TTLs. Cached answers can persist. Verify valid HTTPS and the same redirect without `--resolve`. Compare the mail records with the saved zone. Have the owner confirm receipt of an authorized external test email.
4. Run both checks on the official host and repeat the alias checks. Verify the eight original calendar links (`ical=1` and `outlook-ical=1` on `/`, `/events/`, `/events/list/` and `/events/month/`), dated archives and the live list.

```sh
PUBLIC_SITE_URL=https://sparkys-place.com CHECK_ORIGIN=https://sparkys-place.com npm run check:live
PUBLIC_SITE_URL=https://sparkys-place.com CHECK_ORIGIN=https://sparkys-place.com npm run check:routes
```

5. On a phone check all four evenings, Monday in Suite 10-E, directions, print, tap-to-call, a flyer and private sign-in. With authorization, confirm one synthetic inquiry reaches the inbox, then delete it. In Search Console test the live URLs `/`, `/events/list/` and `/contact/` for indexing permission. Submit the official `/sitemap.xml` and follow [search checks](SEARCH.md).

### Rollback and follow-up

- **Stop on failure.** Before DNS moves, restore the prior metadata configuration and working deployment if the checks fail or the window slips. For a release defect use [Instant Rollback](https://vercel.com/docs/deployments/rollback-production-deployment) on the same project and verify the active deployment. Hobby allows only the immediately previous production deployment. Correct the project configuration separately before rebuilding.
- **After DNS moves**, roll back for broken TLS, misrouting, unavailable meetings or submissions, or unresolved failures at the agreed deadline. Restore only changed web records and TTLs from the saved zone. Keep both hosts active during cache expiry. Restore the prior Vercel configuration, verify the old site, mail and service alias, then reconcile edits and inquiries from both platforms without duplicates. Keep all live data.
- **Days 1–14.** Check errors, 404s, subscriptions, inboxes and storage daily. Review usage and alerts with the owner on days 1, 7 and 14. Lift the freeze after a stable first day and rebuild pending changes from current main. On the recorded shutdown date, reconcile once more, confirm recovery and obtain owner sign-off before retiring old hosting and Elementor access. Extend the overlap if needed. DNS rollback ends when the old host closes.

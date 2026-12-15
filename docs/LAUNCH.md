# Launch and operations

## Production

[The selected Vercel project](https://vercel.com/sparkys1/sparkys-place) and [Netlify mirror](https://app.netlify.com/projects/sparkys-place) track `main` in `sparkys-garage-2027/sparkys-place`. The public address is [sparkys-place.vercel.app](https://sparkys-place.vercel.app/). Retain the Netlify team’s existing access policy. The critical visitor and staff paths on Vercel run independently of Netlify. Always check the deployed commit and project before changing settings.

Use the repository root, `npm ci`, `npm run build` and output directory `dist`. Vercel also deploys the Node API and the HTML meeting list. The build packages `generated/schedule.html` with the server function after verifying the output. The list reads only published dates and requires no JavaScript. Check both `/events/list/` and `/events/calendar.ics` after platform changes. Uploading only the static directory omits the live calendar service, staff authentication and form delivery. The service host and Vercel project ID live in `src/lib/hosting.ts`. The public search address is in `src/data/site.ts`. Keep the service alias working directly, including after cutover. Staff sign-in links, calendar subscriptions, exported dates, flyer URLs in downloads and the Netlify relay rely on it. Keep sessions on the same staff host. Changing hosting projects needs a separate migration.

### Hosting ownership

The [domain registry](https://rdap.verisign.com/com/v1/domain/sparkys-place.com) and [nameservers](https://dns.google/resolve?name=sparkys-place.com&type=NS) pointed to GoDaddy on December 15. The site can run on Vercel with the current registrar and DNS. No separate paid proxy is required. [Vercel recommends direct DNS](https://vercel.com/docs/security/reverse-proxy). Review [Vercel’s agreement](https://vercel.com/legal/terms) before client cutover. A paid client engagement may require [Pro](https://vercel.com/docs/plans/pro-plan) even with modest traffic. Confirm eligibility with the provider before relying on Hobby. Plan choice and billing require owner approval.

### Production configuration

| Name | Purpose |
| --- | --- |
| `BLOB_READ_WRITE_TOKEN` | Private Blob store for this project. Scope it to production. |
| `SPARKYS_SECRET` | Random 32-byte value encoded as 64 hexadecimal characters. Used to protect the staff record, inbox and sessions. Keep a protected recovery copy under client control. Losing this key makes existing encrypted records unreadable. |
| `SPARKYS_SETUP_HASH` | SHA-256 hex digest of the privately delivered setup code. The first successful setup consumes the code by creating the owner account. |
| `PUBLIC_SITE_URL` | Public HTTPS origin for canonical, social and structured metadata, sitemap and robots. Defaults to the Vercel address. Operational links remain on the verified service. |
| `PUBLIC_ARENA_REFERRAL_URL` | Optional partner-issued HTTPS referral URL. Leave unset while waiting for Arena. |
| `RESEND_API_KEY` and `CONTACT_FROM` | Optional Resend credential and verified sender for staff email alerts. The inbox works without them. |

Keep secrets server-side and production-only. Never paste them into issues, logs, screenshots or preview builds. Enable multifactor authentication on the owning GitHub, registrar and hosting accounts. Limit hosting access to trusted maintainers. Check provider usage limits as traffic grows.

### Data and access

A single site manager creates the staff account once. Follow the [staff handoff](STAFF.md) after testing. Passwords use salted scrypt. Random eight-hour browser sessions are stored as hashes in the encrypted owner record. A successful sign-out revokes that browser. Changing the password revokes all existing sessions and signs in the current browser again. Existing passwords survive the session update. Staff already signed in may need to sign in again. Do not distribute the owner account to volunteers. Use separate user roles before expanding access.

The private store holds `series/` meeting records, `flyers/` content-addressed files, an encrypted `staff/owner.bin` and encrypted `messages/` objects with a 30-day expiry. Record revisions protect newer edits. Flyers must be suitable for unrestricted public access. Unpublishing removes the listing. It does not invalidate a shared flyer URL. For urgent removal, remove the affected references and Blob and account for up to one hour of cached copies.

Use **Calendar → Download calendar data** to export a dated JSON snapshot of series and exceptions. Keep it private. The data includes unpublished dates and links. Retain flyer files separately. Back up series and flyer objects through the authenticated provider to client-controlled storage before changing stores. Preserve the encrypted owner record with a protected, separately managed key. Keep the message retention limit when handling backups. Git history covers code and the original event archive only. Rehearse restoration in isolated private storage. Avoid restoring expired inquiries.

Before major changes and at least quarterly, keep a private dated export with the matching release and original flyer files. Rehearse recovery annually and before changing providers. Run `npm run check:backup -- /private/sparkys-calendar-YYYY-MM-DD.json /private/flyers` from the repository root. Supply the exact uploaded filenames from each flyer URL, including the hash and extension. The command validates the export, checks the uploaded files against their hashes, loads a temporary in-memory store and checks the public list and calendar feed. Nothing is written to production. It also rehearses the transition from the original two-day NA record to independent series. For a real recovery, restore to a separate private store first, review all rooms, unpublished items and exceptions, compare with the latest live changes, then coordinate the switch. Preserve the encryption key and rotate the staff password immediately after a credential restore.

The previous combined NA record is read-only. An existing independent weekday record always wins. Unsaved children preserve staff overrides and cancellations for their weekday. Old combined links and subscription identifiers still work. Staff with a combined edit open must load the new calendar and reapply that edit to the intended meeting.

For lost staff access, a verified project owner can rotate the setup code digest, deploy the new production configuration, preserve the old encrypted owner object in secure recovery storage, and remove only that owner object. Complete first setup again immediately with a fresh code. Do not change the encryption key or delete meetings and messages.

### Contact and referrals

The contact form delivers to the staff inbox. If alerts are enabled, they contain a sign-in link and no visitor details. The alert recipient is the public Sparky’s Place email address. Check the inbox even if mail delivery fails. Treat the form as general inquiries only. Production rate limiting is best effort per function instance. Use provider rate limits if abuse grows.

#### Optional Resend alerts

Use the nonprofit’s authorized Resend team. The website uses the team’s sending key. Its label and account email are separate from the sender identity. Review [the current free quotas](https://resend.com/docs/knowledge-base/account-quotas-and-limits). One accepted inquiry produces at most one staff alert. Preserve the inbox regardless of mail availability.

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

1. Verify nonprofit ownership and recovery access to the registrar, DNS, mail, GitHub, hosting, private storage, payment account and sender. Confirm hosting eligibility. Save the zone and an offline legacy export. Retain a tested rollback route. Review and remove obsolete permissions only after authorized recovery works.
2. Confirm the [meeting details](AUDIT.md). Reconcile any new events and submissions. Verify the manager’s password and inbox, donation form, backup and real phone directions. Keep existing mail and the web switch separate.
3. Choose one official host. Attach the apex and www to the selected Vercel project and configure the alternate host to redirect to the selected one. Leave traffic in place. Confirm certificate and verification requirements with the dashboard.
4. Reserve a single change window for steps 4 and 5. Until the team is ready to switch web records, leave `PUBLIC_SITE_URL` unset. Set it in production to the chosen HTTPS origin and build the latest verified revision. Keep the alias reachable directly. For the apex, run `PUBLIC_SITE_URL=https://sparkys-place.com CHECK_ORIGIN=https://sparkys-place.vercel.app npm run check:live` immediately after promotion. Confirm the new search metadata, and open a subscription and one flyer from the feed. These and staff alerts must continue to point to the working Vercel alias. Check that the alias stays out of search. If this fails or DNS access is delayed, restore the previous metadata setting and working revision before leaving the window.
5. Once the checks pass and the owner has approved the switch, immediately update only the web records shown for this project. Keep nameservers, MX, SPF, DKIM, DMARC, domain verification and unrelated records intact. Check TLS, the alternate hostname redirect with paths and queries and search visibility. Run `PUBLIC_SITE_URL=https://sparkys-place.com npm run check:live` on the official host. Substitute the www host in both checks if selected. Use `CHECK_ORIGIN=https://sparkys-place.netlify.app` with the same canonical origin only after verifying the matching mirror has been published.
6. Check the old homepage, archived events, saved subscription links and dated month and archive addresses, meeting directions, individual flyers, print, mobile phone calls, Zeffy handoff and private staff sign-in. Run `npm run check:routes` against the matching alias build as described in the [release evidence](qa/verification.md). The automated live checks read public resources only. Confirm inbox and email delivery separately. Submit the confirmed sitemap to Search Console.
7. Monitor errors, forms and storage through DNS propagation. Retire the previous hosting and page-builder subscription only after reconciliation, recovery checks and owner sign-off.

For a code regression, restore the last known working deployment on the same Vercel project, preserve live data, and fix forward on a current branch. For a DNS issue, restore the previous web records from the saved zone while keeping mail records unchanged. Reconcile any submissions received on either platform during rollback.

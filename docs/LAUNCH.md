# Launch and operations

## Production

[The selected Vercel project](https://vercel.com/sparkys1/sparkys-place) and [Netlify mirror](https://app.netlify.com/projects/sparkys-place) track `main` in `sparkys-garage-2027/sparkys-place`. The public address is [sparkys-place.vercel.app](https://sparkys-place.vercel.app/). Retain the Netlify team’s existing access policy. The critical visitor and staff paths on Vercel run independently of Netlify. Always check the deployed commit and project before changing settings.

Use the repository root, `npm ci`, `npm run build` and output directory `dist`. Vercel also deploys the Node API and the HTML meeting list. The build packages `generated/schedule.html` with the server function after verifying the output. The list reads only published dates and requires no JavaScript. Check both `/events/list/` and `/events/calendar.ics` after platform changes. Uploading only the static directory omits the live calendar service, staff authentication and form delivery. The canonical host and Vercel project ID are in `src/lib/hosting.ts` and `src/data/site.ts`. Update both when changing hosting projects.

### Hosting ownership

The [domain registry](https://rdap.verisign.com/com/v1/domain/sparkys-place.com) and [nameservers](https://dns.google/resolve?name=sparkys-place.com&type=NS) pointed to GoDaddy on December 15. The site can run on Vercel with the current registrar and DNS. No separate paid proxy is required. [Vercel recommends direct DNS](https://vercel.com/docs/security/reverse-proxy). Review [Vercel’s agreement](https://vercel.com/legal/terms) before client cutover. A paid client engagement may require [Pro](https://vercel.com/docs/plans/pro-plan) even with modest traffic. Confirm eligibility with the provider before relying on Hobby. Plan choice and billing require owner approval.

### Production configuration

| Name | Purpose |
| --- | --- |
| `BLOB_READ_WRITE_TOKEN` | Private Blob store for this project. Scope it to production. |
| `SPARKYS_SECRET` | Random 32-byte value encoded as 64 hexadecimal characters. Used to protect the staff record, inbox and sessions. Keep a protected recovery copy under client control. Losing this key makes existing encrypted records unreadable. |
| `SPARKYS_SETUP_HASH` | SHA-256 hex digest of the privately delivered setup code. The first successful setup consumes the code by creating the owner account. |
| `PUBLIC_SITE_URL` | Optional public HTTPS origin for metadata, links in calendar exports and the sitemap. Defaults to the chosen Vercel address until domain cutover. |
| `PUBLIC_ARENA_REFERRAL_URL` | Optional partner-issued HTTPS referral URL. Leave unset while waiting for Arena. |
| `RESEND_API_KEY` and `CONTACT_FROM` | Optional Resend credential and verified sender for staff email alerts. The inbox works without them. |

Keep secrets server-side and production-only. Never paste them into issues, logs, screenshots or preview builds. Enable multifactor authentication on the owning GitHub, registrar and hosting accounts. Limit hosting access to trusted maintainers. Check provider usage limits as traffic grows.

### Data and access

Staff choose their password at [first sign-in](https://sparkys-place.vercel.app/admin/). Passwords use a salted scrypt hash. A password change invalidates earlier sessions. Sessions last eight hours. The initial account is intended for one responsible owner. Do not distribute its credentials to volunteers. For additional staff, add individual authentication and role management first.

The private store holds `series/` meeting records, `flyers/` content-addressed files, an encrypted `staff/owner.bin` and encrypted `messages/` objects with a 30-day expiry. Record revisions protect newer edits. Flyers must be suitable for unrestricted public access. Unpublishing removes the listing. It does not invalidate a shared flyer URL. For urgent removal, remove the affected references and Blob and account for up to one hour of cached copies.

Use **Calendar → Download calendar data** to export a dated JSON snapshot of series and exceptions. Keep it private. The data includes unpublished dates and links. Retain flyer files separately. Back up series and flyer objects through the authenticated provider to client-controlled storage before changing stores. Preserve the encrypted owner record with a protected, separately managed key. Keep the message retention limit when handling backups. Git history covers code and the original event archive only. Rehearse restoration in isolated private storage. Avoid restoring expired inquiries.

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

Use [Arena’s local office](https://www.arenastaffing.net/locations) for instructions. Its [general application](https://arena.talent-trekker.com/talent-trekker/registration) does not establish automatic credit. Set the Arena variable after confirming a working referral-specific URL. Check the host against the allowlist in `src/lib/arena.ts`, rebuild and verify attribution with Arena using an authorized test. Confirm the donation rate, reporting period and aggregate hours without requesting worker records. A general job-board link could lose the agreed $1 donation for each hour worked by a referred hire. If Arena instead requests email referrals, obtain its approved destination and consent wording before collecting data. Explicitly disclose the copy to Sparky’s Place, collect only necessary contact fields and agree on retention. No application data is collected in the interim.

### Netlify

The published Netlify URL was locked to an older revision during the December review. Verify the selected published revision before sharing that address. Do not unlock or publish an older build during a Vercel rollout. The default production adapter mirrors public calendar dates, flyer downloads, subscriptions and contact submissions. It never forwards staff credentials or exposes private reads. Staff use Vercel. Non-production builds are read-only. A separate optional standalone deployment requires `SPARKYS_NETLIFY_STANDALONE=1`, Netlify Blobs, invitation-only Identity with the `calendar-editor` role, and Forms enabled. Migrate records, adapt the privacy notice and establish the Forms retention policy before such a switch.

## Domain cutover

1. Ensure the nonprofit controls the registrar, DNS, mail, GitHub, hosting, storage, Zeffy account and recovery credentials. Preserve a private WordPress export and the previous DNS zone. Keep the current WP Engine service available for rollback.
2. Confirm the [meeting details](AUDIT.md) with organizers. Check for new events and submissions between the original export and cutover. Verify owner sign-in, the calendar, staff inbox and approved donation URL.
3. Add the apex and www domains to the selected Vercel project when approved. Use the records shown by that project's domain dashboard. Update only web records. Preserve all MX, SPF, DKIM, DMARC and other unrelated DNS records.
4. After traffic points to Vercel, set `PUBLIC_SITE_URL` to the chosen HTTPS origin, rebuild and choose one canonical hostname. Check valid TLS, www redirects, sitemap, social metadata and indexing. Keep the Vercel subdomain and Netlify mirror out of search results. Keep private and historical detail pages out of search results.
5. Verify the original routes, legacy subscription link, direct and recurring event URLs, calendar download, print, directions, mobile calls, the Zeffy handoff and the staff workspace. Use `npm run check:live` for the Vercel address, then `PUBLIC_SITE_URL=https://sparkys-place.com npm run check:live` only once that domain serves the replacement. These checks fetch public pages and feeds. Check mail independently. Submit the new sitemap to the owner’s search console.
6. Monitor errors, form delivery and storage usage through DNS propagation. Retire the legacy hosting and paid page-builder subscription only after a stable handover, a recovery test and owner sign-off.

For a code regression, restore the last known working deployment on the same Vercel project, preserve live data, and fix forward on a current branch. For a DNS issue, restore the previous web records from the saved zone while keeping mail records unchanged. Reconcile any submissions received on either platform during rollback.

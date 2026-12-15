# Launch and operations

## Production

[The selected Vercel project](https://vercel.com/sparkys1/sparkys-place) and [Netlify mirror](https://app.netlify.com/projects/sparkys-place) track `main` in `sparkys-garage-2027/sparkys-place`. The public address is [sparkys-place.vercel.app](https://sparkys-place.vercel.app/). Retain the Netlify team’s existing access policy. The critical visitor and staff paths on Vercel run independently of Netlify. Always check the deployed commit and project before changing settings.

Use the repository root, `npm ci`, `npm run build` and output directory `dist`. Vercel also deploys the Node API. Uploading only the static directory omits the live calendar service, staff authentication and form delivery. The canonical host and Vercel project ID are in `src/lib/hosting.ts` and `src/data/site.ts`. Update both when changing hosting projects.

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

Back up series and flyer objects through the authenticated provider to client-controlled storage before changing stores. Preserve the encrypted owner record with a protected, separately managed key. Keep the message retention limit when handling backups. Git history covers code and the original event archive only. Rehearse restoration in isolated private storage. Avoid restoring expired inquiries.

For lost staff access, a verified project owner can rotate the setup code digest, deploy the new production configuration, preserve the old encrypted owner object in secure recovery storage, and remove only that owner object. Complete first setup again immediately with a fresh code. Do not change the encryption key or delete meetings and messages.

### Contact and referrals

The contact form delivers to the staff inbox. If alerts are enabled, they contain a sign-in link and no visitor details. The alert recipient is the public Sparky’s Place email address. Check the inbox even if mail delivery fails. Treat the form as general inquiries only. Production rate limiting is best effort per function instance. Use provider rate limits if abuse grows.

Set the Arena variable after confirming a working referral-specific URL. Rebuild and verify attribution with Arena. A general job-board link could lose the agreed $1 donation for each hour worked by a referred hire. If Arena instead requests email referrals, obtain its approved destination and consent wording before collecting data. Explicitly disclose the copy to Sparky’s Place, collect only necessary contact fields and agree on retention. No application data is collected in the interim.

### Netlify

The default production adapter mirrors public calendar dates, flyer downloads, subscriptions and contact submissions. It never forwards staff credentials or exposes private reads. Staff use Vercel. Non-production builds are read-only. A separate optional standalone deployment requires `SPARKYS_NETLIFY_STANDALONE=1`, Netlify Blobs, invitation-only Identity with the `calendar-editor` role, and Forms enabled. Migrate records, adapt the privacy notice and establish the Forms retention policy before such a switch.

## Domain cutover

1. Ensure the nonprofit controls the registrar, DNS, mail, GitHub, hosting, storage, Zeffy account and recovery credentials. Preserve a private WordPress export and the previous DNS zone. Keep the current WP Engine service available for rollback.
2. Confirm the [meeting details](AUDIT.md) with organizers. Check for new events and submissions between the original export and cutover. Verify owner sign-in, the calendar, staff inbox and approved donation URL.
3. Add the apex and www domains to the selected Vercel project when approved. Use the records shown by that project's domain dashboard. Update only web records. Preserve all MX, SPF, DKIM, DMARC and other unrelated DNS records.
4. After traffic points to Vercel, set `PUBLIC_SITE_URL` to the chosen HTTPS origin, rebuild and choose one canonical hostname. Check valid TLS, www redirects, sitemap, social metadata and indexing. Keep the Vercel subdomain and Netlify mirror out of search results. Keep private and historical detail pages out of search results.
5. Verify the original routes, legacy subscription link, direct and recurring event URLs, calendar download, print, directions, mobile calls, the Zeffy handoff and the staff workspace. Check email independently. Submit the new sitemap to the owner’s search console.
6. Monitor errors, form delivery and storage usage through DNS propagation. Retire the legacy hosting and paid page-builder subscription only after a stable handover, a recovery test and owner sign-off.

For a code regression, restore the last known working deployment on the same Vercel project, preserve live data, and fix forward on a current branch. For a DNS issue, restore the previous web records from the saved zone while keeping mail records unchanged. Reconcile any submissions received on either platform during rollback.

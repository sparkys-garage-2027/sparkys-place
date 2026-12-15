# Search, maps and answer engines

Reviewed December 15, 2026. The goal is a correct answer for someone deciding where and when to visit. This review covers technical SEO, answer engine optimization and generative search visibility. No site can guarantee rankings, citations or a particular result format.

## What changed

| Visitor question | Authoritative page | How it stays accurate |
| --- | --- | --- |
| Where is Sparky’s Place and when is it open? | [Contact](https://sparkys-place.vercel.app/contact/) | One shared set of phone, suite, directions and opening hours supplies the header, footer and organization data. Keep the listing and venue phone in sync. |
| When can I attend? | [Upcoming dates](https://sparkys-place.vercel.app/events/list/) | HTML lists the next 30 days of published meetings from the same data as the calendar. A series change updates all regular dates. The list, print view and feed mark canceled dates. A cancellation keeps its original calendar identifier. |
| What should I expect on my first visit? | [First visit](https://sparkys-place.vercel.app/#first-visit) | Plain questions and answers explain open meetings, who can come, how to find the venue and how to call. |
| How can I help? | [Donations](https://sparkys-place.vercel.app/donations/) | The donation page explains how Zeffy works. The main button goes to the nonprofit's form. |
| Is the nonprofit hiring? | [Looking for a job?](https://sparkys-place.vercel.app/jobs/) | Arena handles applications. Its office explains how to identify a referral. No specific job opening is advertised. |
| Where can my family turn? | [Resources](https://sparkys-place.vercel.app/resources/) | The local directory separates community resources, recovery fellowships and support for families. County and 211 links identify the providers. |

Each of the ten sitemap entries has a self-referencing canonical, its own title and description, one main heading, sharing information and linked JSON-LD. The same organization, location, logo and website identifiers connect all public pages. The calendar day view points to the month. Filter and date parameters do not create more sitemap entries. Keep the sign-in page, submission receipt, individual archive records and error page out of search.

The public list is HTML even if the browser never calls the API. Visitors with JavaScript get search, period controls, printing and individual calendar exports. Staff messages and sign-in responses are private. A problem reading the calendar returns a temporary error with a phone number. Never present examples as live data when configuration fails.

The public calendar needs its read endpoint to render current dates. On the branded host the crawler policy allows only the exact public calendar query, with and without the trailing slash, under the API prefix. Keep draft, session and inbox paths excluded. The API still enforces authorization independently. The public 30-day meeting list remains readable without client scripts. Verify both HTML and rendered output after changing the host.

## Discovery and launch

1. Retain contracted business ownership of Google Business Profile, Bing Places and Search Console. Record existing search clicks, impressions, popular landing pages, calls and direction requests before changing the web host. Preserve DNS verification records and historical analytics. Do not log visitor contact details, attendance or individual meeting searches.
2. Confirm the public details with staff. Check the official map pin, directions to the correct suite, holiday exceptions and phone from a real phone. Verify the [Facebook profile](https://www.facebook.com/p/Sparkys-Place-61585514526943/) and [Instagram profile](https://www.instagram.com/sparkys.place/). Do not embed their feeds or expose visitors in photos.
3. Run the [domain cutover checklist](LAUNCH.md). Select one canonical hostname, attach both hostnames and build with that HTTPS origin before changing the web records. Verify metadata, robots and sitemap on the Vercel alias while it remains excluded from indexing. After the switch, check both certificates, redirects, the old home alias, historical links, subscriptions and the live meeting list. Update the managed public listings and submit the sitemap for the selected domain.
4. Keep the platform aliases out of results with the response header. On the primary custom domain verify that public pages have no noindex header, their metadata uses the custom domain, and the sitemap and robots file point there. Test the homepage, meeting list and contact page using Search Console URL Inspection. Submit the sitemap to Search Console and Bing Webmaster Tools once the production checks pass.
5. Compare crawl errors, redirects, indexed pages, local calls and direction requests after launch, again after a week and after a month. Where available, use Google’s AI reporting and Bing’s citation reporting. Compare similar date ranges. A low-volume nonprofit may lack enough visits for field performance data. Keep synthetic checks separate from real visitor metrics.

## Editorial and technical evidence

- [Google on hosting moves](https://developers.google.com/search/docs/crawling-indexing/site-move-no-url-changes) and [JavaScript indexing](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics) support keeping URLs stable and supplying meaningful HTML. The build checks canonical coverage, internal destinations, sitemap membership, structured data, public identity and absence of old provider references.
- [Google's AI search guidance](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide), [OpenAI crawlers](https://developers.openai.com/api/docs/bots) and [Bing AI reporting](https://blogs.bing.com/webmaster/2026/2/Introducing-AI-Performance-in-Bing-Webmaster-Tools-Public-Preview/) inform the public answers and monitoring plan. Crawler access, training preferences and search inclusion are separate decisions. The site exposes public pages and excludes the API from crawling. Access to private data requires authentication irrespective of robots directives.
- Use only supported, visible facts. No clinical credentials, rating markup, invented testimonials, charitable tax promises, speculative job listings or unverified partner claims. Use [event markup](https://developers.google.com/search/docs/appearance/structured-data/event) only for an indexable single event with a verified status, date and location. Keep the practical visitor questions even without a special search display. [JobPosting](https://developers.google.com/search/docs/appearance/structured-data/job-posting) requires a specific vacancy.
- Review official links regularly. A network block in a link checker alone cannot establish that a third-party site has closed. Offer a verified local alternative when it gives visitors a shorter route.

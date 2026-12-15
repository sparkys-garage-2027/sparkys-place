# Sparky’s Place identity

Design for a person finding a first meeting in Riverside, a family member looking for help, or a neighbor who wants to give. Use direct language, make the time and room easy to find, and offer the public phone number near the main actions.

## The crest comes first

Use the [original transparent crest](../public/images/sparkys-place.png) at its native proportions, with space around the entire mark. The file matches the 640 × 640 transparent crest served by the public homepage. The original file in the November backup was 261,098 bytes. The public image service reported that same original size in its optimization header and delivered 234,905 bytes. This accounts for different file checksums. The public version retains transparency, dimensions and the intended appearance. No higher-resolution standalone mark was identified. Keep its lettering, symbols and colors intact. Use the [small mark](../public/images/crest.png) in the header and browser tab.

The homepage pairs the large crest with the original “Rebuild your life at Sparky’s Place” heading. Keep the white opening, black community and values sections, cream reading areas, orange contact band and organized light footer. The small star accents come from the crest. On the homepage, keep the time, room and meeting name beside the main actions. Follow the visit information with four meeting rows and first-visit questions. The About page carries the full values and vision.

The build generates 224, 400 and 640 pixel AVIF versions from the transparent PNG. The browser chooses one for the available space. Keep the original as the fallback. Check edges, fine print, aspect ratio and the absence of a colored background at phone and desktop sizes.

## Colors and type

The original website’s global color definitions and crest inform [the site's CSS](../src/styles/base.css).

| Color | Use |
| --- | --- |
| Orange `#E9612C` | Large headings, action backgrounds, dividers and icons |
| Gold `#F8A000` | Small decorative stars and emphasis against black |
| Cream `#F7F5E9` | Reading sections, contrasting text on black |
| White `#FFFFFF` | Logo field and primary page background |
| Black `#000000` | High contrast community sections and text on orange |
| Charcoal `#484544` | Body text |
| Deep orange `#B64010` | Small links on light backgrounds |

Use locally hosted Archivo for headings and DM Sans for body copy, controls and dates. Reserve uppercase for short headings and navigation. Keep everyday information in mixed case. Use a visible focus outline, labeled links and adequate touch targets. Information must remain readable without color or an image.

## Review every public asset

- Keep motorcycle, biker, club, vehicle and related promotional material off the site. This applies to photos, flyers, icons, titles, archives, downloadable files and social previews. Keep the existing official crest. Do not add a green theme or embed a social feed.
- Avoid identifying anyone as attending a recovery group. Use public contact details only. Link out to verified resources. Host approved media and fonts locally.
- Open each page of an uploaded flyer before approving it. Staff confirm artwork at the publishing step. The server rejects known retired files by exact fingerprint and validates event wording. A new design needs visual review even when it passes those checks.
- Use a meeting’s own name when it helps visitors identify the group. The Tuesday listing uses the fellowship name Full Throttle Recovery Group in plain type. Keep the artwork and language focused on recovery. Identify the Wednesday book study separately. Put the time, room, accessibility information and audience in text. Send retired assets to an appropriate event record or reviewed replacement on both hosts.
- Run `npm run verify` and compare the result with the [visual review](../design-qa.md). Include desktop, phone, keyboard and text-spacing checks when the layout changes.

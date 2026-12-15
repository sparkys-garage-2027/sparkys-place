// Build-only checks on rendered public files. Leave licenses and the organization's credits intact.
export function publicationIssue(text, file = '') {
  if (file.endsWith('.map') || /sourceMappingURL\s*=|data-astro-source-(?:file|loc)\b/i.test(text))
    return 'Development artifact';
  if (/<meta\b[^>]*\bname\s*=\s*["']?generator\b|data-(?:lovable-edit-id|replit-metadata)\b/i.test(text))
    return 'Editor metadata';
  if (
    /\b(?:built|powered|designed|generated|made|written|created)\s+(?:with|by|using)\s+(?:an?\s+)?(?:AI|ChatGPT|OpenAI|Claude|Copilot|Codex|Lovable|v0|Bolt\.new|Gemini)\b/i.test(
      text,
    )
  )
    return 'Tool credit';
  if (
    /(?:\/\/|utm_source=)(?:www\.)?(?:chatgpt\.com|claude\.ai|perplexity\.ai|gemini\.google\.com|chat\.openai\.com)\b/i.test(
      text,
    )
  )
    return 'Unreviewed reference or tracking parameter';
  if (/[\u200b\u2060\ufeff\ue200-\ue202]|\bturn\d+(?:search|view|file|image)\d+\b/u.test(text))
    return 'Invisible formatting or pasted reference';
}

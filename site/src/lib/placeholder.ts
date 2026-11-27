const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export const escapeXml = (s: string) => s.replace(/[&<>"']/g, (c) => ESCAPES[c]);

/** Cover image for projects without one: title + stack on the dark theme background. */
export function placeholderSvg(title: string, stack: string[]): string {
  const t = escapeXml(title);
  const s = escapeXml(stack.join(' · '));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" width="1200" height="630">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0f2236"/><stop offset="1" stop-color="#1e3d5c"/></linearGradient></defs>
<rect width="1200" height="630" fill="url(#g)"/>
<path d="M0 560h1200" stroke="#2a4a69" stroke-width="2"/>
<text x="80" y="300" fill="#e9eee9" font-family="system-ui,sans-serif" font-size="84" font-weight="700">${t}</text>
<text x="80" y="380" fill="#d08a4e" font-family="ui-monospace,monospace" font-size="34">${s}</text>
<text x="80" y="610" fill="#8aa0b4" font-family="ui-monospace,monospace" font-size="22">almirante-ming</text>
</svg>`;
}

/**
 * Short content hash of the generated cover. Appended as `?v=` so browsers and the
 * GitHub Pages CDN fetch a new image whenever the title, stack or design changes.
 */
export function placeholderVersion(title: string, stack: string[]): string {
  let h = 0x811c9dc5;
  for (const ch of placeholderSvg(title, stack)) {
    h ^= ch.codePointAt(0)!;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(36).padStart(7, '0');
}

/** Normalizes a stack name into a token usable in a space-separated data attribute. */
export function stackKey(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/#/g, 'sharp')
    .replace(/\+/g, 'p')
    .replace(/\./g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

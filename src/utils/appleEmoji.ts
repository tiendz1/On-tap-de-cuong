const APPLE_EMOJI_CDN =
  'https://cdn.jsdelivr.net/npm/emoji-datasource-apple@15.1.2/img/apple/64';

const EMOJI_TEST_RE = /\p{Extended_Pictographic}/u;
const NON_EMOJI_SYMBOL_RE = /^[\x20-\x7Eπ∑∫√∞Δ±αθ≠≤λωΩ²³₀-₉◇○]+$/;

export function isEmojiToken(token: string): boolean {
  if (!token || NON_EMOJI_SYMBOL_RE.test(token)) return false;
  return EMOJI_TEST_RE.test(token);
}

/**
 * Converts an emoji string to its exact hex codepoint sequence used by emoji-datasource-apple.
 */
export function getEmojiCodepoints(emoji: string, stripFe0f = false): string {
  const cps: string[] = [];
  for (const ch of Array.from(emoji)) {
    const cp = ch.codePointAt(0);
    if (cp === undefined) continue;
    if (stripFe0f && cp === 0xfe0f) continue;
    cps.push(cp.toString(16));
  }
  return cps.join('-');
}

export function getAppleEmojiUrl(emoji: string, stripFe0f = false): string {
  return `${APPLE_EMOJI_CDN}/${getEmojiCodepoints(emoji, stripFe0f)}.png`;
}

// Shared canvas image cache so AmbientBackdrop draws real Apple emojis without re-fetching
const imageCache = new Map<string, HTMLImageElement | 'error'>();

export function getCachedAppleEmojiImage(
  emoji: string
): HTMLImageElement | null {
  const cached = imageCache.get(emoji);
  if (cached === 'error') return null;
  if (cached) {
    return cached.complete && cached.naturalWidth > 0 ? cached : null;
  }

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.decoding = 'async';
  imageCache.set(emoji, img);

  let triedStripped = false;
  img.onerror = () => {
    const exact = getEmojiCodepoints(emoji, false);
    const stripped = getEmojiCodepoints(emoji, true);
    if (!triedStripped && stripped && stripped !== exact) {
      triedStripped = true;
      img.src = getAppleEmojiUrl(emoji, true);
    } else {
      imageCache.set(emoji, 'error');
    }
  };
  img.src = getAppleEmojiUrl(emoji, false);
  return null;
}

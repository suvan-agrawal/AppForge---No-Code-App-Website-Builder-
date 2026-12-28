/** Pure helpers used by the section blocks (hero, features, pricing...). Kept free of Angular so they are easy to test. */

/** "Fast | Loads in a blink | extra" -> ['Fast','Loads in a blink','extra']; blank lines are dropped. */
export function parseItems(text: string): string[][] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map((line) => line.split('|').map((part) => part.trim()));
}

/** "a; b; c" -> ['a','b','c'] */
export function splitList(text: string): string[] {
  return text
    .split(';')
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

/** One image URL per line. */
export function parseLines(text: string): string[] {
  return text
    .split('\n')
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

/** A flat colour, or a diagonal gradient when a second colour is given. */
export function backgroundOf(from: string, to: string): string {
  return to ? `linear-gradient(135deg, ${from}, ${to})` : from;
}

const YOUTUBE = /^(?:https?:\/\/)?(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})(?:[?&#].*)?$/;
const VIMEO = /^(?:https?:\/\/)?(?:www\.)?vimeo\.com\/(\d{6,12})(?:[?/#].*)?$/;

/**
 * Turns a YouTube or Vimeo link into its embed URL. Anything else returns null, so a site owner
 * can never make the page load an arbitrary iframe.
 */
export function videoEmbedUrl(url: string): string | null {
  const value = url.trim();
  const yt = YOUTUBE.exec(value);
  if (yt) {
    return `https://www.youtube-nocookie.com/embed/${yt[1]}`;
  }
  const vm = VIMEO.exec(value);
  if (vm) {
    return `https://player.vimeo.com/video/${vm[1]}`;
  }
  return null;
}

/** A mailto link for the contact block; returns '' when the address does not look like an email. */
export function mailtoHref(email: string): string {
  const e = email.trim();
  return /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(e) ? `mailto:${e}` : '';
}

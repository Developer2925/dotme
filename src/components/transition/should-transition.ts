type ClickLike = { button: number; metaKey: boolean; ctrlKey: boolean; shiftKey: boolean; altKey: boolean; defaultPrevented: boolean };

/** Only plain left clicks to another same-origin page get the animated transition; everything else stays native. */
export function shouldTransition(e: ClickLike, href: string, current: string, target: string | null): boolean {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return false;
  if (target && target !== "_self") return false;
  const from = new URL(current);
  const to = new URL(href, current);
  if (to.origin !== from.origin) return false;
  return to.pathname !== from.pathname; // same page (incl. hash-only) scrolls instead
}

/** Section id for a plain left click on a same-page `#id` link, else null (the browser handles it). */
export function hashTarget(e: ClickLike, href: string, current: string, target: string | null): string | null {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return null;
  if (target && target !== "_self") return null;
  const from = new URL(current);
  const to = new URL(href, current);
  if (to.origin !== from.origin || to.pathname !== from.pathname || to.hash.length < 2) return null;
  return decodeURIComponent(to.hash.slice(1));
}

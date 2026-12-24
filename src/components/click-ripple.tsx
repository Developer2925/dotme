/** Same block list as the hero water: controls keep their own feedback. */
export const RIPPLE_BLOCK = "a,button,input,textarea,select,label,[role=button],[data-no-water]";

/** 水紋: three hairline rings spreading from (x, y), relative to `host` (fixed to the viewport when host is body). */
export function rings(host: HTMLElement, x: number, y: number) {
  const fixed = host === document.body;
  for (let i = 0; i < 3; i++) {
    const ring = document.createElement("span");
    ring.setAttribute("aria-hidden", "true");
    Object.assign(ring.style, {
      position: fixed ? "fixed" : "absolute", left: `${x - 80}px`, top: `${y - 80}px`, width: "160px", height: "160px",
      borderRadius: "50%", border: "1px solid var(--foreground)", pointerEvents: "none", zIndex: fixed ? "60" : "0",
    });
    host.appendChild(ring);
    ring.animate([{ transform: "scale(0.08)", opacity: 0.5 }, { transform: "scale(1)", opacity: 0 }], {
      duration: 650, delay: i * 90, easing: "cubic-bezier(0.22,1,0.36,1)", fill: "both",
    }).finished.then(() => ring.remove(), () => ring.remove());
  }
}

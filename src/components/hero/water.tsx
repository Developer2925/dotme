"use client";

import { useEffect, useRef } from "react";
import { useIdleReady } from "@/hooks/use-idle-ready";
import { RIPPLE_BLOCK, rings } from "@/components/click-ripple";
import { drawScene, sceneLayout, simWidth, type SceneColors } from "./water-scene";

/**
 * Still water behind the hero. A press drops a ripple that refracts the scene (tonal オム + coral disc behind the avatar);
 * dragging stirs a gentle trail. HTML stays on top and is never distorted.
 * Height-field waves run on the GPU at a small grid; the loop stops once the water is calm and while off-screen.
 * No WebGL2 float targets: static scene + CSS rings. Reduced motion: static scene only.
 */

const DAMP = 0.993; // energy kept per step: higher = rings travel further before settling
const REFRACT = 0.25; // how far the slope bends the scene
const CALM_MS = 7000; // loop keeps running this long after the last drop
const PRESS = { radius: 0.018, strength: 1.0 };
const DRAG = { radius: 0.014, strength: 0.25, everyMs: 24 };
const BLOCK = RIPPLE_BLOCK;

const VS = `#version 300 es
in vec2 p; out vec2 uv; void main(){ uv = p*0.5+0.5; gl_Position = vec4(p,0.,1.); }`;
const UPDATE = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D s; uniform vec2 d; uniform float damp;
void main(){
  vec4 c = texture(s, uv);
  float avg = (texture(s, uv+vec2(d.x,0.)).r + texture(s, uv-vec2(d.x,0.)).r + texture(s, uv+vec2(0.,d.y)).r + texture(s, uv-vec2(0.,d.y)).r) * 0.25;
  c.g += (avg - c.r) * 2.0;
  c.g *= damp;
  c.r += c.g;
  c.r += (avg - c.r) * 0.04;
  o = c;
}`;
const DROP = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D s; uniform vec2 center; uniform float radius, strength, aspect;
void main(){
  vec4 c = texture(s, uv);
  vec2 v = uv - center; v.x *= aspect;
  float t = max(0., 1. - length(v) / radius);
  c.r += (0.5 - cos(t * 3.14159265) * 0.5) * strength;
  o = c;
}`;
const RENDER = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D water, img; uniform vec2 d; uniform float refr, specAmt, overlay; uniform vec3 specCol, bgCol;
void main(){
  float hx = texture(water, uv+vec2(d.x,0.)).r - texture(water, uv-vec2(d.x,0.)).r;
  float hy = texture(water, uv+vec2(0.,d.y)).r - texture(water, uv-vec2(0.,d.y)).r;
  float h = texture(water, uv).r;
  vec3 col = texture(img, uv + vec2(hx, hy) * refr).rgb;
  vec3 n = normalize(vec3(-hx * 10., -hy * 10., 1.));
  vec3 l = normalize(vec3(-0.35, 0.55, 1.));
  float sp = pow(max(dot(reflect(-l, n), vec3(0., 0., 1.)), 0.), 80.) * specAmt;
  if (overlay > 0.5) {
    // flat page: compute what the hero shader would give on this ink, then express it as an overlay over the ink
    vec3 t = bgCol * (1. + clamp(h, -0.4, 0.4) * 0.12) + sp * specCol;
    vec3 w = vec3(0.2126, 0.7152, 0.0722);
    float lb = dot(bgCol, w), lt = dot(t, w);
    o = lt >= lb ? vec4(specCol, clamp((lt - lb) / max(dot(specCol, w) - lb, 1e-4), 0., 1.))
                 : vec4(0., 0., 0., clamp((lb - lt) / max(lb, 1e-4), 0., 1.));
    return;
  }
  col += sp * specCol;
  col *= 1. + clamp(h, -0.4, 0.4) * 0.12;
  o = vec4(col, 1.);
}`;

function readColors(host: HTMLElement): { colors: SceneColors; dark: boolean; spec: [number, number, number]; serif: string } {
  const root = document.documentElement;
  const css = getComputedStyle(host); // the hero scopes its own palette (shu disc, sumi ink)
  const v = (name: string) => css.getPropertyValue(name).trim();
  const dark = root.classList.contains("dark");
  return {
    colors: { background: v("--background"), kana: v("--foreground"), kanaAlpha: dark ? 0.1 : 0.12, ink: dark ? v("--background") : v("--foreground"), inkAlpha: dark ? 0.32 : 0.2, disc: v("--chart-1"), ring: v("--border") },
    dark,
    spec: dark ? [0.91, 0.89, 0.85] : [1, 1, 1],
    serif: getComputedStyle(document.body).getPropertyValue("--font-serif").trim() || "serif",
  };
}

/** `page`: the same water over every page's flat ink, as a fixed overlay; the hero keeps its own. */
export function HeroWater({ page = false }: { page?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const idle = useIdleReady();

  useEffect(() => {
    if (!idle) return;
    const canvas = ref.current;
    const host = page ? document.body : canvas?.parentElement;
    if (!canvas || !host) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cleanups: (() => void)[] = [];
    const block = page ? `${BLOCK},.hero-sumi` : BLOCK;
    const target: HTMLElement | Window = page ? window : host;
    const on = <K extends keyof HTMLElementEventMap>(el: HTMLElement | Window, type: K, fn: (e: HTMLElementEventMap[K]) => void) => {
      el.addEventListener(type, fn as EventListener);
      cleanups.push(() => el.removeEventListener(type, fn as EventListener));
    };

    const scene = document.createElement("canvas");
    let W = 0, H = 0;
    let bg: [number, number, number] = [0, 0, 0];
    const paintScene = () => {
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      if (page) {
        W = Math.max(1, Math.round(innerWidth * dpr));
        H = Math.max(1, Math.round(innerHeight * dpr));
        scene.width = scene.height = 1;
        const c = scene.getContext("2d", { willReadFrequently: true });
        if (!c) return;
        c.fillStyle = readColors(host).colors.background;
        c.fillRect(0, 0, 1, 1);
        const [r, g, b] = c.getImageData(0, 0, 1, 1).data;
        bg = [r / 255, g / 255, b / 255];
        return;
      }
      const hr = host.getBoundingClientRect();
      const anchor = host.querySelector<HTMLElement>("[data-water-anchor]")?.getBoundingClientRect() ?? { left: 0, top: 0, width: 0, height: 0 };
      W = Math.max(1, Math.round(hr.width * dpr));
      H = Math.max(1, Math.round(hr.height * dpr));
      scene.width = W;
      scene.height = H;
      const { colors, serif } = readColors(host);
      const c = scene.getContext("2d");
      if (c) drawScene(c, W, H, sceneLayout(hr, anchor, dpr), colors, serif);
    };

    // fallback: the scene as a still image, plus simple rings on press unless motion is reduced
    const still = () => {
      if (!page) {
        paintScene();
        canvas.width = W;
        canvas.height = H;
        canvas.getContext("2d")?.drawImage(scene, 0, 0);
        canvas.style.opacity = "1";
      }
      if (reduce || cleanups.length) return; // listen once, however often the still is repainted
      on(target, "pointerdown", (e) => {
        if (e.button !== 0 || (e.target as Element).closest(block)) return;
        const r = host.getBoundingClientRect();
        if (page) rings(document.body, e.clientX, e.clientY);
        else rings(host, e.clientX - r.left, e.clientY - r.top);
      });
    };

    const gl = reduce ? null : canvas.getContext("webgl2", { antialias: false, premultipliedAlpha: false });
    if (!gl || !gl.getExtension("EXT_color_buffer_float")) {
      still();
      const redraw = new ResizeObserver(() => still());
      if (!page) redraw.observe(host);
      return () => { redraw.disconnect(); cleanups.forEach((f) => f()); };
    }

    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
      return s;
    };
    const program = (fs: string) => {
      const p = gl.createProgram()!;
      gl.attachShader(p, compile(gl.VERTEX_SHADER, VS));
      gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
      gl.bindAttribLocation(p, 0, "p");
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? "link");
      const u: Record<string, WebGLUniformLocation | null> = {};
      for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
        const name = gl.getActiveUniform(p, i)!.name;
        u[name] = gl.getUniformLocation(p, name);
      }
      return { p, u };
    };
    let P: Record<"update" | "drop" | "render", ReturnType<typeof program>>;
    try {
      P = { update: program(UPDATE), drop: program(DROP), render: program(RENDER) };
    } catch {
      still();
      return () => cleanups.forEach((f) => f());
    }

    const quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    const texture = (w: number, h: number, internal: number, format: number, type: number, data: TexImageSource | null) => {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (data) gl.texImage2D(gl.TEXTURE_2D, 0, internal, format, type, data);
      else gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, format, type, null);
      return t;
    };

    let sim: { t: WebGLTexture | null; f: WebGLFramebuffer | null }[] = [];
    let sceneTex: WebGLTexture | null = null;
    let SW = 0, SH = 0;
    let spec: [number, number, number] = [1, 1, 1];
    let specAmt = 0.22;

    const uploadScene = () => {
      paintScene();
      const read = readColors(host);
      spec = read.spec;
      specAmt = read.dark ? 0.22 : 0.35;
      if (sceneTex) gl.deleteTexture(sceneTex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      sceneTex = texture(W, H, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, scene);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    };

    const resize = () => {
      uploadScene();
      canvas.width = W;
      canvas.height = H;
      SW = simWidth(W / Math.min(devicePixelRatio || 1, 1.5));
      SH = Math.max(2, Math.round((SW * H) / W));
      sim.forEach((s) => { gl.deleteTexture(s.t); gl.deleteFramebuffer(s.f); });
      sim = [0, 1].map(() => {
        const t = texture(SW, SH, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, null);
        const f = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, f);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        return { t, f };
      });
      wake();
    };

    const run = (pr: (typeof P)["update"], bind: (u: Record<string, WebGLUniformLocation | null>) => void) => {
      gl.useProgram(pr.p);
      bind(pr.u);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    const step = (pr: (typeof P)["update"], bind: (u: Record<string, WebGLUniformLocation | null>) => void) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, sim[1].f);
      gl.viewport(0, 0, SW, SH);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, sim[0].t);
      run(pr, (u) => { gl.uniform1i(u.s, 0); bind(u); });
      sim.reverse();
    };

    const pending: [number, number, number, number][] = [];
    let raf = 0, quietUntil = 0, visible = true;
    const frame = (now: number) => {
      raf = 0;
      for (const [x, y, r, s] of pending.splice(0)) {
        step(P.drop, (u) => { gl.uniform2f(u.center, x, y); gl.uniform1f(u.radius, r); gl.uniform1f(u.strength, s); gl.uniform1f(u.aspect, W / H); });
      }
      for (let i = 0; i < 2; i++) step(P.update, (u) => { gl.uniform2f(u.d, 1 / SW, 1 / SH); gl.uniform1f(u.damp, DAMP); });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, W, H);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, sim[0].t);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, sceneTex);
      run(P.render, (u) => {
        gl.uniform1i(u.water, 0);
        gl.uniform1i(u.img, 1);
        gl.uniform2f(u.d, 1 / SW, 1 / SH);
        gl.uniform1f(u.refr, REFRACT);
        gl.uniform1f(u.specAmt, specAmt);
        gl.uniform3f(u.specCol, ...spec);
        gl.uniform1f(u.overlay, page ? 1 : 0);
        gl.uniform3f(u.bgCol, ...bg);
      });
      if (now < quietUntil && visible) raf = requestAnimationFrame(frame); // calm or hidden water costs nothing
    };
    function wake() {
      quietUntil = performance.now() + CALM_MS;
      if (!raf && visible) raf = requestAnimationFrame(frame);
    }
    const drop = (x: number, y: number, r: number, s: number) => { pending.push([x, y, r, s]); wake(); };

    const toUV = (e: PointerEvent): [number, number] => {
      const r = canvas.getBoundingClientRect();
      return [(e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height];
    };
    let down = false, last = 0;
    on(target, "pointerdown", (e) => {
      if (e.button !== 0 || (e.target as Element).closest(block)) return;
      down = true;
      drop(...toUV(e), PRESS.radius, PRESS.strength);
    });
    on(target, "pointermove", (e) => {
      if (!down || performance.now() - last < DRAG.everyMs || (e.target as Element).closest(block)) return;
      last = performance.now();
      drop(...toUV(e), DRAG.radius, DRAG.strength);
    });
    on(window, "pointerup", () => (down = false));
    on(window, "pointercancel", () => (down = false));

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) wake();
    });
    if (!page) io.observe(host); // the page layer is fixed to the viewport, always in view
    let rz = 0;
    const onResize = () => { clearTimeout(rz); rz = window.setTimeout(resize, 150); };
    const ro = new ResizeObserver(onResize);
    if (page) on(window, "resize", onResize);
    else ro.observe(host);

    // theme switch repaints the scene; the welcome screen leaving lets one drop fall into the disc
    let welcomed = false;
    const welcome = () => {
      if (page || welcomed || document.documentElement.classList.contains("welcome-lock")) return;
      welcomed = true;
      const anchor = host.querySelector<HTMLElement>("[data-water-anchor]")?.getBoundingClientRect();
      const hr = host.getBoundingClientRect();
      if (anchor?.width) setTimeout(() => drop((anchor.left - hr.left + anchor.width / 2) / hr.width, 1 - (anchor.top - hr.top + anchor.height * 0.36) / hr.height, 0.022, 1.2), 400);
    };
    let wasDark = document.documentElement.classList.contains("dark");
    const mo = new MutationObserver(() => {
      const dark = document.documentElement.classList.contains("dark");
      if (dark !== wasDark) { wasDark = dark; uploadScene(); wake(); }
      welcome();
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    on(canvas as unknown as HTMLElement, "webglcontextlost" as keyof HTMLElementEventMap, (e) => {
      e.preventDefault();
      cancelAnimationFrame(raf);
      raf = 0;
    });

    resize();
    canvas.style.opacity = "1";
    welcome();

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(rz);
      io.disconnect();
      ro.disconnect();
      mo.disconnect();
      cleanups.forEach((f) => f());
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, [idle, page]);

  return (
    <canvas
      ref={ref}
      aria-hidden
      className={`pointer-events-none ${page ? "fixed z-[60]" : "absolute"} inset-0 size-full opacity-0 transition-opacity duration-500 ease-out motion-reduce:transition-none`}
    />
  );
}

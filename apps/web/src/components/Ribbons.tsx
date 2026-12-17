import { useEffect, useRef } from "react";
import { useReducedMotion } from "../lib/clock.ts";

/*
 * The hero's stream of light: a bundle of thin teal-to-blue strands that comes
 * in from the top right, pinches into a bright curl, and spreads out again
 * towards the bottom. Drawn on a 2D canvas with additive blending, so where
 * the strands crowd together they burn towards white. Short runs of light
 * flow along the strands on their own clock, idle or scrolling. It stops when
 * it is off screen or the tab is hidden, and is one still frame under reduced
 * motion.
 */

type Pt = [number, number];
/** The bundle's centre line: two cubic curves that meet at the curl. Unit
 *  coordinates of the canvas, so the shape follows its size. */
type Shape = { path: [Pt, Pt, Pt, Pt, Pt, Pt, Pt]; spread: number[]; wobble: number[]; glow: Pt };

const WIDE: Shape = {
  path: [
    [1.1, -0.12],
    [0.78, 0.02],
    [0.4, 0.3],
    [0.41, 0.6],
    [0.42, 0.86],
    [0.64, 0.98],
    [1.02, 1.12],
  ],
  spread: [0.2, 0.12, 0.035, 0.012, 0.05, 0.14, 0.26],
  wobble: [26, 18, 8, 3, 9, 20, 30],
  glow: [0.43, 0.6],
};

const PHONE: Shape = {
  path: [
    [1.2, 0.46],
    [0.72, 0.53],
    [0.1, 0.63],
    [0.07, 0.79],
    [0.12, 0.93],
    [0.5, 1.0],
    [1.1, 1.06],
  ],
  spread: [0.08, 0.06, 0.02, 0.008, 0.025, 0.06, 0.1],
  wobble: [18, 12, 6, 2, 6, 12, 20],
  glow: [0.08, 0.8],
};

const NARROW: Shape = {
  path: [
    [1.15, 0.28],
    [0.7, 0.36],
    [0.12, 0.52],
    [0.14, 0.72],
    [0.16, 0.9],
    [0.5, 0.98],
    [1.1, 1.08],
  ],
  spread: [0.08, 0.06, 0.02, 0.008, 0.025, 0.06, 0.1],
  wobble: [18, 12, 6, 2, 6, 12, 20],
  glow: [0.16, 0.72],
};

/* Further down the page the stream turns into slow, out-of-focus sweeps
   behind the sections, one shape per screen, eased from one to the next. */
const SOFT: Shape[] = [
  {
    path: [
      [-0.1, 0.1],
      [0.3, 0.05],
      [0.55, 0.35],
      [0.7, 0.5],
      [0.85, 0.65],
      [0.95, 0.8],
      [1.15, 1.05],
    ],
    spread: [0.12, 0.1, 0.06, 0.04, 0.07, 0.1, 0.16],
    wobble: [24, 20, 14, 10, 14, 20, 26],
    glow: [0.72, 0.52],
  },
  {
    path: [
      [1.1, 0.05],
      [0.7, 0.2],
      [0.3, 0.35],
      [0.22, 0.55],
      [0.14, 0.75],
      [0.4, 0.95],
      [0.9, 1.1],
    ],
    spread: [0.16, 0.1, 0.05, 0.03, 0.05, 0.1, 0.18],
    wobble: [24, 18, 12, 8, 12, 18, 26],
    glow: [0.22, 0.56],
  },
  {
    path: [
      [-0.15, 0.85],
      [0.2, 0.75],
      [0.45, 0.55],
      [0.6, 0.45],
      [0.75, 0.35],
      [0.9, 0.15],
      [1.15, -0.05],
    ],
    spread: [0.14, 0.1, 0.05, 0.03, 0.05, 0.1, 0.14],
    wobble: [24, 18, 12, 8, 12, 18, 24],
    glow: [0.6, 0.45],
  },
];

function lerpShape(a: Shape, b: Shape, t: number): Shape {
  const l = (x: number, y: number) => x + (y - x) * t;
  return {
    path: a.path.map((p, i) => [l(p[0], b.path[i]![0]), l(p[1], b.path[i]![1])]) as Shape["path"],
    spread: a.spread.map((v, i) => l(v, b.spread[i]!)),
    wobble: a.wobble.map((v, i) => l(v, b.wobble[i]!)),
    glow: [l(a.glow[0], b.glow[0]), l(a.glow[1], b.glow[1])],
  };
}

const ease = (t: number) => t * t * (3 - 2 * t);

/** The shape for a scroll position, in screens from the top. */
function shapeAt(screens: number, hero: Shape): Shape {
  if (screens <= 0.15) return hero;
  if (screens < 1.15) return lerpShape(hero, SOFT[0]!, ease((screens - 0.15) / 1));
  const f = (screens - 1.15) / 1.6;
  const i = Math.floor(f);
  return lerpShape(SOFT[i % SOFT.length]!, SOFT[(i + 1) % SOFT.length]!, ease(f - i));
}

const TEAL: [number, number, number] = [45, 212, 191];
const SKY: [number, number, number] = [95, 212, 244];
const BLUE: [number, number, number] = [59, 130, 246];

function mix(a: number[], b: number[], t: number) {
  return a.map((v, i) => Math.round(v + (b[i]! - v) * t));
}

/** `pulse`: a short bright run of light that travels along the strand, on its own clock. */
type Pulse = { len: number; gap: number; speed: number; start: number };
type Strand = {
  off: number;
  phase: number;
  speed: number;
  rgb: number[];
  alpha: number;
  width: number;
  pulse: Pulse | null;
};

function makeStrands(n: number): Strand[] {
  // A fixed seed, so every visit draws the same bundle.
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  return Array.from({ length: n }, (_, i) => {
    const u = (i / (n - 1)) * 2 - 1;
    const off = Math.sign(u) * Math.pow(Math.abs(u), 1.35);
    const c = rand();
    const rgb =
      c < 0.12 ? [225, 248, 255] : c < 0.55 ? mix(TEAL, SKY, c / 0.55) : mix(SKY, BLUE, (c - 0.55) / 0.45);
    return {
      off,
      phase: rand() * Math.PI * 2,
      speed: 0.18 + rand() * 0.32,
      rgb,
      alpha: 0.1 + rand() * 0.22,
      width: rand() < 0.15 ? 1.6 : 0.9,
      pulse:
        rand() < 0.4
          ? {
              len: 90 + rand() * 160,
              gap: 1100 + rand() * 1800,
              speed: 90 + rand() * 140,
              start: rand() * 3000,
            }
          : null,
    };
  });
}

/** `page`: one fixed layer behind the whole page whose shape follows the scroll. */
export function Ribbons({ className = "", page = false }: { className?: string; page?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    let w = 0;
    let h = 0;
    let hero = WIDE;
    let shape = WIDE;
    let screens = 0;
    let raf = 0;
    let onScreen = true;
    const strands = makeStrands(72);
    const dust = Array.from({ length: 46 }, (_, i) => ({
      x: ((i * 0.6180339) % 1) as number,
      y: ((i * 0.381966 + 0.13) % 1) as number,
      r: 0.5 + ((i * 7) % 5) / 6,
      s: 0.004 + ((i * 3) % 7) / 900,
    }));
    const t0 = performance.now();

    const draw = (time: number) => {
      shape = page ? shapeAt(screens, hero) : hero;
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = "lighter";
      const scale = Math.min(h, w * 0.8);
      const pts = shape.path.map(([x, y]) => [x * w, y * h] as Pt);
      // The perpendicular at each point, from its neighbours.
      const perp = pts.map((p, i) => {
        const a = pts[Math.max(0, i - 1)]!;
        const b = pts[Math.min(pts.length - 1, i + 1)]!;
        const dx = b[0] - a[0];
        const dy = b[1] - a[1];
        const len = Math.hypot(dx, dy) || 1;
        return [-dy / len, dx / len] as Pt;
      });

      // A soft glow where the strands crowd together.
      const [gx, gy] = [shape.glow[0] * w, shape.glow[1] * h];
      const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, scale * 0.34);
      g.addColorStop(0, "rgba(120, 220, 255, 0.22)");
      g.addColorStop(0.4, "rgba(60, 160, 240, 0.08)");
      g.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      for (const s of strands) {
        const q = pts.map((p, k) => {
          const wob = Math.sin(time * s.speed + s.phase + k * 1.3) * shape.wobble[k]!;
          const d = s.off * shape.spread[k]! * scale + wob * (0.4 + Math.abs(s.off));
          return [p[0] + perp[k]![0] * d, p[1] + perp[k]![1] * d] as Pt;
        });
        ctx.beginPath();
        ctx.moveTo(q[0]![0], q[0]![1]);
        ctx.bezierCurveTo(q[1]![0], q[1]![1], q[2]![0], q[2]![1], q[3]![0], q[3]![1]);
        ctx.bezierCurveTo(q[4]![0], q[4]![1], q[5]![0], q[5]![1], q[6]![0], q[6]![1]);
        const [r, gg, b] = s.rgb;
        // A wide faint pass for the glow, then the thin line itself.
        ctx.strokeStyle = `rgba(${r},${gg},${b},${s.alpha * 0.12})`;
        ctx.lineWidth = 7;
        ctx.stroke();
        ctx.strokeStyle = `rgba(${r},${gg},${b},${s.alpha})`;
        ctx.lineWidth = s.width;
        ctx.stroke();

        // Light flowing along the strand: dashes that slide forward over time,
        // whether or not the page is scrolling.
        const p = s.pulse;
        if (p) {
          // A faint tail, then a short bright head at its leading end, sharing
          // one period so they travel together.
          const at = p.start + time * p.speed;
          const head = Math.min(36, p.len * 0.3);
          ctx.lineCap = "round";
          ctx.setLineDash([p.len, p.gap]);
          ctx.lineDashOffset = -at;
          ctx.strokeStyle = `rgba(${r},${gg},${b},${Math.min(0.32, s.alpha * 1.1)})`;
          ctx.lineWidth = 3;
          ctx.stroke();
          ctx.setLineDash([head, p.len + p.gap - head]);
          ctx.lineDashOffset = -(at + p.len - head);
          ctx.strokeStyle = `rgba(230,250,255,${Math.min(0.7, 0.25 + s.alpha * 1.5)})`;
          ctx.lineWidth = s.width + 0.6;
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.lineCap = "butt";
        }
      }

      // Specks of dust drifting up through the light.
      for (const d of dust) {
        const y = (((d.y - time * d.s) % 1) + 1) % 1;
        ctx.fillStyle = "rgba(190, 235, 255, 0.35)";
        ctx.beginPath();
        ctx.arc(d.x * w, y * h, d.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = "source-over";
    };

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(page ? 1.5 : 2, window.devicePixelRatio || 1);
      w = r.width;
      h = r.height;
      hero = w < 640 ? PHONE : w < 1024 ? NARROW : WIDE;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw((performance.now() - t0) / 1000);
    };

    // Behind the blur, past the hero, nobody can tell 30 from 60 frames a
    // second, and the blur is the costly part, so draw half as often there.
    let last = 0;
    const loop = (now: number) => {
      if (!page || screens < 1.1 || now - last > 30) {
        draw((now - t0) / 1000);
        last = now;
      }
      raf = requestAnimationFrame(loop);
    };
    const start = () => {
      cancelAnimationFrame(raf);
      if (!reduced && onScreen && !document.hidden) raf = requestAnimationFrame(loop);
    };

    // Past the hero the stream goes soft: blurred and dimmer, behind the text.
    const onScroll = () => {
      screens = window.scrollY / Math.max(1, window.innerHeight);
      const soft = Math.min(1, Math.max(0, (screens - 0.35) / 0.75));
      canvas.style.filter = soft > 0 ? `blur(${(soft * 14).toFixed(1)}px)` : "";
      canvas.style.opacity = String(1 - soft * 0.45);
      if (reduced) draw((performance.now() - t0) / 1000);
    };
    if (page) {
      onScroll();
      window.addEventListener("scroll", onScroll, { passive: true });
    }

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
      onScreen = !!e?.isIntersecting;
      start();
    });
    io.observe(canvas);
    document.addEventListener("visibilitychange", start);
    start();
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", start);
      window.removeEventListener("scroll", onScroll);
    };
  }, [reduced, page]);

  return <canvas ref={ref} aria-hidden="true" className={className} />;
}

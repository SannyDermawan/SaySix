import { useEffect, useRef, useState } from "react";
import { motion, useTransform, type MotionValue } from "motion/react";
import { txUrl } from "@saysix/client";
import deployment from "../../../../deployments/testnet.json" with { type: "json" };
import { useReducedMotion } from "../lib/clock.ts";
import { CODE, EASE, type Scene } from "./heroScene.tsx";

/*
 * The hero's glass window: the payment drawn as a flow, played step by step
 * (made-up data, and it says so), above the log of the real run the contract
 * did on testnet, with links to each transaction.
 */

type Box = { x: number; y: number; w: number };
type Layout = {
  width: number;
  height: number;
  nodes: Record<"code" | "till" | "yes" | "no", Box>;
  edges: { from: [number, number]; to: [number, number]; dir: "h" | "v" }[];
  labels: { text: string; x: number; y: number }[];
  tag: { x: number; y: number };
};

const H = 62;

const WIDE: Layout = {
  width: 620,
  height: 236,
  nodes: {
    code: { x: 0, y: 87, w: 172 },
    till: { x: 220, y: 87, w: 170 },
    yes: { x: 446, y: 10, w: 174 },
    no: { x: 446, y: 164, w: 174 },
  },
  edges: [
    { from: [172, 118], to: [220, 118], dir: "h" },
    { from: [390, 118], to: [446, 41], dir: "h" },
    { from: [390, 118], to: [446, 195], dir: "h" },
  ],
  labels: [
    { text: "match", x: 393, y: 64 },
    { text: "else", x: 398, y: 158 },
  ],
  tag: { x: 458, y: 84 },
};

const NARROW: Layout = {
  width: 340,
  height: 268,
  nodes: {
    code: { x: 0, y: 0, w: 162 },
    till: { x: 178, y: 0, w: 162 },
    yes: { x: 0, y: 160, w: 162 },
    no: { x: 178, y: 160, w: 162 },
  },
  edges: [
    { from: [162, 31], to: [178, 31], dir: "h" },
    { from: [259, 62], to: [81, 160], dir: "v" },
    { from: [259, 62], to: [259, 160], dir: "v" },
  ],
  labels: [
    { text: "match", x: 132, y: 100 },
    { text: "else", x: 268, y: 100 },
  ],
  tag: { x: 0, y: 236 },
};

function edgePath({ from: [x1, y1], to: [x2, y2], dir }: Layout["edges"][number]) {
  if (dir === "h") {
    const mx = (x1 + x2) / 2;
    return `M${x1} ${y1} C${mx} ${y1} ${mx} ${y2} ${x2} ${y2}`;
  }
  const my = (y1 + y2) / 2;
  return `M${x1} ${y1} C${x1} ${my} ${x2} ${my} ${x2} ${y2}`;
}

const CALLS = ["open_code", "charge", "approve"] as const;
const RUN = (deployment.demoTxs as { label: string; hash: string }[]).map((t, i) => ({
  call: CALLS[i] ?? "call",
  label: t.label,
  hash: t.hash,
}));

function statusOf(scene: Scene) {
  if (scene.phase === "code") return "code open";
  if (scene.phase === "typing") return `till typed ${scene.typed}/6`;
  if (scene.phase === "approve") return "waiting on a yes";
  return "paid";
}

/** Which edge carries the payment at this step. */
function liveEdge(scene: Scene) {
  if (scene.phase === "typing") return 0;
  if (scene.phase === "approve") return 1;
  return -1;
}

export function HeroFlow({
  scene,
  px,
  py,
  onAdvance,
}: {
  scene: Scene;
  px: MotionValue<number>;
  py: MotionValue<number>;
  onAdvance: () => void;
}) {
  const reduced = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const [inner, setInner] = useState(600);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setInner(e?.contentRect.width ?? 600));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const L = inner < 520 ? NARROW : WIDE;
  const k = Math.min(1.15, inner / L.width);

  // The window leans back and follows the pointer a little.
  const rotateY = useTransform(px, (v) => -10 + v * 7);
  const rotateX = useTransform(py, (v) => 5 - v * 5);

  const active = {
    code: scene.phase === "code" || scene.phase === "typing",
    till: scene.phase === "typing",
    yes: scene.phase === "approve" || scene.phase === "paid",
    no: false,
  };
  const paid = scene.phase === "paid";
  const edge = liveEdge(scene);
  const runRow = scene.phase === "code" ? 0 : scene.phase === "typing" ? 1 : 2;

  return (
    <div className="[perspective:1600px]">
      <motion.div
        style={reduced || L === NARROW ? undefined : { rotateY, rotateX }}
        className="glass relative cursor-pointer overflow-hidden rounded-[20px] lg:origin-left"
        onClick={onAdvance}
      >
        <div className="flex items-center justify-between gap-3 border-b border-white/[0.06] px-5 py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <span className="truncate text-[13px] text-white/70">Coffee, 5 XLM</span>
            <span className="hidden font-mono text-[11px] text-faint sm:inline">example / 3 calls</span>
          </div>
          <span
            className={`flex shrink-0 items-center gap-2 font-mono text-[11.5px] ${paid ? "text-paid" : "text-accent-solid"}`}
            aria-live="polite"
          >
            <span className={`size-1.5 rounded-full ${paid ? "bg-paid" : "animate-pulse bg-accent-solid"}`} />
            {statusOf(scene)}
          </span>
        </div>

        <div ref={box} className="px-5 pb-2 pt-6">
          <div className="overflow-hidden" style={{ height: L.height * k, width: L.width * k }}>
            <div
              className="relative origin-top-left"
              style={{ width: L.width, height: L.height, transform: `scale(${k})` }}
            >
              <svg
                className="absolute inset-0 overflow-visible"
                width={L.width}
                height={L.height}
                aria-hidden="true"
              >
                {L.edges.map((e, i) => {
                  const d = edgePath(e);
                  const on = i === edge || (paid && i === 1);
                  return (
                    <g key={i}>
                      <path
                        d={d}
                        fill="none"
                        stroke={on ? "rgb(95 212 244 / 0.8)" : "rgb(255 255 255 / 0.14)"}
                        strokeWidth={1.2}
                        style={{ transition: "stroke 300ms" }}
                      />
                      <circle cx={e.from[0]} cy={e.from[1]} r={2.2} fill="rgb(255 255 255 / 0.5)" />
                      <circle cx={e.to[0]} cy={e.to[1]} r={2.2} fill="rgb(255 255 255 / 0.5)" />
                      {i === edge && !reduced && (
                        <circle r={3.2} fill="#bff0ff">
                          <animateMotion dur="0.9s" repeatCount="indefinite" path={d} />
                        </circle>
                      )}
                    </g>
                  );
                })}
              </svg>
              {L.labels.map((l) => (
                <span
                  key={l.text}
                  className="absolute rounded-[5px] border border-white/10 bg-[#121416] px-1.5 py-px font-mono text-[10.5px] text-white/55"
                  style={{ left: l.x, top: l.y }}
                >
                  {l.text}
                </span>
              ))}

              <Node box={L.nodes.code} active={active.code} title="Phone shows a code">
                <span className="flex gap-[3px] font-mono text-[15px] font-medium tracking-[0.02em]">
                  {CODE.split("").map((d, i) => (
                    <span
                      key={i}
                      className={`transition-colors duration-300 ${i === 3 ? "ml-1.5" : ""} ${
                        i < scene.typed ? "text-accent-solid" : "text-white/85"
                      }`}
                    >
                      {d}
                    </span>
                  ))}
                </span>
              </Node>
              <Node box={L.nodes.till} active={active.till} title="Till types it in">
                <span className="font-mono text-[11px] text-white/40">5 XLM to SaySix</span>
              </Node>
              <Node
                box={L.nodes.yes}
                active={active.yes}
                tone={paid ? "paid" : "accent"}
                title={paid ? "Paid on testnet" : "Ask for your yes"}
              >
                <span className={`font-mono text-[11px] ${paid ? "text-paid/80" : "text-white/40"}`}>
                  {paid ? "ledger confirmed" : "waiting on a yes"}
                </span>
              </Node>
              <Node box={L.nodes.no} active={false} title="Nothing moves">
                <span className="font-mono text-[11px] text-white/40">no, or 60 s pass</span>
              </Node>
              <span
                className="absolute flex items-center gap-1.5 rounded-[6px] border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 font-mono text-[10.5px] text-white/45"
                style={{ left: L.tag.x, top: L.tag.y }}
              >
                <span className="size-1 rounded-full bg-white/40" />
                60 s to say yes
              </span>
            </div>
          </div>
        </div>

        <div className="border-t border-white/[0.06] px-5 pb-4 pt-3.5">
          <p className="micro-label">last real run on testnet</p>
          <ul className="mt-2.5 space-y-1.5">
            {RUN.map((r, i) => (
              <motion.li
                key={r.hash}
                initial={reduced ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.9 + i * 0.12, ease: EASE }}
                className="grid grid-cols-[10px_88px_minmax(0,1fr)_auto] items-center gap-2 font-mono text-[11.5px]"
              >
                <span
                  className={`size-1.5 rounded-full transition-colors duration-300 ${
                    i === runRow ? (paid ? "bg-paid" : "bg-accent-solid") : "bg-white/25"
                  }`}
                  aria-hidden="true"
                />
                <span className={i === runRow ? "text-white/85" : "text-white/50"}>{r.call}</span>
                <span className="truncate text-white/40">{r.label.toLowerCase()}</span>
                <a
                  href={txUrl(r.hash)}
                  target="_blank"
                  rel="noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="text-white/45 transition-colors hover:text-white"
                >
                  {r.hash.slice(0, 6)}… ↗
                </a>
              </motion.li>
            ))}
          </ul>
        </div>
      </motion.div>
    </div>
  );
}

function Node({
  box,
  active,
  tone = "accent",
  title,
  children,
}: {
  box: Box;
  active: boolean;
  tone?: "accent" | "paid";
  title: string;
  children: React.ReactNode;
}) {
  const ring =
    active && tone === "paid"
      ? "shadow-[inset_0_0_0_1px_rgb(61_214_140/0.55),0_0_24px_-6px_rgb(61_214_140/0.45)]"
      : active
        ? "shadow-[inset_0_0_0_1px_rgb(95_212_244/0.55),0_0_24px_-6px_rgb(95_212_244/0.45)]"
        : "shadow-[inset_0_0_0_1px_rgb(255_255_255/0.08)]";
  return (
    <div
      className={`absolute flex flex-col justify-center gap-1 rounded-[11px] bg-[#111315]/90 px-3.5 transition-shadow duration-300 ${ring}`}
      style={{ left: box.x, top: box.y, width: box.w, height: H }}
    >
      <span className="text-[13px] font-medium leading-4 text-white/90">{title}</span>
      {children}
    </div>
  );
}

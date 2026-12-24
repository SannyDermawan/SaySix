import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { animate, motion, useMotionValue } from "motion/react";
import { Logo } from "../components/Logo";

const GITHUB = "https://github.com/SannyDermawan/SaySix";

const NAV = [
  { label: "How it works", id: "how", icon: FlowIcon },
  { label: "Try to cheat", id: "cheat", icon: ShieldIcon },
  { label: "Where it fits", id: "fits", icon: GridIcon },
  { label: "Bayarin", id: "bayarin", icon: GlobeIcon },
  { label: "Business", id: "plan", icon: CoinIcon },
  { label: "Proof", id: "proof", icon: CheckIcon },
] as const;

const PILL_SPRING = { type: "spring", stiffness: 480, damping: 36, mass: 0.7 } as const;

/**
 * A floating pill nav. Transparent over the hero; once the page scrolls it
 * shrinks into a glass bar and a light pill slides to the section in view.
 */
export function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);

  // One pill for all links, always mounted, so it can slide between links and
  // shrink out in place when no section is active (back on the hero).
  const linkRefs = useRef<Partial<Record<string, HTMLAnchorElement | null>>>({});
  const pillX = useMotionValue(0);
  const pillWidth = useMotionValue(0);
  const pillVisible = scrolled && activeId !== null;
  const wasPillVisible = useRef(false);

  useLayoutEffect(() => {
    const link = activeId ? linkRefs.current[activeId] : null;
    if (link) {
      if (wasPillVisible.current && pillVisible) {
        animate(pillX, link.offsetLeft, PILL_SPRING);
        animate(pillWidth, link.offsetWidth, PILL_SPRING);
      } else {
        pillX.set(link.offsetLeft);
        pillWidth.set(link.offsetWidth);
      }
    }
    wasPillVisible.current = pillVisible;
  }, [activeId, pillVisible, pillX, pillWidth]);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 10);
      let current: string | null = null;
      for (const { id } of NAV) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top - 140 <= 0) current = id;
      }
      setActiveId(current);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div
      className={`fixed inset-x-0 top-0 z-50 flex justify-center px-3 transition-[padding] duration-500 ease-out ${
        scrolled ? "pt-[18px]" : "pt-6"
      }`}
    >
      <nav
        aria-label="Main"
        className={`relative flex w-full items-center justify-between overflow-hidden rounded-full border transition-all duration-500 ease-out ${
          scrolled
            ? "h-[58px] max-w-[1160px] border-white/15 bg-white/[0.03] px-2 shadow-[0_12px_40px_-16px_rgba(0,0,0,.45)] backdrop-blur-xl backdrop-saturate-150 md:pl-3 md:pr-2.5"
            : "h-[68px] max-w-[1280px] border-transparent bg-transparent px-1 shadow-none"
        }`}
      >
        <Link to="/" className="relative z-10 flex shrink-0 items-center gap-2.5 pl-1">
          <Logo size={26} />
          <span className="text-[16px] font-semibold tracking-[-0.01em] text-text">SaySix</span>
        </Link>

        {/* Centred on the nav itself, so a wider right-hand group never pulls it off centre. */}
        <div
          className={`absolute left-1/2 z-10 hidden -translate-x-1/2 items-center transition-all duration-500 ease-out lg:flex ${
            scrolled ? "gap-1" : "gap-2"
          }`}
        >
          <motion.span
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-0 h-full rounded-full bg-text"
            style={{ x: pillX, width: pillWidth }}
            initial={false}
            animate={pillVisible ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.6 }}
            transition={PILL_SPRING}
          />
          {NAV.map(({ label, id, icon: Icon }) => {
            const active = activeId === id;
            return (
              <a
                key={id}
                ref={(el) => {
                  linkRefs.current[id] = el;
                }}
                href={`#${id}`}
                aria-current={active ? "location" : undefined}
                className={`relative flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-2 text-[13.5px] transition-colors duration-300 xl:px-3.5 ${
                  active
                    ? `font-medium ${scrolled ? "text-on-primary" : "text-text"}`
                    : "text-muted hover:text-text"
                }`}
              >
                {/* Icons only where six links still fit on one line beside the logo and the till button. */}
                <Icon className="hidden size-3.5 xl:block" />
                {label}
              </a>
            );
          })}
        </div>

        <div className="relative z-10 flex shrink-0 items-center gap-3 pr-1 md:gap-4">
          <a
            href={GITHUB}
            target="_blank"
            rel="noreferrer"
            aria-label="SaySix on GitHub"
            className="grid size-9 place-items-center rounded-full text-muted transition-colors hover:text-text"
          >
            <GitHubIcon className="size-[18px]" />
          </a>
          <Link
            to="/till"
            className="group flex items-center gap-2 rounded-full bg-text py-1.5 pl-4 pr-1.5 text-[13.5px] font-medium text-on-primary transition hover:-translate-y-px hover:bg-white"
          >
            Open the till
            <span className="flex size-6 items-center justify-center rounded-full bg-on-primary text-text transition-transform group-hover:translate-x-0.5">
              <ArrowIcon className="size-3" />
            </span>
          </Link>
        </div>
      </nav>
    </div>
  );
}

type IconProps = { className?: string };
const LINE = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.3,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

function CoinIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 16 16" {...LINE} className={className} aria-hidden="true">
      <circle cx="8" cy="8" r="6" />
      <path d="M10 5.8H7.2a1.2 1.2 0 0 0 0 2.4h1.6a1.2 1.2 0 0 1 0 2.4H6" />
      <path d="M8 4.4v1.4M8 10.6V12" />
    </svg>
  );
}

function GlobeIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 16 16" {...LINE} className={className} aria-hidden="true">
      <circle cx="8" cy="8" r="6.2" />
      <path d="M1.8 8h12.4" />
      <path d="M8 1.8c1.7 1.8 2.5 3.9 2.5 6.2S9.7 12.4 8 14.2C6.3 12.4 5.5 10.3 5.5 8S6.3 3.6 8 1.8Z" />
    </svg>
  );
}

function GridIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
      <rect x="1.5" y="1.5" width="5" height="5" rx="1.2" fill="currentColor" />
      <rect x="9.5" y="1.5" width="5" height="5" rx="1.2" fill="currentColor" opacity=".55" />
      <rect x="1.5" y="9.5" width="5" height="5" rx="1.2" fill="currentColor" opacity=".55" />
      <rect x="9.5" y="9.5" width="5" height="5" rx="1.2" fill="currentColor" opacity=".85" />
    </svg>
  );
}

function FlowIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 16 16" {...LINE} className={className} aria-hidden="true">
      <circle cx="2.6" cy="8" r="1.3" />
      <circle cx="8" cy="8" r="1.3" />
      <circle cx="13.4" cy="8" r="1.3" />
      <path d="M3.9 8H6.7M9.3 8H12.1" />
    </svg>
  );
}

function ShieldIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 16 16" {...LINE} className={className} aria-hidden="true">
      <path d="M8 1.8 3 3.6v4c0 3 2 5 5 6.6 3-1.6 5-3.6 5-6.6v-4L8 1.8Z" />
      <path d="m5.9 8 1.5 1.5L10.3 6.6" />
    </svg>
  );
}

function CheckIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 16 16" {...LINE} className={className} aria-hidden="true">
      <circle cx="8" cy="8" r="6.2" />
      <path d="m5.4 8.2 1.8 1.8 3.4-3.6" />
    </svg>
  );
}

function ArrowIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 12 12" {...LINE} strokeWidth={1.4} className={className} aria-hidden="true">
      <path d="M3 6h6" />
      <path d="M6.5 3.5 9 6l-2.5 2.5" />
    </svg>
  );
}

function GitHubIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" className={className} aria-hidden="true">
      <path d="M8 .2a8 8 0 0 0-2.5 15.6c.4 0 .5-.2.5-.4v-1.5c-2.2.5-2.7-1-2.7-1-.4-.9-.9-1.2-.9-1.2-.7-.5.1-.5.1-.5.8.1 1.2.8 1.2.8.7 1.3 1.9.9 2.3.7.1-.5.3-.9.5-1.1-1.8-.2-3.6-.9-3.6-4 0-.9.3-1.6.8-2.1-.1-.2-.4-1 .1-2.1 0 0 .7-.2 2.2.8a7.5 7.5 0 0 1 4 0c1.5-1 2.2-.8 2.2-.8.4 1.1.2 1.9.1 2.1.5.6.8 1.3.8 2.1 0 3.1-1.9 3.8-3.6 4 .3.3.6.8.6 1.5v2.2c0 .2.1.5.6.4A8 8 0 0 0 8 .2Z" />
    </svg>
  );
}

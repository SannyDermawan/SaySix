import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

const GITHUB = "https://github.com/SannyDermawan/SaySix";

export function Header() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <header
      className={`sticky top-0 z-40 border-b transition-[background-color,border-color,height] duration-[220ms] ease-out ${
        scrolled ? "border-line bg-black/80 backdrop-blur-md" : "border-transparent bg-transparent"
      }`}
    >
      <div
        className={`mx-auto flex max-w-content items-center justify-between px-5 transition-[height] duration-[220ms] sm:px-8 ${scrolled ? "h-14" : "h-16"}`}
      >
        <Link to="/" className="flex items-center gap-2 text-[15px] font-semibold tracking-[-0.2px]">
          <span
            className="grid size-6 place-items-center rounded-[7px] bg-accent font-mono text-[13px] font-bold text-on-accent"
            aria-hidden="true"
          >
            6
          </span>
          SaySix
        </Link>
        <nav className="flex items-center gap-1 text-small" aria-label="Main">
          <a
            href="#how"
            className="hidden rounded-full px-3 py-1.5 text-muted transition-colors duration-[100ms] ease-link hover:bg-white/[0.08] hover:text-text sm:block"
          >
            How it works
          </a>
          <a
            href="#cheat"
            className="hidden rounded-full px-3 py-1.5 text-muted transition-colors duration-[100ms] ease-link hover:bg-white/[0.08] hover:text-text sm:block"
          >
            Safety
          </a>
          <a
            href={GITHUB}
            target="_blank"
            rel="noreferrer"
            className="rounded-full px-3 py-1.5 text-muted transition-colors duration-[100ms] ease-link hover:bg-white/[0.08] hover:text-text"
          >
            GitHub
          </a>
          <Link
            to="/till"
            className="ml-1 inline-flex h-8 items-center rounded-[8px] border border-line-strong bg-surface-3 px-3 font-medium text-text transition-colors duration-[150ms] hover:bg-[#202124]"
          >
            Open the till
          </Link>
        </nav>
      </div>
    </header>
  );
}

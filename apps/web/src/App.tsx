import { lazy, Suspense, useEffect, useLayoutEffect, useRef } from "react";
import { BrowserRouter, Route, Routes, useLocation, useNavigationType } from "react-router-dom";
import { Landing } from "./pages/Landing.tsx";

const loadPay = () => import("./pages/Pay.tsx");
const loadTill = () => import("./pages/Till.tsx");
const PayPage = lazy(() => loadPay().then((m) => ({ default: m.PayPage })));
const TillPage = lazy(() => loadTill().then((m) => ({ default: m.TillPage })));

/**
 * A new page starts at the top. Browser back and forward keep their place, and a
 * link to a section (#proof) is left to the page that has it.
 */
function ScrollToTop() {
  const { pathname, hash } = useLocation();
  const type = useNavigationType();
  const first = useRef(true);
  useLayoutEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (type === "POP" || hash) return;
    window.scrollTo(0, 0);
  }, [pathname, hash, type]);
  return null;
}

/**
 * Fetch the two app pages while the browser is idle, so opening one from the
 * landing page shows it at once instead of an empty screen while it loads.
 */
function usePrefetchPages() {
  useEffect(() => {
    const run = () => {
      void loadPay().catch(() => undefined);
      void loadTill().catch(() => undefined);
    };
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(run, { timeout: 4000 });
      return () => window.cancelIdleCallback(id);
    }
    const id = setTimeout(run, 2000);
    return () => clearTimeout(id);
  }, []);
}

export function App() {
  usePrefetchPages();
  return (
    <BrowserRouter>
      <ScrollToTop />
      {/* Same colour as the page; the page then fades in over it, so nothing flashes. */}
      <Suspense fallback={<div className="min-h-dvh bg-bg" />}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/pay" element={<PayPage />} />
          <Route path="/till" element={<TillPage />} />
          <Route path="*" element={<Landing />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

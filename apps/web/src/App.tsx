import { lazy, Suspense } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Landing } from "./pages/Landing.tsx";

const PayPage = lazy(() => import("./pages/Pay.tsx").then((m) => ({ default: m.PayPage })));
const TillPage = lazy(() => import("./pages/Till.tsx").then((m) => ({ default: m.TillPage })));

export function App() {
  return (
    <BrowserRouter>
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

import { Ribbons } from "../components/Ribbons.tsx";
import { Header } from "../sections/Header.tsx";
import { Hero } from "../sections/Hero.tsx";
import { LiveDemo } from "../sections/LiveDemo.tsx";
import { HowItWorks } from "../sections/HowItWorks.tsx";
import { TryToCheat } from "../sections/TryToCheat.tsx";
import { WhereItFits } from "../sections/WhereItFits.tsx";
import { Bayarin } from "../sections/Bayarin.tsx";
import { BusinessPlan } from "../sections/BusinessPlan.tsx";
import { Proof } from "../sections/Proof.tsx";
import { Closing } from "../sections/Closing.tsx";
import { Footer } from "../sections/Footer.tsx";

export function Landing() {
  return (
    <>
      <Ribbons page className="pointer-events-none fixed inset-0 -z-10 h-full w-full" />
      <Header />
      <main>
        <Hero />
        <LiveDemo />
        <HowItWorks />
        <TryToCheat />
        <WhereItFits />
        <Bayarin />
        <BusinessPlan />
        <Proof />
        <Closing />
      </main>
      <Footer />
    </>
  );
}

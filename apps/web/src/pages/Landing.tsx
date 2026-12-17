import { Header } from "../sections/Header.tsx";
import { Hero } from "../sections/Hero.tsx";
import { LiveDemo } from "../sections/LiveDemo.tsx";
import { HowItWorks } from "../sections/HowItWorks.tsx";
import { TryToCheat } from "../sections/TryToCheat.tsx";
import { WhereItFits } from "../sections/WhereItFits.tsx";
import { Proof } from "../sections/Proof.tsx";
import { Closing } from "../sections/Closing.tsx";
import { Footer } from "../sections/Footer.tsx";

export function Landing() {
  return (
    <>
      <Header />
      <main>
        <Hero />
        <LiveDemo />
        <HowItWorks />
        <TryToCheat />
        <WhereItFits />
        <Proof />
        <Closing />
      </main>
      <Footer />
    </>
  );
}

import ActivityPreview from "../components/ActivityPreview";
import CtaBand from "../components/CtaBand";
import Hero from "../components/Hero";
import HowItWorks from "../components/HowItWorks";
import ResultCards from "../components/ResultCards";
import TrustStrip from "../components/TrustStrip";
import WhyBlockchain from "../components/WhyBlockchain";
import { useDocumentTitle } from "../lib/hooks";

export default function Home() {
  useDocumentTitle("");
  return (
    <>
      <Hero />
      <TrustStrip />
      <HowItWorks />
      <ResultCards />
      <WhyBlockchain />
      <ActivityPreview />
      <CtaBand />
    </>
  );
}

import { Navigation } from "@/components/Navigation";
import { Hero } from "@/components/Hero";
import { Features } from "@/components/Features";
import { Stats } from "@/components/Stats";
import { Capabilities } from "@/components/Capabilities";
import { AIAgenticSection } from "@/components/AIAgenticSection";
import { Blog } from "@/components/Blog";
import { FAQ } from "@/components/FAQ";
import { CTA } from "@/components/CTA";
import { Footer } from "@/components/Footer";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <Hero />
      <Features />
      <Stats />
      <Capabilities />
      <AIAgenticSection />
      <Blog />
      <FAQ />
      <CTA />
      <Footer />
    </div>
  );
};

export default Index;

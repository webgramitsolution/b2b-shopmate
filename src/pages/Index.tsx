import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { HeroSection } from "@/components/home/HeroSection";
import { CategoriesSection } from "@/components/home/CategoriesSection";
import { FeaturedProducts } from "@/components/home/FeaturedProducts";
import { DynamicProductSections } from "@/components/home/DynamicProductSections";
import { TrustSection } from "@/components/home/TrustSection";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="pt-0">
        <HeroSection />
        <CategoriesSection />
        <FeaturedProducts />
        <DynamicProductSections />
      </main>
      <TrustSection />
      <Footer />
    </div>
  );
};

export default Index;

import { useState, useCallback } from "react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { HeroSection } from "@/components/home/HeroSection";
import { CategoriesSection } from "@/components/home/CategoriesSection";
import { FeaturedProducts } from "@/components/home/FeaturedProducts";
import { DynamicProductSections } from "@/components/home/DynamicProductSections";
import { TrustSection } from "@/components/home/TrustSection";
import { ReconnectBanner } from "@/components/home/ReconnectBanner";
import { SEOHead, SchemaGenerators } from "@/components/SEOHead";

const Index = () => {
  const siteUrl = window.location.origin;
  const [failedSections, setFailedSections] = useState<Set<string>>(new Set());

  const onFetchStatus = useCallback((section: string, failed: boolean) => {
    setFailedSections(prev => {
      const next = new Set(prev);
      if (failed) next.add(section);
      else next.delete(section);
      return next;
    });
  }, []);

  const jsonLd = [
    SchemaGenerators.organization("Fitting Cart", siteUrl),
    SchemaGenerators.website("Fitting Cart", siteUrl),
    SchemaGenerators.localBusiness({
      name: "Fitting Cart - Industrial Hardware Store",
      url: siteUrl,
    }),
  ];

  return (
    <div className="min-h-screen bg-background">
      <SEOHead
        title="Fitting Cart - Industrial Hardware Store | Wholesale & Retail"
        description="India's trusted industrial hardware store. Shop fittings, tools, machinery at wholesale and retail prices. Get bulk quotes instantly."
        keywords="Fitting Cart, industrial hardware, wholesale, retail, fittings, tools, machinery, equipment, bulk orders, India"
        jsonLd={jsonLd}
      />
      <Header />
      <ReconnectBanner visible={failedSections.size > 0} />
      <main className="pt-0">
        <HeroSection onFetchStatus={onFetchStatus} />
        <CategoriesSection onFetchStatus={onFetchStatus} />
        <FeaturedProducts onFetchStatus={onFetchStatus} />
        <DynamicProductSections onFetchStatus={onFetchStatus} />
      </main>
      <TrustSection />
      <Footer />
    </div>
  );
};

export default Index;

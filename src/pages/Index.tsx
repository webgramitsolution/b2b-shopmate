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
    SchemaGenerators.organization("VendorHub", siteUrl),
    SchemaGenerators.website("VendorHub", siteUrl),
    SchemaGenerators.localBusiness({
      name: "VendorHub - Industrial B2B Marketplace",
      url: siteUrl,
    }),
  ];

  return (
    <div className="min-h-screen bg-background">
      <SEOHead
        title="VendorHub - Industrial B2B Marketplace | Wholesale & Retail"
        description="India's leading B2B industrial marketplace. Shop machinery, electronics, tools at wholesale and retail prices. Get bulk quotes instantly."
        keywords="B2B marketplace, wholesale, retail, industrial products, machinery, electronics, tools, equipment, bulk orders, India"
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

import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { HeroSection } from "@/components/home/HeroSection";
import { CategoriesSection } from "@/components/home/CategoriesSection";
import { FeaturedProducts } from "@/components/home/FeaturedProducts";
import { DynamicProductSections } from "@/components/home/DynamicProductSections";
import { TrustSection } from "@/components/home/TrustSection";
import { SEOHead, SchemaGenerators } from "@/components/SEOHead";

const Index = () => {
  const siteUrl = window.location.origin;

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

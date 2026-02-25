import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Cog, Cpu, Wrench, Boxes, Package, Zap, 
  Factory, Settings, HardHat, Gauge, Truck, Shield,
  Layers, PenTool, CircuitBoard, Bolt, Pipette, Hammer,
  Drill, Scale, Plug, Ruler, Box, Warehouse
} from "lucide-react";

interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
}

const iconList = [
  Cog, Cpu, Wrench, Boxes, Package, Zap, 
  Factory, Settings, HardHat, Gauge, Truck, Shield,
  Layers, PenTool, CircuitBoard, Bolt, Pipette, Hammer,
  Drill, Scale, Plug, Ruler, Box, Warehouse,
];

const defaultCategories = [
  "Building & Construction", "Electrical Equipment", "Industrial Machinery", "Hardware & Tools",
  "Pipes & Fittings", "Safety & Security", "Paints & Coatings", "Furniture & Interiors",
  "Glass & Ceramics", "Steel & Metals",
  "Cement & Concrete", "HVAC & Ventilation", "Plumbing & Sanitary", "Flooring & Tiles",
  "Doors & Windows", "Roofing & Waterproofing", "Lighting & Fixtures", "Kitchen & Appliances",
  "Bathroom Fittings", "Solar & Renewables",
];

interface CategoriesSectionProps {
  onFetchStatus?: (section: string, failed: boolean) => void;
}

export function CategoriesSection({ onFetchStatus }: CategoriesSectionProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [showSection, setShowSection] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const fetchData = async () => {
      for (let attempt = 1; attempt <= 3; attempt += 1) {
        try {
          const { data: settings, error: settingsError } = await supabase
            .from("site_settings")
            .select("value")
            .eq("key", "homepage")
            .maybeSingle();

          if (!isMounted) return;

          if (!settingsError && settings?.value) {
            const v = settings.value as any;
            if (v.show_categories === false) {
              setShowSection(false);
              setLoading(false);
              return;
            }
          }

          const { data, error } = await supabase
            .from("categories")
            .select("*")
            .eq("is_active", true)
            .eq("show_on_homepage", true)
            .is("parent_id", null)
            .order("sort_order")
            .limit(22);

          if (!isMounted) return;

          setCategories(data || []);

          if (!error) {
            onFetchStatus?.("categories", false);
            setLoading(false);
            return;
          }

          if (attempt < 3) {
            await new Promise((resolve) => setTimeout(resolve, attempt * 500));
          }
        } catch (error) {
          console.error("Categories fetch failed:", error);
          onFetchStatus?.("categories", true);
          if (attempt < 3) {
            await new Promise((resolve) => setTimeout(resolve, attempt * 500));
          }
        }
      }

      if (isMounted) {
        setLoading(false);
      }
    };

    fetchData();

    return () => {
      isMounted = false;
    };
  }, []);

  if (!showSection && !loading) return null;

  const displayCategories = categories.length > 0 
    ? categories 
    : defaultCategories.map((name, idx) => ({ 
        id: `default-${idx}`, name, 
        slug: name.toLowerCase().replace(/\s+/g, '-'), 
        description: null, image_url: null 
      }));

  // Desktop: 11 top + 11 bottom. Mobile: show 20 (4 cols = 5 rows of 4)
  const topRow = displayCategories.slice(0, 11);
  const bottomRow = displayCategories.slice(11, 22);

  const renderCard = (cat: Category, idx: number) => {
    const IconComponent = iconList[idx % iconList.length];
    return (
      <motion.div
        key={cat.id}
        initial={{ opacity: 0, y: 15 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.25, delay: idx * 0.02 }}
      >
        <Link
          to={`/products?category=${cat.slug}`}
          className="group flex flex-col items-center text-center gap-2 p-2.5 sm:p-3 rounded-xl border border-border bg-card hover:shadow-md hover:border-primary/30 transition-all"
        >
          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-primary flex items-center justify-center group-hover:scale-105 transition-transform shadow-sm">
            <IconComponent className="h-5 w-5 sm:h-5.5 sm:w-5.5" strokeWidth={1.5} style={{ color: 'hsl(var(--primary-foreground))' }} />
          </div>
          <span className="text-[10px] sm:text-xs font-medium text-foreground leading-tight line-clamp-2 max-w-[90px]">
            {cat.name}
          </span>
        </Link>
      </motion.div>
    );
  };

  // On mobile, merge all and show max 20
  const mobileCategories = displayCategories.slice(0, 20);

  return (
    <section className="py-6 sm:py-8 bg-background">
      <div className="container mx-auto px-3 sm:px-4">
        <div className="flex items-center justify-between mb-5 sm:mb-6">
          <h2 className="text-lg sm:text-xl md:text-2xl font-display font-bold text-foreground">
            Popular Categories
          </h2>
          <Link to="/products" className="text-accent font-medium text-sm hover:underline flex items-center gap-1">
            Explore All <span className="text-base">›</span>
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-11 gap-3">
            {[...Array(11)].map((_, i) => (
              <div key={i} className="flex flex-col items-center gap-2 p-3">
                <Skeleton className="w-12 h-12 rounded-full" />
                <Skeleton className="h-3 w-14" />
              </div>
            ))}
          </div>
        ) : (
          <>
            {/* Desktop: 11 + 11 rows */}
            <div className="hidden md:block space-y-3">
              <div className="grid grid-cols-11 gap-2">
                {topRow.map((cat, idx) => renderCard(cat as Category, idx))}
              </div>
              {bottomRow.length > 0 && (
                <div className="grid grid-cols-11 gap-2">
                  {bottomRow.map((cat, idx) => renderCard(cat as Category, idx + 11))}
                </div>
              )}
            </div>
            {/* Mobile: 4 cols, show 20 */}
            <div className="md:hidden grid grid-cols-4 gap-2">
              {mobileCategories.map((cat, idx) => renderCard(cat as Category, idx))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}

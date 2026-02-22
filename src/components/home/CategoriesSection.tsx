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
  "Industrial", "Electronics", "Tools", "Raw Materials",
  "Packaging", "Electrical", "Heavy Equipment", "Automation", 
  "Safety Gear", "Instruments", "Logistics", "Protection", 
  "Materials", "Precision", "Components", "Hardware",
  "Chemicals", "Construction", "Power Tools", "Measuring",
];

export function CategoriesSection() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [showSection, setShowSection] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      const { data: settings } = await supabase.from("site_settings").select("value").eq("key", "homepage").maybeSingle();
      if (settings?.value) {
        const v = settings.value as any;
        if (v.show_categories === false) {
          setShowSection(false);
          setLoading(false);
          return;
        }
      }

      const { data } = await supabase
        .from("categories")
        .select("*")
        .eq("is_active", true)
        .eq("show_on_homepage", true)
        .is("parent_id", null)
        .order("sort_order")
        .limit(20);
      
      setCategories(data || []);
      setLoading(false);
    };
    fetchData();
  }, []);

  if (!showSection && !loading) return null;

  const displayCategories = categories.length > 0 
    ? categories 
    : defaultCategories.map((name, idx) => ({ 
        id: `default-${idx}`, name, 
        slug: name.toLowerCase().replace(/\s+/g, '-'), 
        description: null, image_url: null 
      }));

  const topRow = displayCategories.slice(0, 10);
  const bottomRow = displayCategories.slice(10, 20);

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
          className="group flex flex-col items-center text-center gap-2"
        >
          <div className="w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-full bg-primary flex items-center justify-center group-hover:bg-primary-light transition-colors shadow-sm">
            <IconComponent className="h-7 w-7 sm:h-8 sm:w-8 text-primary-foreground" strokeWidth={1.5} />
          </div>
          <span className="text-[11px] sm:text-xs font-medium text-foreground leading-tight line-clamp-2 max-w-[80px]">
            {cat.name}
          </span>
        </Link>
      </motion.div>
    );
  };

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
          <div className="space-y-6">
            <div className="flex gap-6 justify-between overflow-hidden">
              {[...Array(10)].map((_, i) => (
                <div key={i} className="flex flex-col items-center gap-2">
                  <Skeleton className="w-16 h-16 rounded-full" />
                  <Skeleton className="h-3 w-14" />
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Row 1 */}
            <div className="bg-card rounded-xl border border-border p-4 sm:p-5">
              <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-10 gap-y-5 gap-x-3 justify-items-center">
                {topRow.map((cat, idx) => renderCard(cat as Category, idx))}
              </div>
            </div>
            {/* Row 2 */}
            {bottomRow.length > 0 && (
              <div className="bg-card rounded-xl border border-border p-4 sm:p-5">
                <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-10 gap-y-5 gap-x-3 justify-items-center">
                  {bottomRow.map((cat, idx) => renderCard(cat as Category, idx + 10))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

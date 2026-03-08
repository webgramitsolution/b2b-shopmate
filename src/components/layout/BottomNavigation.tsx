import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { Home, Grid3X3, ShoppingCart, User, FileText, MessageSquare, HelpCircle, Truck } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  Home,
  Grid3X3,
  ShoppingCart,
  User,
  FileText,
  MessageSquare,
  HelpCircle,
  Truck,
};

interface BottomMenuItem {
  type: "page" | "category";
  id: string;
  label: string;
  icon: string;
  path: string;
  enabled: boolean;
}

const defaultItems: BottomMenuItem[] = [
  { type: "page", id: "home", label: "Home", icon: "Home", path: "/", enabled: true },
  { type: "page", id: "shop", label: "Shop", icon: "Grid3X3", path: "/products", enabled: true },
  { type: "page", id: "cart", label: "Cart", icon: "ShoppingCart", path: "/checkout", enabled: true },
  { type: "page", id: "account", label: "Account", icon: "User", path: "/dashboard", enabled: true },
];

export function BottomNavigation() {
  const location = useLocation();
  const { user } = useAuth();
  const [items, setItems] = useState<BottomMenuItem[]>(defaultItems);

  useEffect(() => {
    supabase
      .from("site_settings")
      .select("value")
      .eq("key", "bottom_menu")
      .maybeSingle()
      .then(({ data }) => {
        if (data?.value) {
          const v = data.value as any;
          if (v.items && Array.isArray(v.items)) {
            const enabled = v.items.filter((i: BottomMenuItem) => i.enabled);
            if (enabled.length > 0) setItems(enabled);
          }
        }
      });
  }, []);

  const isActive = (path: string) => {
    if (path === "/") return location.pathname === "/";
    return location.pathname === path || location.pathname.startsWith(path.split("?")[0]);
  };

  // Hide on admin pages
  if (location.pathname.startsWith("/admin")) return null;

  return (
    <>
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-card border-t border-border shadow-lg safe-area-bottom">
        <div className="flex items-stretch h-14 overflow-x-auto scrollbar-hide">
          {items.map((item) => {
            const IconComp = iconMap[item.icon] || Grid3X3;
            const to = item.id === "account" ? (user ? "/dashboard" : "/login") : item.path;
            const active = isActive(to);

            return (
              <Link
                key={item.id}
                to={to}
                className={cn(
                  "flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors px-3 shrink-0",
                  items.length <= 5 ? "flex-1" : "min-w-[64px]",
                  active ? "text-accent" : "text-muted-foreground"
                )}
              >
                <IconComp className="h-5 w-5 flex-shrink-0" />
                <span className="truncate max-w-[56px]">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
      <div className="md:hidden h-14" />
    </>
  );
}

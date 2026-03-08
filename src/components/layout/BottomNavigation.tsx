import { useState, useEffect, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Home, Grid3X3, ShoppingCart, User, FileText, MessageSquare, HelpCircle, Truck, ChevronUp } from "lucide-react";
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

interface SubCategory {
  id: string;
  name: string;
  slug: string;
  parent_id: string;
}

const defaultItems: BottomMenuItem[] = [
  { type: "page", id: "home", label: "Home", icon: "Home", path: "/", enabled: true },
  { type: "page", id: "shop", label: "Shop", icon: "Grid3X3", path: "/products", enabled: true },
  { type: "page", id: "cart", label: "Cart", icon: "ShoppingCart", path: "/checkout", enabled: true },
  { type: "page", id: "account", label: "Account", icon: "User", path: "/dashboard", enabled: true },
];

export function BottomNavigation() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [items, setItems] = useState<BottomMenuItem[]>(defaultItems);
  const [subCategories, setSubCategories] = useState<SubCategory[]>([]);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    Promise.all([
      supabase.from("site_settings").select("value").eq("key", "bottom_menu").maybeSingle(),
      supabase.from("categories").select("id, name, slug, parent_id").eq("is_active", true).not("parent_id", "is", null),
    ]).then(([menuRes, catsRes]) => {
      if (menuRes.data?.value) {
        const v = menuRes.data.value as any;
        if (v.items && Array.isArray(v.items)) {
          const enabled = v.items.filter((i: BottomMenuItem) => i.enabled);
          if (enabled.length > 0) setItems(enabled);
        }
      }
      if (catsRes.data) setSubCategories(catsRes.data as SubCategory[]);
    });
  }, []);

  // Close dropdown on outside click or route change
  useEffect(() => { setOpenDropdown(null); }, [location.pathname]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    };
    if (openDropdown) document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [openDropdown]);

  const isActive = (path: string) => {
    if (path === "/") return location.pathname === "/";
    return location.pathname === path || location.pathname.startsWith(path.split("?")[0]);
  };

  const getParentCatId = (item: BottomMenuItem) => item.id.replace("cat-", "");

  const getSubCatsForItem = (item: BottomMenuItem) => {
    const parentId = getParentCatId(item);
    return subCategories.filter(sc => sc.parent_id === parentId);
  };

  // Hide on admin pages
  if (location.pathname.startsWith("/admin")) return null;

  return (
    <>
      {/* Dropdown overlay */}
      {openDropdown && (
        <div className="md:hidden fixed inset-0 bg-black/30 z-40" onClick={() => setOpenDropdown(null)} />
      )}

      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-card border-t border-border shadow-lg safe-area-bottom" ref={dropdownRef}>
        {/* Sub-category dropdown */}
        {openDropdown && (() => {
          const item = items.find(i => i.id === openDropdown);
          if (!item) return null;
          const subs = getSubCatsForItem(item);
          return (
            <div className="absolute bottom-full left-0 right-0 bg-card border-t border-border shadow-xl rounded-t-xl max-h-[60vh] overflow-y-auto">
              <div className="p-3 border-b border-border flex items-center justify-between">
                <span className="font-semibold text-sm text-foreground">{item.label}</span>
                <button onClick={() => setOpenDropdown(null)} className="text-muted-foreground p-1">
                  <ChevronUp className="h-4 w-4 rotate-180" />
                </button>
              </div>
              {/* View all link */}
              <Link
                to={item.path}
                className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-accent hover:bg-accent/10 border-b border-border/50"
                onClick={() => setOpenDropdown(null)}
              >
                <Grid3X3 className="h-4 w-4" />
                View All {item.label}
              </Link>
              {subs.length > 0 ? (
                <div className="py-1">
                  {subs.map(sub => (
                    <Link
                      key={sub.id}
                      to={`/products?category=${sub.slug}`}
                      className="flex items-center gap-2 px-4 py-2.5 text-sm text-foreground hover:bg-accent/10 transition-colors"
                      onClick={() => setOpenDropdown(null)}
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/40" />
                      {sub.name}
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="p-4 text-center text-xs text-muted-foreground">No sub-categories</div>
              )}
            </div>
          );
        })()}

        <div className="flex items-stretch h-14 overflow-x-auto scrollbar-hide">
          {items.map((item) => {
            const IconComp = iconMap[item.icon] || Grid3X3;
            const to = item.id === "account" ? (user ? "/dashboard" : "/login") : item.path;
            const active = isActive(to);
            const isCategory = item.type === "category";
            const hasSubs = isCategory && getSubCatsForItem(item).length > 0;
            const isOpen = openDropdown === item.id;

            if (isCategory) {
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    if (hasSubs) {
                      setOpenDropdown(isOpen ? null : item.id);
                    } else {
                      navigate(item.path);
                    }
                  }}
                  className={cn(
                    "flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors px-3 shrink-0",
                    items.length <= 5 ? "flex-1" : "min-w-[64px]",
                    isOpen ? "text-accent" : active ? "text-accent" : "text-muted-foreground"
                  )}
                >
                  <IconComp className="h-5 w-5 flex-shrink-0" />
                  <span className="truncate max-w-[56px]">{item.label}</span>
                </button>
              );
            }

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

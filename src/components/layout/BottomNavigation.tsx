import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { Home, Grid3X3, ShoppingCart, User } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";

export function BottomNavigation() {
  const location = useLocation();
  const { user } = useAuth();

  const isActive = (path: string) => location.pathname === path;

  // Hide on admin pages
  if (location.pathname.startsWith("/admin")) return null;

  return (
    <>
      {/* Bottom Navigation Bar - Mobile Only */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-card border-t border-border shadow-lg safe-area-bottom">
        <div className="flex items-stretch h-14">
          <Link
            to="/"
            className={cn(
              "flex-1 flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors min-w-0",
              isActive("/") ? "text-accent" : "text-muted-foreground"
            )}
          >
            <Home className="h-5 w-5 flex-shrink-0" />
            <span className="truncate">Home</span>
          </Link>

          <Link
            to="/products"
            className={cn(
              "flex-1 flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors min-w-0",
              isActive("/products") ? "text-accent" : "text-muted-foreground"
            )}
          >
            <Grid3X3 className="h-5 w-5 flex-shrink-0" />
            <span className="truncate">Categories</span>
          </Link>

          <Link
            to="/checkout"
            className={cn(
              "flex-1 flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors min-w-0",
              isActive("/checkout") ? "text-accent" : "text-muted-foreground"
            )}
          >
            <ShoppingCart className="h-5 w-5 flex-shrink-0" />
            <span className="truncate">Cart</span>
          </Link>

          <Link
            to={user ? "/dashboard" : "/login"}
            className={cn(
              "flex-1 flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors min-w-0",
              (isActive("/dashboard") || isActive("/login")) ? "text-accent" : "text-muted-foreground"
            )}
          >
            <User className="h-5 w-5 flex-shrink-0" />
            <span className="truncate">Account</span>
          </Link>
        </div>
      </nav>

      {/* Spacer for bottom nav */}
      <div className="md:hidden h-14" />
    </>
  );
}

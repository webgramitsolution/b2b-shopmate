import { useState, useEffect } from "react";
import { Ticket, Copy, Check } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";

interface Coupon {
  id: string;
  code: string;
  description: string | null;
  discount_type: string;
  discount_value: number;
  min_order_amount: number | null;
}

interface ProductCouponsProps {
  categoryId?: string | null;
}

export function ProductCoupons({ categoryId }: ProductCouponsProps) {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    const fetchCoupons = async () => {
      const now = new Date().toISOString();
      let query = supabase
        .from("coupons")
        .select("id, code, description, discount_type, discount_value, min_order_amount, category_id")
        .eq("is_active", true)
        .eq("show_on_product", true)
        .or(`expires_at.is.null,expires_at.gt.${now}`)
        .order("discount_value", { ascending: false })
        .limit(5);

      const { data } = await query;

      // Filter: show coupons that match category or have no category (global)
      const filtered = (data || []).filter((c: any) =>
        !c.category_id || (categoryId && c.category_id === categoryId)
      );

      setCoupons(filtered.slice(0, 3));
    };
    fetchCoupons();
  }, [categoryId]);

  if (coupons.length === 0) return null;

  const handleCopy = (coupon: Coupon) => {
    navigator.clipboard.writeText(coupon.code);
    setCopiedId(coupon.id);
    toast({ title: "Copied!", description: `Coupon code ${coupon.code} copied.` });
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div>
      <p className="text-sm font-semibold text-foreground mb-2 flex items-center gap-1.5">
        <Ticket className="h-4 w-4 text-accent" />
        Available Coupons
      </p>
      <div className="space-y-2">
        {coupons.map((c) => (
          <div
            key={c.id}
            className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-dashed border-accent/40 bg-accent/5"
          >
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="font-mono text-xs border-accent/50 text-accent">
                  {c.code}
                </Badge>
                <span className="text-xs font-semibold text-foreground">
                  {c.discount_type === "percentage" ? `${c.discount_value}% OFF` : `₹${c.discount_value} OFF`}
                </span>
              </div>
              {(c.description || (c.min_order_amount && c.min_order_amount > 0)) && (
                <p className="text-[10px] text-muted-foreground mt-0.5 truncate">
                  {c.description || `Min order ₹${c.min_order_amount}`}
                </p>
              )}
            </div>
            <button
              onClick={() => handleCopy(c)}
              className="flex items-center gap-1 text-[10px] font-semibold text-accent hover:text-accent-hover transition-colors px-2 py-1 rounded border border-accent/30 hover:bg-accent/10 flex-shrink-0"
            >
              {copiedId === c.id ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
              {copiedId === c.id ? "Copied" : "Copy"}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

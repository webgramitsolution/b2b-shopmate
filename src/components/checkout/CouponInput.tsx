import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Ticket, X, Loader2, Check } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface AppliedCoupon {
  id: string;
  code: string;
  discount_type: string;
  discount_value: number;
  max_discount_amount: number | null;
}

interface CouponInputProps {
  subtotal: number;
  onApply: (discount: number, coupon: AppliedCoupon | null) => void;
}

export function CouponInput({ subtotal, onApply }: CouponInputProps) {
  const [code, setCode] = useState("");
  const [checking, setChecking] = useState(false);
  const [applied, setApplied] = useState<AppliedCoupon | null>(null);
  const [autoApplied, setAutoApplied] = useState(false);
  const { toast } = useToast();

  // Auto-apply coupon on mount
  useEffect(() => {
    const tryAutoApply = async () => {
      const now = new Date().toISOString();
      const { data } = await supabase
        .from("coupons")
        .select("id, code, discount_type, discount_value, max_discount_amount, min_order_amount")
        .eq("is_active", true)
        .eq("auto_apply", true)
        .or(`expires_at.is.null,expires_at.gt.${now}`)
        .order("discount_value", { ascending: false })
        .limit(1);

      if (data && data.length > 0) {
        const c = data[0];
        if (!c.min_order_amount || subtotal >= c.min_order_amount) {
          const disc = calcDiscount(c, subtotal);
          setApplied(c as AppliedCoupon);
          setAutoApplied(true);
          onApply(disc, c as AppliedCoupon);
        }
      }
    };
    tryAutoApply();
  }, []);

  const calcDiscount = (c: any, sub: number) => {
    let disc = c.discount_type === "percentage" ? (sub * c.discount_value) / 100 : c.discount_value;
    if (c.max_discount_amount && disc > c.max_discount_amount) disc = c.max_discount_amount;
    return Math.round(disc * 100) / 100;
  };

  const handleApply = async () => {
    if (!code.trim()) return;
    setChecking(true);
    const now = new Date().toISOString();
    const { data } = await supabase
      .from("coupons")
      .select("id, code, discount_type, discount_value, max_discount_amount, min_order_amount, usage_limit, used_count")
      .eq("code", code.trim().toUpperCase())
      .eq("is_active", true)
      .or(`expires_at.is.null,expires_at.gt.${now}`)
      .maybeSingle();

    if (!data) {
      toast({ title: "Invalid Coupon", description: "This coupon code is not valid or has expired.", variant: "destructive" });
      setChecking(false);
      return;
    }
    if (data.min_order_amount && subtotal < data.min_order_amount) {
      toast({ title: "Minimum not met", description: `Min order ₹${data.min_order_amount} required.`, variant: "destructive" });
      setChecking(false);
      return;
    }
    if (data.usage_limit && (data.used_count || 0) >= data.usage_limit) {
      toast({ title: "Coupon exhausted", description: "This coupon has been fully used.", variant: "destructive" });
      setChecking(false);
      return;
    }

    const disc = calcDiscount(data, subtotal);
    setApplied(data as AppliedCoupon);
    setAutoApplied(false);
    onApply(disc, data as AppliedCoupon);
    toast({ title: "Coupon Applied!", description: `You save ₹${disc.toLocaleString("en-IN")}` });
    setChecking(false);
  };

  const handleRemove = () => {
    setApplied(null);
    setAutoApplied(false);
    setCode("");
    onApply(0, null);
  };

  if (applied) {
    const disc = calcDiscount(applied, subtotal);
    return (
      <div className="flex items-center justify-between p-2.5 rounded-lg border border-success/30 bg-success/5">
        <div className="flex items-center gap-2">
          <Check className="h-4 w-4 text-success" />
          <div>
            <p className="text-xs font-semibold text-foreground">
              {applied.code} {autoApplied && <span className="text-[10px] text-muted-foreground font-normal">(Auto-applied)</span>}
            </p>
            <p className="text-[10px] text-success">You save ₹{disc.toLocaleString("en-IN")}</p>
          </div>
        </div>
        <button onClick={handleRemove} className="text-muted-foreground hover:text-destructive transition-colors">
          <X className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <p className="text-xs font-medium text-foreground flex items-center gap-1.5">
        <Ticket className="h-3.5 w-3.5 text-accent" />
        Have a coupon code?
      </p>
      <div className="flex gap-2">
        <Input
          placeholder="Enter coupon code"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          className="h-9 text-xs flex-1"
          onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), handleApply())}
        />
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-9 text-xs px-4"
          onClick={handleApply}
          disabled={checking || !code.trim()}
        >
          {checking ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Apply"}
        </Button>
      </div>
    </div>
  );
}

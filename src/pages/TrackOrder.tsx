import { useState } from "react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { Truck, Package, Clock, CheckCircle, XCircle, Search, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { SEOHead } from "@/components/SEOHead";

const statusIcons: Record<string, React.ElementType> = {
  pending: Clock,
  confirmed: CheckCircle,
  processing: Package,
  shipped: Truck,
  delivered: CheckCircle,
  cancelled: XCircle,
};

const statusColors: Record<string, string> = {
  pending: "bg-warning/10 text-warning",
  confirmed: "bg-primary/10 text-primary",
  processing: "bg-accent/10 text-accent",
  shipped: "bg-info/10 text-info",
  delivered: "bg-success/10 text-success",
  cancelled: "bg-destructive/10 text-destructive",
};

const statusSteps = ["pending", "confirmed", "processing", "shipped", "delivered"];

export default function TrackOrder() {
  const [orderNumber, setOrderNumber] = useState("");
  const [order, setOrder] = useState<any>(null);
  const [orderItems, setOrderItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [notFound, setNotFound] = useState(false);

  const handleTrack = async () => {
    if (!orderNumber.trim()) return;
    setLoading(true);
    setNotFound(false);
    setOrder(null);

    const { data } = await supabase
      .from("orders")
      .select("*")
      .eq("order_number", orderNumber.trim())
      .maybeSingle();

    if (data) {
      setOrder(data);
      const { data: items } = await supabase
        .from("order_items")
        .select("*")
        .eq("order_id", data.id);
      setOrderItems(items || []);
    } else {
      setNotFound(true);
    }
    setLoading(false);
  };

  const currentStepIndex = order ? statusSteps.indexOf(order.status || "pending") : -1;

  return (
    <div className="min-h-screen bg-background">
      <SEOHead title="Track Order" description="Track your VendorHub order status in real-time. Enter your order number to get updates." />
      <Header />
      <main className="pt-4 pb-20">
        <div className="container mx-auto px-4 max-w-2xl">
          <h1 className="text-xl sm:text-2xl font-bold text-foreground mb-6">Track Your Order</h1>

          {/* Search */}
          <div className="flex gap-2 mb-6">
            <Input
              placeholder="Enter Order Number (e.g., ORD-001)"
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleTrack()}
              className="h-11"
            />
            <Button onClick={handleTrack} disabled={loading} className="h-11 px-6 bg-accent hover:bg-accent-hover">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            </Button>
          </div>

          {notFound && (
            <Card>
              <CardContent className="py-8 text-center">
                <XCircle className="h-10 w-10 mx-auto text-destructive mb-3" />
                <p className="text-foreground font-medium">Order not found</p>
                <p className="text-sm text-muted-foreground mt-1">Please check your order number and try again.</p>
              </CardContent>
            </Card>
          )}

          {order && (
            <div className="space-y-4">
              {/* Order Status */}
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">{order.order_number}</CardTitle>
                    <Badge className={cn("text-xs", statusColors[order.status || "pending"])}>
                      {order.status}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Placed on {new Date(order.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                  </p>
                </CardHeader>
                <CardContent>
                  {/* Progress Steps */}
                  {order.status !== "cancelled" && (
                    <div className="flex items-center justify-between mb-6">
                      {statusSteps.map((step, idx) => {
                        const isComplete = idx <= currentStepIndex;
                        const isCurrent = idx === currentStepIndex;
                        const StepIcon = statusIcons[step];
                        return (
                          <div key={step} className="flex flex-col items-center flex-1 relative">
                            {idx > 0 && (
                              <div className={cn(
                                "absolute top-4 right-1/2 w-full h-0.5 -z-10",
                                idx <= currentStepIndex ? "bg-success" : "bg-border"
                              )} />
                            )}
                            <div className={cn(
                              "w-8 h-8 rounded-full flex items-center justify-center border-2",
                              isComplete ? "bg-success border-success text-white" : "bg-card border-border text-muted-foreground",
                              isCurrent && "ring-2 ring-success/30"
                            )}>
                              <StepIcon className="h-4 w-4" />
                            </div>
                            <span className={cn(
                              "text-[9px] mt-1 capitalize",
                              isComplete ? "text-foreground font-medium" : "text-muted-foreground"
                            )}>
                              {step}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Items */}
                  <div className="space-y-2">
                    <h3 className="text-sm font-semibold">Items</h3>
                    {orderItems.map(item => (
                      <div key={item.id} className="flex justify-between py-2 border-b last:border-0 text-sm">
                        <div>
                          <p className="font-medium">{item.product_name}</p>
                          <p className="text-xs text-muted-foreground">Qty: {item.quantity}</p>
                        </div>
                        <p className="font-semibold">₹{Number(item.total_price).toLocaleString("en-IN")}</p>
                      </div>
                    ))}
                  </div>

                  {/* Total */}
                  <div className="flex justify-between pt-3 border-t mt-3 font-bold">
                    <span>Total</span>
                    <span>₹{Number(order.total).toLocaleString("en-IN")}</span>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}

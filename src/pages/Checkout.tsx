import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useCart } from "@/contexts/CartContext";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { CreditCard, Truck, FileText, AlertTriangle, CheckCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { SEOHead } from "@/components/SEOHead";
import { CouponInput } from "@/components/checkout/CouponInput";
import { Checkbox } from "@/components/ui/checkbox";
import type { Database } from "@/integrations/supabase/types";

export default function Checkout() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, profile, role } = useAuth();
  const { items, buyerType, getItemPrice, subtotal, allMoqValid, clearCart } = useCart();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [orderNumber, setOrderNumber] = useState("");
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [appliedCoupon, setAppliedCoupon] = useState<any>(null);
  const [billingSameAsShipping, setBillingSameAsShipping] = useState(true);

  const tax = subtotal * 0.1; // 10% tax
  const shipping = subtotal > 500 ? 0 : 25;
  const total = subtotal + tax + shipping - couponDiscount;

  const handleCouponApply = (discount: number, coupon: any) => {
    setCouponDiscount(discount);
    setAppliedCoupon(coupon);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user || !allMoqValid) return;

    setIsSubmitting(true);
    const formData = new FormData(e.currentTarget);

    try {
      // Create order
      const fullName = (formData.get("fullName") as string)?.trim();
      const shippingCompany = (formData.get("company") as string)?.trim();
      const phone = (formData.get("phone") as string)?.trim();
      const email = (user.email || profile?.email || "").trim();
      const address = (formData.get("address") as string)?.trim();
      const city = (formData.get("city") as string)?.trim();
      const state = (formData.get("state") as string)?.trim();
      const postalCode = (formData.get("postalCode") as string)?.trim();
      const country = (formData.get("country") as string)?.trim();

      // Billing fields - use shipping data if same
      const billingFullName = billingSameAsShipping ? fullName : (formData.get("billingFullName") as string)?.trim() || fullName;
      const billingCompany = billingSameAsShipping ? shippingCompany : (formData.get("billingCompany") as string)?.trim();
      const billingPhone = billingSameAsShipping ? phone : (formData.get("billingPhone") as string)?.trim() || phone;
      const billingEmail = billingSameAsShipping ? email : (formData.get("billingEmail") as string)?.trim() || email;
      const billingAddress = billingSameAsShipping ? address : (formData.get("billingAddress") as string)?.trim() || address;
      const billingCity = billingSameAsShipping ? city : (formData.get("billingCity") as string)?.trim() || city;
      const billingState = billingSameAsShipping ? state : (formData.get("billingState") as string)?.trim() || state;
      const billingPostalCode = billingSameAsShipping ? postalCode : (formData.get("billingPostalCode") as string)?.trim() || postalCode;
      const billingCountry = billingSameAsShipping ? country : (formData.get("billingCountry") as string)?.trim() || country;
      const gstNumber = (formData.get("gstNumber") as string)?.trim();

      const shippingAddr = {
        full_name: fullName,
        company: shippingCompany,
        address,
        city,
        state,
        postal_code: postalCode,
        country,
        phone,
      };

      const billingAddr = {
        full_name: billingFullName,
        email: billingEmail,
        phone: billingPhone,
        address: billingAddress,
        city: billingCity,
        state: billingState,
        postal_code: billingPostalCode,
        country: billingCountry,
        company_name: billingCompany || shippingCompany,
        company: billingCompany || shippingCompany,
        gst_number: gstNumber,
      };

      // Use server-side order creation for price integrity
      const { data: orderResult, error: orderError } = await supabase.functions.invoke("create-order", {
        body: {
          items: items.map((item) => ({
            product_id: item.product_id,
            variation_id: item.variation_id || null,
            quantity: item.quantity,
          })),
          buyer_type: role === "shop" ? "shop" : "retail",
          shipping_address: shippingAddr,
          billing_address: billingAddr,
          notes: (formData.get("notes") as string) || null,
          coupon_id: appliedCoupon?.id || null,
        },
      });

      if (orderError) {
        let serverMessage = "";
        const errorContext = (orderError as any).context;
        if (errorContext && typeof errorContext.json === "function") {
          try {
            const serverError = await errorContext.json();
            serverMessage = serverError?.error || "";
          } catch {}
        }

        // Check for auth errors - prompt re-login
        const isAuthError =
          serverMessage.toLowerCase().includes("unauthorized") ||
          serverMessage.toLowerCase().includes("invalid authentication") ||
          orderError.message?.toLowerCase().includes("unauthorized") ||
          (errorContext?.status === 401);

        if (isAuthError) {
          toast({
            title: "Session Expired",
            description: "Your session has expired. Please log in again.",
            variant: "destructive",
          });
          await supabase.auth.signOut();
          navigate("/login");
          return;
        }

        throw new Error(serverMessage || orderError.message || "Failed to place order");
      }

      if (!orderResult?.success) {
        throw new Error(orderResult?.error || "Order creation failed");
      }

      const order = orderResult.order;

      // Set order placed FIRST to prevent empty cart flash
      setOrderNumber(order.order_number);
      setOrderPlaced(true);

      // Clear cart after showing success
      await clearCart();

      // Send order notification email
      try {
        await supabase.functions.invoke("send-order-notification", {
          body: {
            type: "new_order",
            to_email: user.email,
            buyer_name: (formData.get("fullName") as string) || profile?.full_name || "Customer",
            order_number: order.order_number,
            order_total: order.total,
            subtotal: order.subtotal,
            tax: order.tax,
            shipping: order.shipping,
            items_count: items.length,
            gst_number: (formData.get("gstNumber") as string) || undefined,
            company_name: (formData.get("billingCompany") as string) || undefined,
            shipping_address: {
              full_name: formData.get("fullName") as string,
              company: formData.get("company") as string,
              address: formData.get("address") as string,
              city: formData.get("city") as string,
              state: formData.get("state") as string,
              postal_code: formData.get("postalCode") as string,
              country: formData.get("country") as string,
              phone: formData.get("phone") as string,
            },
            items: items.map((item) => ({
              name: item.product?.name || "Product",
              quantity: item.quantity,
              unit_price: getItemPrice(item),
              total_price: getItemPrice(item) * item.quantity,
              image: (item.product as any)?.images?.[0] || undefined,
              variation: item.variation
                ? [item.variation.size, item.variation.color].filter(Boolean).join(" / ")
                : undefined,
            })),
          },
        });
      } catch (emailError) {
        console.error("Failed to send order notification email:", emailError);
      }

      toast({
        title: "Order Placed!",
        description: `Your order ${order.order_number} has been placed successfully.`,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to place order. Please try again.";
      console.error("Error placing order:", error);
      toast({
        title: "Error",
        description: message,
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="pt-4 pb-20">
          <div className="container mx-auto px-4 text-center">
            <h1 className="text-2xl font-bold mb-4">Please Login</h1>
            <p className="text-muted-foreground mb-6">You need to be logged in to checkout.</p>
            <Button onClick={() => navigate("/login")}>Login</Button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (orderPlaced) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="pt-4 pb-20">
          <div className="container mx-auto px-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="max-w-md mx-auto text-center"
            >
              <div className="w-20 h-20 mx-auto rounded-full bg-success/10 flex items-center justify-center mb-6">
                <CheckCircle className="h-10 w-10 text-success" />
              </div>
              <h1 className="text-3xl font-display font-bold text-foreground mb-4">
                Order Placed Successfully!
              </h1>
              <p className="text-muted-foreground mb-2">
                Thank you for your order.
              </p>
              <p className="text-lg font-semibold text-foreground mb-8">
                Order Number: <span className="text-accent">{orderNumber}</span>
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button onClick={() => navigate("/products")} variant="outline">
                  Continue Shopping
                </Button>
                <Button onClick={() => navigate("/dashboard")} className="bg-gradient-accent">
                  View Orders
                </Button>
              </div>
            </motion.div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="pt-4 pb-20">
          <div className="container mx-auto px-4 text-center">
            <h1 className="text-2xl font-bold mb-4">Your Cart is Empty</h1>
            <p className="text-muted-foreground mb-6">Add some products to checkout.</p>
            <Button onClick={() => navigate("/products")}>Browse Products</Button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <SEOHead title="Checkout" description="Complete your order on Fitting Cart. Secure checkout with multiple payment options." noIndex />
      <Header />
      
      <main className="pb-20">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-4 pt-4"
          >
            <h1 className="text-2xl font-display font-bold text-foreground mb-1">
              Checkout
            </h1>
            <p className="text-muted-foreground">
              Complete your order
              {buyerType === "shop" && (
                <span className="font-semibold text-shop"> with Wholesale pricing</span>
              )}
              {buyerType === "retail" && (
                <span className="font-semibold text-retail"> with Retail pricing</span>
              )}
            </p>
          </motion.div>

          {!allMoqValid && (
            <div className="flex items-center gap-2 p-4 rounded-lg bg-destructive/10 text-destructive mb-6">
              <AlertTriangle className="h-5 w-5" />
              <span>Some items don't meet minimum order quantity. Please update your cart.</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="grid lg:grid-cols-3 gap-8">
              {/* Shipping & Billing */}
              <div className="lg:col-span-2 space-y-6">
                {/* Shipping Address */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Truck className="h-5 w-5" />
                      Shipping Address
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="fullName">Full Name *</Label>
                        <Input
                          id="fullName"
                          name="fullName"
                          defaultValue={profile?.full_name || ""}
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="company">Company Name</Label>
                        <Input
                          id="company"
                          name="company"
                          defaultValue={profile?.company_name || ""}
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="address">Address *</Label>
                      <Input id="address" name="address" required />
                    </div>
                    <div className="grid sm:grid-cols-3 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="city">City *</Label>
                        <Input id="city" name="city" required />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="state">State *</Label>
                        <Input id="state" name="state" required />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="postalCode">Postal Code *</Label>
                        <Input id="postalCode" name="postalCode" required />
                      </div>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="country">Country *</Label>
                        <Input id="country" name="country" defaultValue="India" required />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="phone">Phone</Label>
                        <Input id="phone" name="phone" type="tel" defaultValue={profile?.phone || ""} />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Billing Info */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <FileText className="h-5 w-5" />
                      Billing Information
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="billingSame"
                        checked={billingSameAsShipping}
                        onCheckedChange={(checked) => setBillingSameAsShipping(checked === true)}
                      />
                      <Label htmlFor="billingSame" className="text-sm font-medium cursor-pointer">
                        Billing address same as shipping
                      </Label>
                    </div>

                    {!billingSameAsShipping && (
                      <>
                        <div className="grid sm:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label htmlFor="billingFullName">Full Name *</Label>
                            <Input id="billingFullName" name="billingFullName" required />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="billingPhone">Phone</Label>
                            <Input id="billingPhone" name="billingPhone" type="tel" />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="billingEmail">Email</Label>
                          <Input id="billingEmail" name="billingEmail" type="email" defaultValue={user?.email || ""} />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="billingAddress">Address *</Label>
                          <Input id="billingAddress" name="billingAddress" required />
                        </div>
                        <div className="grid sm:grid-cols-3 gap-4">
                          <div className="space-y-2">
                            <Label htmlFor="billingCity">City *</Label>
                            <Input id="billingCity" name="billingCity" required />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="billingState">State *</Label>
                            <Input id="billingState" name="billingState" required />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="billingPostalCode">Postal Code *</Label>
                            <Input id="billingPostalCode" name="billingPostalCode" required />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="billingCountry">Country *</Label>
                          <Input id="billingCountry" name="billingCountry" defaultValue="India" required />
                        </div>
                      </>
                    )}

                    <div className="grid sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="billingCompany">Company Name (Optional)</Label>
                        <Input
                          id="billingCompany"
                          name="billingCompany"
                          placeholder="Your company name"
                          defaultValue={profile?.company_name || ""}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="gstNumber">GST Number (Optional)</Label>
                        <Input
                          id="gstNumber"
                          name="gstNumber"
                          placeholder="For GST invoice"
                          defaultValue={profile?.gst_number || ""}
                        />
                        <p className="text-xs text-muted-foreground">Enter GST number for a GST-compliant invoice</p>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="notes">Order Notes (Optional)</Label>
                      <Textarea
                        id="notes"
                        name="notes"
                        placeholder="Special delivery instructions, etc."
                        rows={3}
                      />
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Order Summary */}
              <div className="lg:col-span-1">
                <Card className="sticky top-36">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <CreditCard className="h-5 w-5" />
                      Order Summary
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* Items */}
                    <div className="space-y-3 max-h-60 overflow-y-auto">
                      {items.map((item) => (
                        <div key={item.id} className="flex justify-between text-sm">
                          <div className="flex-1">
                            <p className="font-medium truncate">{item.product?.name}</p>
                            <p className="text-muted-foreground">
                              {item.quantity} x ₹{getItemPrice(item).toLocaleString("en-IN")}
                            </p>
                          </div>
                          <p className="font-semibold">
                            ₹{(getItemPrice(item) * item.quantity).toLocaleString("en-IN")}
                          </p>
                        </div>
                      ))}
                    </div>

                    <div className="border-t pt-4 space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Subtotal</span>
                        <span>₹{subtotal.toLocaleString("en-IN")}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Tax (10%)</span>
                        <span>₹{tax.toLocaleString("en-IN")}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Shipping</span>
                        <span>{shipping === 0 ? "Free" : `₹${shipping.toLocaleString("en-IN")}`}</span>
                      </div>
                      {couponDiscount > 0 && (
                        <div className="flex justify-between text-sm text-success">
                          <span>Coupon Discount</span>
                          <span>-₹{couponDiscount.toLocaleString("en-IN")}</span>
                        </div>
                      )}
                      <div className="flex justify-between text-lg font-bold pt-2 border-t">
                        <span>Total</span>
                        <span className="text-accent">₹{total.toLocaleString("en-IN")}</span>
                      </div>
                    </div>

                    {/* Coupon Code Input */}
                    <CouponInput subtotal={subtotal} onApply={handleCouponApply} />

                    <Button
                      type="submit"
                      className="w-full bg-gradient-accent hover:opacity-90"
                      size="lg"
                      disabled={isSubmitting || !allMoqValid}
                    >
                      {isSubmitting ? "Placing Order..." : "Place Order"}
                    </Button>

                    <p className="text-xs text-muted-foreground text-center">
                      By placing an order, you agree to our Terms of Service.
                    </p>
                  </CardContent>
                </Card>
              </div>
            </div>
          </form>
        </div>
      </main>

      <Footer />
    </div>
  );
}
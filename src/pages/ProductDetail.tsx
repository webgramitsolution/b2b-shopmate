import { useState, useEffect, useMemo } from "react";
import { useParams, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
// Tabs moved to ProductTabs component
import { 
  FileText, Truck, Shield, Minus, Plus, Check, 
  Package, Clock, Phone, MessageCircle, Factory, 
  Award, ChevronRight, ShoppingCart, Star, Zap, CheckCircle2, MapPin
} from "lucide-react";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { useRFQCart } from "@/hooks/useRFQCart";
import { useAuth } from "@/contexts/AuthContext";
import { useCart } from "@/hooks/useCart";
import { RelatedProducts } from "@/components/products/RelatedProducts";
import { RecentProducts } from "@/components/products/RecentProducts";
import { ProductOffers } from "@/components/products/ProductOffers";
import { ProductTabs } from "@/components/products/ProductTabs";
import { Input } from "@/components/ui/input";
import { SEOHead } from "@/components/SEOHead";

interface ProductVariation {
  id: string;
  sku: string | null;
  size: string | null;
  color: string | null;
  color_image: string | null;
  gallery_images: string[] | null;
  shop_price: number;
  retail_price: number;
  guest_price: number;
  regular_price: number | null;
  shop_moq: number | null;
  retail_moq: number | null;
  stock_quantity: number | null;
  weight: number | null;
}

interface ProductAttribute {
  name: string;
  value: string;
}

interface Product {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  short_description: string | null;
  images: string[] | null;
  guest_price: number;
  shop_price: number;
  retail_price: number;
  regular_price: number;
  shop_moq: number;
  retail_moq: number;
  gst_percentage: number | null;
  stock_quantity: number | null;
  features: string[] | null;
  has_variations: boolean | null;
  weight: number | null;
  length: number | null;
  width: number | null;
  height: number | null;
  category_id: string | null;
  category: { name: string } | null;
  brand: { name: string } | null;
  sku: string | null;
}

function DeliveryChecker() {
  const [pincode, setPincode] = useState("");
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<{ delivery_days: number; city: string | null; state: string | null; is_cod_available: boolean | null } | null>(null);
  const [notFound, setNotFound] = useState(false);

  const handleCheck = async () => {
    if (!pincode || pincode.length < 4) return;
    setChecking(true);
    setResult(null);
    setNotFound(false);
    const { data } = await supabase.from("delivery_pincodes").select("delivery_days, city, state, is_cod_available").eq("pincode", pincode).eq("is_active", true).maybeSingle();
    if (data) {
      setResult(data);
    } else {
      setNotFound(true);
    }
    setChecking(false);
  };

  const deliveryDate = result ? new Date(Date.now() + result.delivery_days * 86400000) : null;

  return (
    <div className="pt-3 border-t border-border">
      <p className="text-xs font-semibold text-foreground mb-2 flex items-center gap-1.5">
        <MapPin className="h-3.5 w-3.5 text-destructive" />
        Check Delivery Details
      </p>
      <div className="flex gap-2">
        <Input
          placeholder="Enter Pincode"
          value={pincode}
          onChange={(e) => setPincode(e.target.value.replace(/\D/g, "").slice(0, 6))}
          className="h-9 text-xs flex-1"
          onKeyDown={(e) => e.key === "Enter" && handleCheck()}
        />
        <Button size="sm" className="h-9 text-xs px-4 bg-accent hover:bg-accent-hover" onClick={handleCheck} disabled={checking}>
          {checking ? "..." : "Check"}
        </Button>
      </div>
      {result && (
        <div className="mt-2 p-2.5 rounded-lg bg-success/5 border border-success/20 space-y-1">
          <p className="text-xs font-medium text-success flex items-center gap-1">
            <Check className="h-3.5 w-3.5" /> Delivery available
            {result.city && <span className="text-muted-foreground font-normal">to {result.city}{result.state ? `, ${result.state}` : ""}</span>}
          </p>
          <p className="text-xs text-foreground">
            Estimated delivery by <span className="font-semibold">{deliveryDate?.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}</span>
            <span className="text-muted-foreground"> ({result.delivery_days} days)</span>
          </p>
          {result.is_cod_available && <p className="text-[10px] text-success">✓ Cash on Delivery available</p>}
        </div>
      )}
      {notFound && (
        <p className="mt-2 text-xs text-destructive">Delivery not available for this pincode. Please try another.</p>
      )}
    </div>
  );
}

export default function ProductDetail() {
  const { id } = useParams();
  const [product, setProduct] = useState<Product | null>(null);
  const [variations, setVariations] = useState<ProductVariation[]>([]);
  const [productAttributes, setProductAttributes] = useState<ProductAttribute[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState<string>("");
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [selectedColor, setSelectedColor] = useState<string | null>(null);
  const [selectedVariationId, setSelectedVariationId] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const { addToRFQCart } = useRFQCart();
  const { user, role } = useAuth();
  const { addToCart } = useCart();
  const [isAddingToRFQ, setIsAddingToRFQ] = useState(false);
  const [isAddingToCart, setIsAddingToCart] = useState(false);

  // Role-based pricing logic
  const buyerType: "guest" | "shop" | "retail" = !user ? "guest" : role === "shop" ? "shop" : "retail";

  const getRolePrice = (p: Product | null, v: ProductVariation | null | undefined) => {
    if (buyerType === "shop") return v?.shop_price ?? p?.shop_price ?? 0;
    if (buyerType === "retail") return v?.retail_price ?? p?.retail_price ?? 0;
    // Guest: use guest_price, fallback to retail_price if 0
    const guestPrice = v?.guest_price ?? p?.guest_price ?? 0;
    return guestPrice > 0 ? guestPrice : (v?.retail_price ?? p?.retail_price ?? 0);
  };

  const getRoleMoq = (p: Product | null, v: ProductVariation | null | undefined) => {
    if (buyerType === "guest") return 1;
    if (buyerType === "shop") return v?.shop_moq ?? p?.shop_moq ?? 1;
    return v?.retail_moq ?? p?.retail_moq ?? 1;
  };

  const getMrp = (p: Product | null, v: ProductVariation | null | undefined) => {
    const varRegular = v?.regular_price ?? 0;
    if (varRegular > 0) return varRegular;
    const regularPrice = p?.regular_price ?? 0;
    return regularPrice > 0 ? regularPrice : (v?.guest_price ?? p?.guest_price ?? p?.retail_price ?? 0);
  };

  const getPriceLabel = () => {
    if (buyerType === "shop") return "Wholesaler Price";
    if (buyerType === "retail") return "Retailer Price";
    return null;
  };

  const fetchProductAttributes = async (productId: string) => {
    const { data } = await supabase
      .from("product_attribute_assignments")
      .select("*, attribute:product_attributes(name), attribute_value:product_attribute_values(value)")
      .eq("product_id", productId)
      .eq("visible_on_product", true);
    if (data) {
      setProductAttributes(data.map((a: any) => ({
        name: a.attribute?.name || "",
        value: a.attribute_value?.value || "",
      })));
    }
  };

  useEffect(() => {
    const fetchProduct = async () => {
      if (!id) return;
      
      setLoading(true);
      const { data: productData, error: productError } = await supabase
        .from("products")
        .select(`*, category:categories(name), brand:brands(name)`)
        .eq("slug", id)
        .maybeSingle();

      if (productError || !productData) {
        const { data: productById } = await supabase
          .from("products")
          .select(`*, category:categories(name), brand:brands(name)`)
          .eq("id", id)
          .maybeSingle();
        
        if (productById) {
          setProduct(productById as unknown as Product);
          if (productById.images?.[0]) setSelectedImage(productById.images[0]);
          setQuantity(buyerType === "shop" ? (productById.shop_moq || 1) : buyerType === "guest" ? 1 : (productById.retail_moq || 1));
          
          if (productById.has_variations) {
            const { data: vars } = await supabase
              .from("product_variations")
              .select("*")
              .eq("product_id", productById.id)
              .eq("is_active", true);
            setVariations(vars || []);
          }
          // Fetch dynamic attributes
          await fetchProductAttributes(productById.id);
        }
      } else {
        setProduct(productData as unknown as Product);
        if (productData.images?.[0]) setSelectedImage(productData.images[0]);
        setQuantity(buyerType === "shop" ? (productData.shop_moq || 1) : buyerType === "guest" ? 1 : (productData.retail_moq || 1));
        
        if (productData.has_variations) {
          const { data: vars } = await supabase
            .from("product_variations")
            .select("*")
            .eq("product_id", productData.id)
            .eq("is_active", true);
          setVariations(vars || []);
        }
        // Fetch dynamic attributes
        await fetchProductAttributes(productData.id);
      }
      setLoading(false);
    };

    fetchProduct();
  }, [id]);

  const { uniqueSizes, uniqueColors, colorImageMap } = useMemo(() => {
    const sizes = [...new Set(variations.map(v => v.size).filter(Boolean))] as string[];
    const colors = [...new Set(variations.map(v => v.color).filter(Boolean))] as string[];
    const imageMap: Record<string, string> = {};
    variations.forEach(v => {
      if (v.color && v.color_image) {
        imageMap[v.color] = v.color_image;
      }
    });
    return { uniqueSizes: sizes, uniqueColors: colors, colorImageMap: imageMap };
  }, [variations]);

  const selectedVariation = useMemo(() => {
    if (!product?.has_variations || variations.length === 0) return null;
    if (selectedVariationId) {
      return variations.find(v => v.id === selectedVariationId);
    }
    return variations.find(v => 
      (!selectedSize || v.size === selectedSize) && 
      (!selectedColor || v.color === selectedColor)
    );
  }, [variations, selectedSize, selectedColor, selectedVariationId, product]);

  const currentMoq = getRoleMoq(product, selectedVariation);
  const currentPrice = getRolePrice(product, selectedVariation);
  const currentMrp = getMrp(product, selectedVariation);
  const gstPercent = product?.gst_percentage ?? 18;
  const currentStock = selectedVariation?.stock_quantity ?? product?.stock_quantity ?? 0;
  const moqValid = quantity >= currentMoq;

  const handleAddToRFQ = async () => {
    if (!product) return;
    setIsAddingToRFQ(true);
    try {
      await addToRFQCart(product.id, quantity, selectedVariation?.id);
    } finally {
      setIsAddingToRFQ(false);
    }
  };

  const handleAddToCartClick = async () => {
    if (!product || !moqValid) return;
    setIsAddingToCart(true);
    try {
      const success = await addToCart(product.id, quantity, selectedVariation?.id);
      return success;
    } finally {
      setIsAddingToCart(false);
    }
  };

  const handleBuyNow = async () => {
    if (!product || !moqValid) return;
    const success = await handleAddToCartClick();
    if (success) {
      window.location.href = "/checkout";
    }
  };

  useEffect(() => {
    if (selectedColor && colorImageMap[selectedColor]) {
      setSelectedImage(colorImageMap[selectedColor]);
    }
  }, [selectedColor, colorImageMap]);

  useEffect(() => {
    if (uniqueSizes.length > 0 && !selectedSize) {
      setSelectedSize(uniqueSizes[0]);
    }
    if (uniqueColors.length > 0 && !selectedColor) {
      setSelectedColor(uniqueColors[0]);
    }
  }, [uniqueSizes, uniqueColors, selectedSize, selectedColor]);

  const handleQuantityChange = (delta: number) => {
    const newQty = quantity + delta;
    if (newQty >= 1 && newQty <= Math.max(currentStock, 9999)) {
      setQuantity(newQty);
    }
  };

  const handleWhatsAppClick = () => {
    if (!product) return;
    const url = `${window.location.origin}/product/${product.slug}`;
    const message = encodeURIComponent(
      `Hi, I'm interested in:\n\n*${product.name}*\nQuantity: ${quantity}\n${selectedVariation ? `Variation: ${selectedSize || ""} ${selectedColor || ""}` : ""}\n\n${url}\n\nPlease provide pricing and availability.`
    );
    window.open(`https://wa.me/917551120242?text=${message}`, "_blank");
  };

  const handleVariantSelect = (variantId: string) => {
    setSelectedVariationId(variantId);
    const variant = variations.find(v => v.id === variantId);
    if (variant) {
      if (variant.size) setSelectedSize(variant.size);
      if (variant.color) setSelectedColor(variant.color);
      if (variant.color_image) setSelectedImage(variant.color_image);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="pt-4 pb-20">
          <div className="container mx-auto px-4">
            <div className="grid md:grid-cols-12 gap-6">
              <div className="md:col-span-5">
                <Skeleton className="aspect-square rounded-lg" />
              </div>
              <div className="md:col-span-7 space-y-4">
                <Skeleton className="h-6 w-48" />
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-24 w-full" />
              </div>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="pt-20 pb-20">
          <div className="container mx-auto px-4 text-center">
            <h1 className="text-2xl font-bold text-foreground mb-4">Product not found</h1>
            <Link to="/products">
              <Button>Back to Products</Button>
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const productImages = product.images?.length ? product.images : ["/placeholder.svg"];

  return (
    <div className="min-h-screen bg-background">
      <SEOHead
        title={`${product.name} - Buy Online`}
        description={product.short_description || product.description?.substring(0, 160) || `Buy ${product.name} at best prices on VendorHub.`}
      />
      <Header />
      
      <main className="pt-0 overflow-x-hidden">
        <div className="container mx-auto px-4 py-2">
          {/* Breadcrumb */}
          <nav className="flex items-center gap-1.5 text-xs text-muted-foreground mb-4 overflow-hidden whitespace-nowrap">
            <Link to="/" className="hover:text-accent transition-colors flex-shrink-0">Home</Link>
            <ChevronRight className="h-3 w-3 flex-shrink-0" />
            <Link to="/products" className="hover:text-accent transition-colors flex-shrink-0">Products</Link>
            {product.category && (
              <>
                <ChevronRight className="h-3 w-3 flex-shrink-0" />
                <Link to={`/products?category=${product.category.name.toLowerCase()}`} className="hover:text-accent transition-colors flex-shrink-0">
                  {product.category.name}
                </Link>
              </>
            )}
            <ChevronRight className="h-3 w-3 flex-shrink-0" />
            <span className="text-foreground truncate">{product.name}</span>
          </nav>

          {/* Main Product Section - 3 column layout with sticky sides */}
          <div className="grid md:grid-cols-12 gap-4 lg:gap-6">
            {/* Left: Image Gallery - sticky */}
            <div className="md:col-span-4">
              <div className="md:sticky md:top-20 space-y-3">
                {/* Main Image */}
                <div className="relative bg-card rounded-lg overflow-hidden border border-border">
                  <img
                    src={selectedImage || productImages[0]}
                    alt={product.name}
                    className="w-full aspect-square object-contain"
                  />
                </div>

                {/* Thumbnail Gallery */}
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {productImages.map((img, idx) => (
                    <button
                      key={idx}
                      onClick={() => setSelectedImage(img)}
                      className={cn(
                        "flex-shrink-0 w-14 h-14 rounded-lg overflow-hidden border-2 transition-all",
                        selectedImage === img 
                          ? "border-accent" 
                          : "border-border hover:border-accent/50"
                      )}
                    >
                      <img src={img} alt="" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Middle: Product Info - scrollable */}
            <div className="md:col-span-5 space-y-4 md:max-h-[calc(100vh-6rem)] md:overflow-y-auto md:pr-2 scrollbar-thin">
              {/* Title & Meta */}
              <div>
                <h1 className="text-base sm:text-lg md:text-xl font-bold text-foreground leading-tight mb-2">
                  {product.name}
                </h1>
                
                <div className="flex items-center gap-2 flex-wrap text-xs text-muted-foreground">
                  {product.sku && <span>SKU: {product.sku}</span>}
                  {product.brand && (
                    <>
                      <span>•</span>
                      <span>Brand: <span className="text-foreground font-medium">{product.brand.name}</span></span>
                    </>
                  )}
                </div>

                {/* Price + Rating in same row */}
                <div className="flex items-center gap-4 mt-2">
                  <div>
                    {getPriceLabel() && (
                      <span className="text-[10px] font-medium text-accent bg-accent/10 px-1.5 py-0.5 rounded mb-1 inline-block">
                        {getPriceLabel()}
                      </span>
                    )}
                    <div className="flex items-baseline gap-2">
                      <span className="text-xl font-bold text-foreground">₹{currentPrice.toLocaleString("en-IN")}</span>
                      {currentMrp > currentPrice && (
                        <>
                          <span className="text-sm text-muted-foreground line-through">₹{currentMrp.toLocaleString("en-IN")}</span>
                          <span className="text-sm font-semibold text-success">
                            {Math.round(((currentMrp - currentPrice) / currentMrp) * 100)}% OFF
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 mt-2">
                  <div className="flex items-center gap-0.5">
                    {[1,2,3,4,5].map((star) => (
                      <Star key={star} className="h-3.5 w-3.5 fill-warning text-warning" />
                    ))}
                  </div>
                  <span className="text-xs text-muted-foreground">(32 ratings)</span>
                </div>
              </div>

              {/* Variant Selection - Amazon Style */}
              {variations.length > 0 && (uniqueSizes.length > 0 || uniqueColors.length > 0) && (
                <div className="space-y-5">
                  {/* Size Selection - Boxes with price (Scenario 1 & 3) */}
                  {uniqueSizes.length > 0 && (
                    <div>
                      <p className="text-sm font-bold text-foreground mb-2.5">
                        Size: <span className="font-normal">{selectedSize || "Select"}</span>
                      </p>
                      <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-4 lg:grid-cols-6 gap-2">
                        {uniqueSizes.map((size) => {
                          const sizeVariation = variations.find(v => v.size === size && (!selectedColor || v.color === selectedColor));
                          const sizePrice = sizeVariation ? getRolePrice(product, sizeVariation) : 0;
                          const sizeMrp = sizeVariation ? getMrp(product, sizeVariation) : 0;
                          return (
                            <button
                              key={size}
                              onClick={() => {
                                setSelectedSize(size);
                                if (sizeVariation) handleVariantSelect(sizeVariation.id);
                              }}
                              className={cn(
                                "p-2.5 rounded-lg border-2 text-left transition-all",
                                selectedSize === size
                                  ? "border-[#007185] bg-[#edfdff] shadow-sm"
                                  : "border-border hover:border-[#007185]/50"
                              )}
                            >
                              <p className="text-xs font-semibold text-foreground">{size}</p>
                              {sizePrice > 0 && (
                                <>
                                  <p className="text-sm font-bold text-foreground mt-1">₹{sizePrice.toLocaleString("en-IN")}</p>
                                  {sizeMrp > sizePrice && (
                                    <p className="text-[10px] text-muted-foreground line-through">₹{sizeMrp.toLocaleString("en-IN")}</p>
                                  )}
                                </>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Color Selection - Product images with price (Scenario 1 & 2) */}
                  {uniqueColors.length > 0 && (
                    <div>
                      <p className="text-sm font-bold text-foreground mb-2.5">
                        Colour: <span className="font-normal">{selectedColor || "Select"}</span>
                      </p>
                      <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-4 lg:grid-cols-6 gap-2">
                        {uniqueColors.map((color) => {
                          const colorVariation = variations.find(v => v.color === color && (!selectedSize || v.size === selectedSize));
                          const colorPrice = colorVariation ? getRolePrice(product, colorVariation) : 0;
                          const colorMrp = colorVariation ? getMrp(product, colorVariation) : 0;
                          const hasImage = colorImageMap[color];
                          return (
                            <button
                              key={color}
                              onClick={() => {
                                setSelectedColor(color);
                                if (colorVariation) handleVariantSelect(colorVariation.id);
                              }}
                              className={cn(
                                "rounded-lg border-2 overflow-hidden transition-all",
                                selectedColor === color
                                  ? "border-[#007185] shadow-sm"
                                  : "border-border hover:border-[#007185]/50"
                              )}
                            >
                              {hasImage ? (
                                <img src={hasImage} alt={color} className="w-full aspect-square object-cover" />
                              ) : (
                                <div className="w-full aspect-square bg-secondary flex items-center justify-center">
                                  <span className="text-[10px] text-muted-foreground font-medium">{color}</span>
                                </div>
                              )}
                              <div className="p-1.5">
                                {colorPrice > 0 && (
                                  <>
                                    <p className="text-xs font-bold text-foreground">₹{colorPrice.toLocaleString("en-IN")}</p>
                                    {colorMrp > colorPrice && (
                                      <p className="text-[9px] text-muted-foreground line-through">₹{colorMrp.toLocaleString("en-IN")}</p>
                                    )}
                                  </>
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Available Offers - dynamic from DB */}
              <ProductOffers categoryId={product.category_id} />

              {/* Features Table - Dynamic Attributes */}
              {productAttributes.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-semibold text-foreground">FEATURES</p>
                  </div>
                  <div className="border border-border rounded-lg overflow-hidden text-xs">
                    {/* Group same attribute names */}
                    {(() => {
                      const grouped: Record<string, string[]> = {};
                      productAttributes.forEach(a => {
                        if (!grouped[a.name]) grouped[a.name] = [];
                        grouped[a.name].push(a.value);
                      });
                      return Object.entries(grouped).map(([name, values], idx) => (
                        <div key={name} className={cn("grid grid-cols-2 divide-x divide-border", idx > 0 && "border-t border-border")}>
                          <div className="p-2.5 bg-secondary/30">
                            <span className="text-muted-foreground">{name}</span>
                          </div>
                          <div className="p-2.5">
                            <span className="font-medium text-foreground">{values.join(", ")}</span>
                          </div>
                        </div>
                      ));
                    })()}
                    {product.category && (
                      <div className="grid grid-cols-2 divide-x divide-border border-t border-border">
                        <div className="p-2.5 bg-secondary/30">
                          <span className="text-muted-foreground">Category</span>
                        </div>
                        <div className="p-2.5">
                          <span className="font-medium text-foreground">{product.category.name}</span>
                        </div>
                      </div>
                    )}
                    <div className="grid grid-cols-2 divide-x divide-border border-t border-border">
                      <div className="p-2.5 bg-secondary/30">
                        <span className="text-muted-foreground">MOQ</span>
                      </div>
                      <div className="p-2.5">
                        <span className="font-medium text-foreground">{currentMoq} units</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
              {productAttributes.length === 0 && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-semibold text-foreground">FEATURES</p>
                  </div>
                  <div className="border border-border rounded-lg overflow-hidden text-xs">
                    {product.category && (
                      <div className="grid grid-cols-2 divide-x divide-border">
                        <div className="p-2.5 bg-secondary/30">
                          <span className="text-muted-foreground">Category</span>
                        </div>
                        <div className="p-2.5">
                          <span className="font-medium text-foreground">{product.category.name}</span>
                        </div>
                      </div>
                    )}
                    <div className="grid grid-cols-2 divide-x divide-border border-t border-border">
                      <div className="p-2.5 bg-secondary/30">
                        <span className="text-muted-foreground">MOQ</span>
                      </div>
                      <div className="p-2.5">
                        <span className="font-medium text-foreground">{currentMoq} units</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Right: Sticky Buy Box */}
            <div className="md:col-span-3">
              <div className="md:sticky md:top-20 space-y-3">
                {/* Price & Buy Box */}
                <div className="bg-card rounded-lg border border-border p-4 space-y-3">
                  {/* Price Display */}
                  <div>
                    {getPriceLabel() && (
                      <span className="text-[10px] font-medium text-accent bg-accent/10 px-1.5 py-0.5 rounded mb-1 inline-block">
                        {getPriceLabel()}
                      </span>
                    )}
                    <p className="text-sm text-muted-foreground">
                      ₹{Math.round(currentPrice * (1 + gstPercent / 100)).toLocaleString("en-IN")} <span className="text-xs">(Incl. of all taxes)</span>
                    </p>
                    <div className="flex items-baseline gap-2">
                      <p className="text-2xl font-bold text-foreground">
                        ₹{currentPrice.toLocaleString("en-IN")}
                      </p>
                      <span className="text-sm text-success font-medium">+{gstPercent}% GST</span>
                    </div>
                    {currentMrp > currentPrice && (
                      <p className="text-xs text-success font-medium mt-0.5">
                        You save ₹{(currentMrp - currentPrice).toLocaleString("en-IN")} ({Math.round(((currentMrp - currentPrice) / currentMrp) * 100)}% off)
                      </p>
                    )}
                  </div>

                  {/* Quantity Selector + MOQ */}
                  <div className="flex items-center gap-3">
                    <div className="flex items-center border border-border rounded-full">
                      <button
                        onClick={() => handleQuantityChange(-1)}
                        disabled={quantity <= currentMoq}
                        className="p-2 hover:bg-secondary rounded-l-full transition-colors disabled:opacity-40"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="w-10 text-center text-sm font-semibold">{quantity}</span>
                      <button
                        onClick={() => handleQuantityChange(1)}
                        className="p-2 hover:bg-secondary rounded-r-full transition-colors"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Minimum Order<br />Quantity- {currentMoq}
                    </p>
                  </div>

                  {!moqValid && (
                    <p className="text-xs text-destructive font-medium">
                      Minimum order quantity for this product is {currentMoq} units
                    </p>
                  )}

                  {/* CTA Buttons */}
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      className="bg-accent hover:bg-accent-hover text-[10px] sm:text-xs font-bold h-8 sm:h-9 uppercase tracking-wide rounded-md px-2"
                      onClick={handleAddToCartClick}
                      disabled={isAddingToCart || !moqValid}
                    >
                      {isAddingToCart ? "Adding..." : "ADD TO CART"}
                    </Button>
                    <Button
                      className="bg-primary hover:bg-primary/90 text-[10px] sm:text-xs font-bold h-8 sm:h-9 uppercase tracking-wide rounded-md px-2"
                      onClick={handleBuyNow}
                      disabled={isAddingToCart || !moqValid}
                    >
                      BUY NOW
                    </Button>
                  </div>

                  {/* Quick Actions Row */}
                  <div className="grid grid-cols-3 divide-x divide-border border border-border rounded-lg">
                    <button
                      onClick={() => window.open("tel:+917551120242")}
                      className="flex flex-col items-center gap-1.5 py-3 hover:bg-secondary/50 transition-colors"
                    >
                      <Phone className="h-5 w-5 text-primary" />
                      <span className="text-[10px] text-center text-muted-foreground leading-tight">
                        Call us at<br />+91 7551120242
                      </span>
                    </button>
                    <button
                      onClick={handleWhatsAppClick}
                      className="flex flex-col items-center gap-1.5 py-3 hover:bg-secondary/50 transition-colors"
                    >
                      <MessageCircle className="h-5 w-5 text-success" />
                      <span className="text-[10px] text-center text-muted-foreground leading-tight">
                        Buy on<br />Chat
                      </span>
                    </button>
                    <button
                      onClick={handleAddToRFQ}
                      className="flex flex-col items-center gap-1.5 py-3 hover:bg-secondary/50 transition-colors"
                    >
                      <FileText className="h-5 w-5 text-accent" />
                      <span className="text-[10px] text-center text-muted-foreground leading-tight">
                        Ask for Bulk<br />Qty Quote
                      </span>
                    </button>
                  </div>

                  {/* Delivery Pincode Check */}
                  <DeliveryChecker />

                  {/* Returns + Shipping - desktop: icon left + text right; tablet: icon top + text bottom */}
                  <div className="grid grid-cols-2 gap-2 pt-3 border-t border-border">
                    <div className="flex md:flex-row flex-col md:items-center items-center md:text-left text-center gap-1.5 md:gap-2.5 p-2.5 rounded-lg border border-border bg-secondary/20">
                      <div className="w-9 h-9 rounded-lg bg-success/10 flex items-center justify-center shrink-0">
                        <Shield className="h-4 w-4 text-success" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-foreground leading-tight">Returns</p>
                        <p className="text-[10px] text-muted-foreground leading-tight mt-0.5">As per Brand / 7 days</p>
                      </div>
                    </div>
                    <div className="flex md:flex-row flex-col md:items-center items-center md:text-left text-center gap-1.5 md:gap-2.5 p-2.5 rounded-lg border border-border bg-secondary/20">
                      <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                        <Truck className="h-4 w-4 text-primary" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-foreground leading-tight">Shipping</p>
                        <p className="text-[10px] text-muted-foreground leading-tight mt-0.5">Free for bulk orders</p>
                      </div>
                    </div>
                  </div>

                </div>
              </div>
            </div>
          </div>

          {/* Trust Badges - Card style: icon on top, text below */}
          <div className="bg-secondary/30 rounded-xl border border-border p-4 mt-6">
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
              {[
                { icon: Shield, label: "Brand Warranty", color: "text-accent" },
                { icon: CheckCircle2, label: "100% Original", color: "text-success" },
                { icon: Zap, label: "Secure Payment", color: "text-warning" },
                { icon: Award, label: "Buyer Protection", color: "text-primary" },
                { icon: Star, label: "Top Brands", color: "text-accent" },
                { icon: Truck, label: "Fast Delivery", color: "text-success" },
              ].map(({ icon: Icon, label, color }) => (
                <div key={label} className="flex flex-col items-center text-center gap-2 bg-card rounded-xl p-3 border border-border">
                  <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center">
                    <Icon className={cn("h-5 w-5", color)} />
                  </div>
                  <span className="text-[10px] sm:text-xs font-medium text-foreground leading-tight">{label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Related Products - 5 cols on tablet, 6 on desktop */}
          <RelatedProducts currentProductId={product.id} categoryId={product.category_id} />

          {/* Explore Other Variants - Card style like screenshot */}
          {variations.length > 1 && (
            <div className="mt-8">
              <h2 className="text-base font-extrabold text-foreground mb-4 uppercase tracking-wide">Explore Other Variants</h2>
              <div className="space-y-3">
                {variations.map((variant) => {
                  const vPrice = getRolePrice(product, variant);
                  const vMrp = getMrp(product, variant);
                  const savings = vMrp > vPrice ? vMrp - vPrice : 0;
                  const discountPct = vMrp > vPrice ? Math.round(((vMrp - vPrice) / vMrp) * 100) : 0;
                  const isSelected = selectedVariationId === variant.id;
                  const variantName = [variant.size, variant.color].filter(Boolean).join(" / ");
                  
                  return (
                    <div
                      key={variant.id}
                      className={cn(
                        "bg-card rounded-lg border p-4 transition-all",
                        isSelected ? "border-accent shadow-md" : "border-border hover:border-accent/40 hover:shadow-sm"
                      )}
                    >
                      <div className="flex items-start gap-4">
                        {/* Variant Image */}
                        <div className="flex-shrink-0">
                          {variant.color_image ? (
                            <img src={variant.color_image} alt={variantName} className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg object-cover border border-border" />
                          ) : product.images?.[0] ? (
                            <img src={product.images[0]} alt={variantName} className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg object-cover border border-border" />
                          ) : (
                            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg bg-secondary flex items-center justify-center border border-border">
                              <Package className="h-6 w-6 text-muted-foreground" />
                            </div>
                          )}
                        </div>

                        {/* Variant Info */}
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-foreground leading-snug line-clamp-2">
                            {product.name} {variantName && `(${variantName})`}
                          </p>
                          
                          {/* Attributes row */}
                          <div className="flex items-center gap-4 mt-1.5 text-xs text-muted-foreground">
                            {variant.size && (
                              <div>
                                <span className="text-muted-foreground">Size</span>
                                <p className="font-medium text-foreground">{variant.size}</p>
                              </div>
                            )}
                            {variant.color && (
                              <div>
                                <span className="text-muted-foreground">Color</span>
                                <p className="font-medium text-foreground">{variant.color}</p>
                              </div>
                            )}
                            {variant.sku && (
                              <span className="text-[10px] text-muted-foreground/70">SKU: {variant.sku}</span>
                            )}
                          </div>
                        </div>

                        {/* Price section */}
                        <div className="flex-shrink-0 text-right">
                          <p className="text-lg sm:text-xl font-bold text-foreground">₹{vPrice.toLocaleString("en-IN")}</p>
                          {vMrp > vPrice && (
                            <p className="text-xs text-muted-foreground line-through">₹{vMrp.toLocaleString("en-IN")}</p>
                          )}
                          {savings > 0 && (
                            <p className="text-xs text-success font-semibold mt-0.5">
                              You save ₹{savings.toLocaleString("en-IN")}!
                            </p>
                          )}
                          {discountPct > 0 && (
                            <Badge variant="outline" className="text-[10px] border-success/40 text-success mt-1">
                              {discountPct}% OFF
                            </Badge>
                          )}
                        </div>

                        {/* Action buttons - desktop */}
                        <div className="hidden sm:flex flex-col gap-2 flex-shrink-0">
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-xs h-8 px-4 border-accent text-accent hover:bg-accent hover:text-white"
                            onClick={() => {
                              handleVariantSelect(variant.id);
                              addToCart(product.id, currentMoq, variant.id);
                            }}
                          >
                            Add to Cart
                          </Button>
                          <Button
                            size="sm"
                            className="text-xs h-8 px-4 bg-primary hover:bg-primary/90"
                            onClick={() => {
                              handleVariantSelect(variant.id);
                              addToCart(product.id, currentMoq, variant.id).then(ok => {
                                if (ok) window.location.href = "/checkout";
                              });
                            }}
                          >
                            Buy Now
                          </Button>
                        </div>
                      </div>

                      {/* Action buttons - mobile */}
                      <div className="flex sm:hidden gap-2 mt-3">
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1 text-xs h-8 border-accent text-accent hover:bg-accent hover:text-white"
                          onClick={() => {
                            handleVariantSelect(variant.id);
                            addToCart(product.id, currentMoq, variant.id);
                          }}
                        >
                          Add to Cart
                        </Button>
                        <Button
                          size="sm"
                          className="flex-1 text-xs h-8 bg-primary hover:bg-primary/90"
                          onClick={() => {
                            handleVariantSelect(variant.id);
                            addToCart(product.id, currentMoq, variant.id).then(ok => {
                              if (ok) window.location.href = "/checkout";
                            });
                          }}
                        >
                          Buy Now
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Specifications, Description, Reviews & Custom Tabs */}
          <ProductTabs
            product={product}
            selectedSize={selectedSize}
            selectedColor={selectedColor}
            currentMoq={currentMoq}
          />

          {/* Recent Products - below tabs */}
          <RecentProducts currentProductId={product.id} />
        </div>
      </main>

      <Footer />
    </div>
  );
}

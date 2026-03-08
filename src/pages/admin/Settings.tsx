import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Store, Bell, Truck, Palette, Save, Loader2, LayoutDashboard, Plus, Trash2, GripVertical, FileText, Smartphone,
} from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { ImageUpload } from "@/components/admin/ImageUpload";

interface HomepageSection {
  id: string;
  title: string;
  category_id: string | null;
  background_image: string | null;
  sort_order: number;
  is_active: boolean;
  product_limit: number;
}

interface Category {
  id: string;
  name: string;
}

export default function AdminSettings() {
  const { toast } = useToast();
  const [isSaving, setIsSaving] = useState(false);

  // Store Settings
  const [storeSettings, setStoreSettings] = useState({
    storeName: "VendorHub Commerce",
    storeEmail: "contact@vendorhub.com",
    storePhone: "+91 7551120242",
    storeAddress: "123 Business Street, City, Country",
    storeGSTIN: "",
    currency: "INR",
    taxRate: "18",
    logoUrl: "",
    socialFacebook: "",
    socialInstagram: "",
    socialTwitter: "",
    socialYoutube: "",
    socialLinkedin: "",
    socialWhatsapp: "",
  });

  // Notification Settings
  const [notificationSettings, setNotificationSettings] = useState({
    orderNotifications: true,
    rfqNotifications: true,
    chatNotifications: true,
    lowStockAlerts: true,
    emailNotifications: true,
  });

  // Shipping Settings
  const [shippingSettings, setShippingSettings] = useState({
    enableShipping: true,
    freeShippingThreshold: "500",
    defaultShippingRate: "10",
    weightMultiplier: "0.5",
  });

  // Homepage Settings
  const [homepageSettings, setHomepageSettings] = useState({
    show_categories: true,
    hide_category_title_with_banner: false,
  });

  // CMS Pages
  const [pages, setPages] = useState({
    privacy_policy: "",
    terms_of_service: "",
    payment_terms: "",
    shipping_delivery: "",
  });

  // Bottom Menu Settings
  const [bottomMenuSettings, setBottomMenuSettings] = useState<{
    items: Array<{ type: "page" | "category"; id: string; label: string; icon: string; path: string; enabled: boolean }>;
  }>({
    items: [
      { type: "page", id: "home", label: "Home", icon: "Home", path: "/", enabled: true },
      { type: "page", id: "shop", label: "Shop", icon: "Grid3X3", path: "/products", enabled: true },
      { type: "page", id: "cart", label: "Cart", icon: "ShoppingCart", path: "/checkout", enabled: true },
      { type: "page", id: "account", label: "Account", icon: "User", path: "/dashboard", enabled: true },
      { type: "page", id: "rfq", label: "RFQ", icon: "FileText", path: "/rfq", enabled: false },
      { type: "page", id: "chat", label: "Chat", icon: "MessageSquare", path: "/chat", enabled: false },
      { type: "page", id: "help", label: "Help", icon: "HelpCircle", path: "/help", enabled: false },
      { type: "page", id: "track", label: "Track Order", icon: "Truck", path: "/track-order", enabled: false },
    ],
  });

  // Homepage Sections
  const [sections, setSections] = useState<HomepageSection[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [sectionsLoading, setSectionsLoading] = useState(true);

  useEffect(() => {
    fetchAllSettings();
  }, []);

  const fetchAllSettings = async () => {
    const [homepageRes, storeRes, sectionsRes, catsRes, bottomMenuRes, ...pageResults] = await Promise.all([
      supabase.from("site_settings").select("*").eq("key", "homepage").maybeSingle(),
      supabase.from("site_settings").select("*").eq("key", "store").maybeSingle(),
      supabase.from("homepage_sections").select("*").order("sort_order"),
      supabase.from("categories").select("id, name, slug, parent_id").eq("is_active", true).order("name"),
      supabase.from("site_settings").select("value").eq("key", "bottom_menu").maybeSingle(),
      supabase.from("site_settings").select("value").eq("key", "page_privacy_policy").maybeSingle(),
      supabase.from("site_settings").select("value").eq("key", "page_terms_of_service").maybeSingle(),
      supabase.from("site_settings").select("value").eq("key", "page_payment_terms").maybeSingle(),
      supabase.from("site_settings").select("value").eq("key", "page_shipping_delivery").maybeSingle(),
    ]);

    if (homepageRes.data?.value) {
      const v = homepageRes.data.value as any;
      setHomepageSettings({
        show_categories: v.show_categories ?? true,
        hide_category_title_with_banner: v.hide_category_title_with_banner ?? false,
      });
    }

    if (storeRes.data?.value) {
      const v = storeRes.data.value as any;
      setStoreSettings({
        storeName: v.storeName || "VendorHub Commerce",
        storeEmail: v.storeEmail || "contact@vendorhub.com",
        storePhone: v.storePhone || "+91 7551120242",
        storeAddress: v.storeAddress || "",
        storeGSTIN: v.storeGSTIN || "",
        currency: v.currency || "INR",
        taxRate: v.taxRate || "18",
        logoUrl: v.logoUrl || "",
        socialFacebook: v.socialFacebook || "",
        socialInstagram: v.socialInstagram || "",
        socialTwitter: v.socialTwitter || "",
        socialYoutube: v.socialYoutube || "",
        socialLinkedin: v.socialLinkedin || "",
        socialWhatsapp: v.socialWhatsapp || "",
      });
    }

    setSections(sectionsRes.data || []);
    setCategories(catsRes.data || []);

    // Load bottom menu settings
    if (bottomMenuRes.data?.value) {
      const v = bottomMenuRes.data.value as any;
      if (v.items && Array.isArray(v.items)) {
        setBottomMenuSettings({ items: v.items });
      }
    }
    
    // Load CMS pages
    setPages({
      privacy_policy: (pageResults[0]?.data?.value as any)?.content || "",
      terms_of_service: (pageResults[1]?.data?.value as any)?.content || "",
      payment_terms: (pageResults[2]?.data?.value as any)?.content || "",
      shipping_delivery: (pageResults[3]?.data?.value as any)?.content || "",
    });
    
    setSectionsLoading(false);
  };

  const handleSaveSettings = async () => {
    setIsSaving(true);
    await Promise.all([
      supabase.from("site_settings").upsert({ key: "homepage", value: homepageSettings as any }, { onConflict: "key" }),
      supabase.from("site_settings").upsert({ key: "store", value: storeSettings as any }, { onConflict: "key" }),
      supabase.from("site_settings").upsert({ key: "bottom_menu", value: bottomMenuSettings as any }, { onConflict: "key" }),
      supabase.from("site_settings").upsert({ key: "page_privacy_policy", value: { content: pages.privacy_policy } as any }, { onConflict: "key" }),
      supabase.from("site_settings").upsert({ key: "page_terms_of_service", value: { content: pages.terms_of_service } as any }, { onConflict: "key" }),
      supabase.from("site_settings").upsert({ key: "page_payment_terms", value: { content: pages.payment_terms } as any }, { onConflict: "key" }),
      supabase.from("site_settings").upsert({ key: "page_shipping_delivery", value: { content: pages.shipping_delivery } as any }, { onConflict: "key" }),
    ]);
    toast({ title: "Settings Saved", description: "Your settings have been updated successfully." });
    setIsSaving(false);
  };

  // Homepage Sections CRUD
  const addSection = async () => {
    const { data, error } = await supabase
      .from("homepage_sections")
      .insert({ title: "New Section", sort_order: sections.length })
      .select()
      .single();
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
      return;
    }
    setSections(prev => [...prev, data]);
    toast({ title: "Section Added" });
  };

  const updateSection = async (id: string, updates: Partial<HomepageSection>) => {
    const { error } = await supabase.from("homepage_sections").update(updates).eq("id", id);
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      setSections(prev => prev.map(s => s.id === id ? { ...s, ...updates } : s));
    }
  };

  const deleteSection = async (id: string) => {
    const { error } = await supabase.from("homepage_sections").delete().eq("id", id);
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      setSections(prev => prev.filter(s => s.id !== id));
      toast({ title: "Section Deleted" });
    }
  };

  const currencySymbol = storeSettings.currency === "INR" ? "₹" : "$";

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-display font-bold text-foreground">Settings</h1>
          <p className="text-muted-foreground">Manage your store configuration</p>
        </div>
        <Button onClick={handleSaveSettings} className="bg-gradient-accent gap-2" disabled={isSaving}>
          {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save Changes
        </Button>
      </div>

      <Tabs defaultValue="store" className="space-y-6">
        <TabsList className="flex flex-wrap gap-1 h-auto p-1 bg-secondary/50 rounded-lg">
          <TabsTrigger value="store" className="gap-2 flex-1 min-w-[100px]">
            <Store className="h-4 w-4" />
            Store
          </TabsTrigger>
          <TabsTrigger value="homepage" className="gap-2 flex-1 min-w-[100px]">
            <LayoutDashboard className="h-4 w-4" />
            Homepage
          </TabsTrigger>
          <TabsTrigger value="notifications" className="gap-2 flex-1 min-w-[100px]">
            <Bell className="h-4 w-4" />
            Notifications
          </TabsTrigger>
          <TabsTrigger value="shipping" className="gap-2 flex-1 min-w-[100px]">
            <Truck className="h-4 w-4" />
            Shipping
          </TabsTrigger>
          <TabsTrigger value="appearance" className="gap-2 flex-1 min-w-[100px]">
            <Palette className="h-4 w-4" />
            Appearance
          </TabsTrigger>
          <TabsTrigger value="pages" className="gap-2 flex-1 min-w-[100px]">
            <FileText className="h-4 w-4" />
            Pages
          </TabsTrigger>
          <TabsTrigger value="bottom-menu" className="gap-2 flex-1 min-w-[100px]">
            <Smartphone className="h-4 w-4" />
            Bottom Menu
          </TabsTrigger>
        </TabsList>

        {/* Store Settings */}
        <TabsContent value="store">
          <Card className="shadow-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Store className="h-5 w-5" />
                Store Information
              </CardTitle>
              <CardDescription>Basic information about your store</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Logo Upload */}
              <div className="space-y-2">
                <Label>Store Logo</Label>
                <p className="text-sm text-muted-foreground">Upload your store logo. It will appear on Header, Footer, Login, and Invoices.</p>
                <ImageUpload value={storeSettings.logoUrl} onChange={(url) => setStoreSettings(prev => ({ ...prev, logoUrl: url }))} bucket="product-images" />
              </div>
              <Separator />
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="storeName">Store Name</Label>
                  <Input id="storeName" value={storeSettings.storeName} onChange={(e) => setStoreSettings(prev => ({ ...prev, storeName: e.target.value }))} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="storeEmail">Contact Email</Label>
                  <Input id="storeEmail" type="email" value={storeSettings.storeEmail} onChange={(e) => setStoreSettings(prev => ({ ...prev, storeEmail: e.target.value }))} />
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="storePhone">Phone Number</Label>
                  <Input id="storePhone" value={storeSettings.storePhone} onChange={(e) => setStoreSettings(prev => ({ ...prev, storePhone: e.target.value }))} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="currency">Currency</Label>
                  <Select value={storeSettings.currency} onValueChange={(v) => setStoreSettings(prev => ({ ...prev, currency: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="INR">INR (₹)</SelectItem>
                      <SelectItem value="USD">USD ($)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="storeAddress">Store Address</Label>
                <Textarea id="storeAddress" value={storeSettings.storeAddress} onChange={(e) => setStoreSettings(prev => ({ ...prev, storeAddress: e.target.value }))} rows={2} />
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="taxRate">Default Tax Rate (%)</Label>
                  <Input id="taxRate" type="number" value={storeSettings.taxRate} onChange={(e) => setStoreSettings(prev => ({ ...prev, taxRate: e.target.value }))} className="w-32" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="storeGSTIN">GSTIN Number</Label>
                  <Input id="storeGSTIN" placeholder="e.g. 23AAAAA0000A1Z5" value={storeSettings.storeGSTIN} onChange={(e) => setStoreSettings(prev => ({ ...prev, storeGSTIN: e.target.value }))} />
                  <p className="text-xs text-muted-foreground">Displayed on invoices and website footer</p>
                </div>
              </div>
              <Separator />
              <div>
                <h3 className="font-semibold text-sm mb-3">Social Media Links</h3>
                <p className="text-sm text-muted-foreground mb-4">Add your social media URLs to display in the footer.</p>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Facebook</Label>
                    <Input placeholder="https://facebook.com/yourpage" value={storeSettings.socialFacebook} onChange={(e) => setStoreSettings(prev => ({ ...prev, socialFacebook: e.target.value }))} />
                  </div>
                  <div className="space-y-2">
                    <Label>Instagram</Label>
                    <Input placeholder="https://instagram.com/yourpage" value={storeSettings.socialInstagram} onChange={(e) => setStoreSettings(prev => ({ ...prev, socialInstagram: e.target.value }))} />
                  </div>
                  <div className="space-y-2">
                    <Label>Twitter / X</Label>
                    <Input placeholder="https://twitter.com/yourpage" value={storeSettings.socialTwitter} onChange={(e) => setStoreSettings(prev => ({ ...prev, socialTwitter: e.target.value }))} />
                  </div>
                  <div className="space-y-2">
                    <Label>YouTube</Label>
                    <Input placeholder="https://youtube.com/yourchannel" value={storeSettings.socialYoutube} onChange={(e) => setStoreSettings(prev => ({ ...prev, socialYoutube: e.target.value }))} />
                  </div>
                  <div className="space-y-2">
                    <Label>LinkedIn</Label>
                    <Input placeholder="https://linkedin.com/company/yourpage" value={storeSettings.socialLinkedin} onChange={(e) => setStoreSettings(prev => ({ ...prev, socialLinkedin: e.target.value }))} />
                  </div>
                  <div className="space-y-2">
                    <Label>WhatsApp</Label>
                    <Input placeholder="https://wa.me/919999999999" value={storeSettings.socialWhatsapp} onChange={(e) => setStoreSettings(prev => ({ ...prev, socialWhatsapp: e.target.value }))} />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Homepage Settings */}
        <TabsContent value="homepage">
          <div className="space-y-6">
            <Card className="shadow-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <LayoutDashboard className="h-5 w-5" />
                  Homepage Options
                </CardTitle>
                <CardDescription>Control which sections appear on your homepage</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Show "Shop by Category" Section</Label>
                    <p className="text-sm text-muted-foreground">Display the category grid on the homepage</p>
                  </div>
                  <Switch checked={homepageSettings.show_categories} onCheckedChange={(checked) => setHomepageSettings(prev => ({ ...prev, show_categories: checked }))} />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Hide Category Title When Banner Exists</Label>
                    <p className="text-sm text-muted-foreground">When a category has a banner image, hide the text title overlay</p>
                  </div>
                  <Switch checked={homepageSettings.hide_category_title_with_banner} onCheckedChange={(checked) => setHomepageSettings(prev => ({ ...prev, hide_category_title_with_banner: checked }))} />
                </div>
              </CardContent>
            </Card>

            {/* Homepage Sections Management */}
            <Card className="shadow-card">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Product Sections</CardTitle>
                    <CardDescription>Add custom product sections to the homepage (like "Featured Products")</CardDescription>
                  </div>
                  <Button onClick={addSection} size="sm" className="bg-accent hover:bg-accent-hover">
                    <Plus className="h-4 w-4 mr-1" /> Add Section
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {sectionsLoading ? (
                  <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin" /></div>
                ) : sections.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">No sections yet. Click "Add Section" to create one.</p>
                ) : (
                  <div className="space-y-4">
                    {sections.map((section) => (
                      <div key={section.id} className="border rounded-lg p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <GripVertical className="h-4 w-4 text-muted-foreground" />
                            <span className="font-medium text-sm">{section.title}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Switch checked={section.is_active} onCheckedChange={(v) => updateSection(section.id, { is_active: v })} />
                            <Button variant="ghost" size="icon" onClick={() => deleteSection(section.id)}>
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>
                        </div>
                        <div className="grid sm:grid-cols-2 gap-3">
                          <div>
                            <Label className="text-xs">Section Title</Label>
                            <Input
                              value={section.title}
                              onChange={(e) => setSections(prev => prev.map(s => s.id === section.id ? { ...s, title: e.target.value } : s))}
                              onBlur={() => updateSection(section.id, { title: section.title })}
                            />
                          </div>
                          <div>
                            <Label className="text-xs">Category Filter</Label>
                            <Select value={section.category_id || "all"} onValueChange={(v) => updateSection(section.id, { category_id: v === "all" ? null : v })}>
                              <SelectTrigger><SelectValue placeholder="All categories" /></SelectTrigger>
                              <SelectContent>
                                <SelectItem value="all">All Categories</SelectItem>
                                {categories.map(cat => (<SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>))}
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                        <div className="grid sm:grid-cols-2 gap-3">
                          <div>
                            <Label className="text-xs">Product Limit</Label>
                            <Input
                              type="number"
                              value={section.product_limit}
                              onChange={(e) => setSections(prev => prev.map(s => s.id === section.id ? { ...s, product_limit: parseInt(e.target.value) || 12 } : s))}
                              onBlur={() => updateSection(section.id, { product_limit: section.product_limit })}
                            />
                          </div>
                          <div>
                            <Label className="text-xs">Sort Order</Label>
                            <Input
                              type="number"
                              value={section.sort_order}
                              onChange={(e) => setSections(prev => prev.map(s => s.id === section.id ? { ...s, sort_order: parseInt(e.target.value) || 0 } : s))}
                              onBlur={() => updateSection(section.id, { sort_order: section.sort_order })}
                            />
                          </div>
                        </div>
                        <div>
                          <Label className="text-xs mb-1 block">Background Image (optional)</Label>
                          <ImageUpload value={section.background_image || ""} onChange={(url) => updateSection(section.id, { background_image: url || null })} bucket="product-images" />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Notification Settings */}
        <TabsContent value="notifications">
          <Card className="shadow-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Bell className="h-5 w-5" /> Notification Preferences</CardTitle>
              <CardDescription>Configure how you receive notifications</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {[
                { key: "orderNotifications", label: "New Order Notifications", desc: "Get notified when new orders are placed" },
                { key: "rfqNotifications", label: "RFQ Notifications", desc: "Get notified when new RFQ requests arrive" },
                { key: "chatNotifications", label: "Chat Notifications", desc: "Get notified when customers send messages" },
                { key: "lowStockAlerts", label: "Low Stock Alerts", desc: "Get alerts when product stock is low" },
                { key: "emailNotifications", label: "Email Notifications", desc: "Receive notifications via email" },
              ].map((item, idx) => (
                <div key={item.key}>
                  {idx > 0 && <Separator className="mb-4" />}
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>{item.label}</Label>
                      <p className="text-sm text-muted-foreground">{item.desc}</p>
                    </div>
                    <Switch
                      checked={(notificationSettings as any)[item.key]}
                      onCheckedChange={(checked) => setNotificationSettings(prev => ({ ...prev, [item.key]: checked }))}
                    />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Shipping Settings */}
        <TabsContent value="shipping">
          <Card className="shadow-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Truck className="h-5 w-5" /> Shipping Configuration</CardTitle>
              <CardDescription>Configure shipping rates and options</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div><Label>Enable Shipping</Label><p className="text-sm text-muted-foreground">Calculate shipping for orders</p></div>
                <Switch checked={shippingSettings.enableShipping} onCheckedChange={(checked) => setShippingSettings(prev => ({ ...prev, enableShipping: checked }))} />
              </div>
              <Separator />
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Free Shipping Threshold ({currencySymbol})</Label>
                  <Input type="number" value={shippingSettings.freeShippingThreshold} onChange={(e) => setShippingSettings(prev => ({ ...prev, freeShippingThreshold: e.target.value }))} />
                </div>
                <div className="space-y-2">
                  <Label>Default Shipping Rate ({currencySymbol})</Label>
                  <Input type="number" value={shippingSettings.defaultShippingRate} onChange={(e) => setShippingSettings(prev => ({ ...prev, defaultShippingRate: e.target.value }))} />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Appearance */}
        <TabsContent value="appearance">
          <Card className="shadow-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Palette className="h-5 w-5" /> Appearance Settings</CardTitle>
              <CardDescription>Customize the look and feel of your store</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8 text-muted-foreground">
                <Palette className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Theme customization coming soon</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Bottom Menu Settings */}
        <TabsContent value="bottom-menu">
          <div className="space-y-6">
            <Card className="shadow-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Smartphone className="h-5 w-5" />
                  Bottom Navigation Menu (Mobile)
                </CardTitle>
                <CardDescription>Select which pages to show in the mobile bottom navigation bar. Maximum 5 items recommended.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h3 className="font-semibold text-sm mb-3">Pages</h3>
                  <div className="space-y-3">
                    {bottomMenuSettings.items
                      .filter(item => item.type === "page")
                      .map((item) => (
                        <div key={item.id} className="flex items-center gap-3 p-2 rounded-lg border border-border hover:bg-secondary/30 transition-colors">
                          <Checkbox
                            checked={item.enabled}
                            onCheckedChange={(checked) => {
                              setBottomMenuSettings(prev => ({
                                items: prev.items.map(i => i.id === item.id ? { ...i, enabled: !!checked } : i),
                              }));
                            }}
                          />
                          <div className="flex-1">
                            <p className="text-sm font-medium">{item.label}</p>
                            <p className="text-xs text-muted-foreground">{item.path}</p>
                          </div>
                          <Input
                            value={item.label}
                            onChange={(e) => {
                              setBottomMenuSettings(prev => ({
                                items: prev.items.map(i => i.id === item.id ? { ...i, label: e.target.value } : i),
                              }));
                            }}
                            className="w-28 h-8 text-xs"
                            placeholder="Label"
                          />
                        </div>
                      ))}
                  </div>
                </div>

                <Separator />

                <div>
                  <h3 className="font-semibold text-sm mb-3">Categories</h3>
                  <p className="text-xs text-muted-foreground mb-3">Check categories to add them as bottom menu items. They will link to <code>/products?category=slug</code></p>
                  <div className="space-y-3 max-h-64 overflow-y-auto">
                    {categories.map((cat) => {
                      const catItem = bottomMenuSettings.items.find(i => i.id === `cat-${cat.id}`);
                      const isEnabled = !!catItem?.enabled;
                      return (
                        <div key={cat.id} className="flex items-center gap-3 p-2 rounded-lg border border-border hover:bg-secondary/30 transition-colors">
                          <Checkbox
                            checked={isEnabled}
                            onCheckedChange={(checked) => {
                              setBottomMenuSettings(prev => {
                                const existing = prev.items.find(i => i.id === `cat-${cat.id}`);
                                if (existing) {
                                  return {
                                    items: prev.items.map(i => i.id === `cat-${cat.id}` ? { ...i, enabled: !!checked } : i),
                                  };
                                }
                                return {
                                  items: [
                                    ...prev.items,
                                    {
                                      type: "category" as const,
                                      id: `cat-${cat.id}`,
                                      label: cat.name,
                                      icon: "Grid3X3",
                                      path: `/products?category=${(cat as any).slug || cat.id}`,
                                      enabled: true,
                                    },
                                  ],
                                };
                              });
                            }}
                          />
                          <div className="flex-1">
                            <p className="text-sm font-medium">{cat.name}</p>
                            <p className="text-xs text-muted-foreground">/products?category={(cat as any).slug || cat.id}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <Separator />

                <div className="bg-secondary/30 rounded-lg p-3">
                  <p className="text-xs text-muted-foreground">
                    <strong>Active items ({bottomMenuSettings.items.filter(i => i.enabled).length}):</strong>{" "}
                    {bottomMenuSettings.items.filter(i => i.enabled).map(i => i.label).join(", ") || "None"}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Pages / CMS */}
        <TabsContent value="pages">
          <Card className="shadow-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><FileText className="h-5 w-5" /> Content Pages</CardTitle>
              <CardDescription>Manage content for legal and informational pages (supports HTML)</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {[
                { key: "payment_terms", label: "Payment Terms", path: "/payment-terms" },
                { key: "shipping_delivery", label: "Shipping & Delivery", path: "/shipping-delivery" },
                { key: "privacy_policy", label: "Privacy Policy", path: "/privacy-policy" },
                { key: "terms_of_service", label: "Terms of Service", path: "/terms-of-service" },
              ].map((page, idx) => (
                <div key={page.key}>
                  {idx > 0 && <Separator className="mb-4" />}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label className="text-base font-semibold">{page.label}</Label>
                      <a href={page.path} target="_blank" rel="noopener noreferrer" className="text-xs text-accent hover:underline">Preview →</a>
                    </div>
                    <Textarea
                      value={(pages as any)[page.key]}
                      onChange={(e) => setPages(prev => ({ ...prev, [page.key]: e.target.value }))}
                      rows={8}
                      placeholder={`Enter ${page.label} content (HTML supported)...`}
                      className="font-mono text-xs"
                    />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

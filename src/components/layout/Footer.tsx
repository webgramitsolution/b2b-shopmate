import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { 
  Mail, Phone, MapPin, Linkedin, Factory, Award, 
  Globe, FileText, Shield, Clock, Facebook, Instagram, Twitter, Youtube, MessageCircle
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const quickLinks = [
  { label: "Products", href: "/products" },
  { label: "Request Quote", href: "/rfq" },
  { label: "Help & FAQ", href: "/help" },
  { label: "Quality Certifications", href: "#" },
  { label: "Contact Sales", href: "/chat" },
];

const buyerLinks = [
  { label: "How RFQ Works", href: "/rfq", icon: FileText },
  { label: "Bulk Orders", href: "/rfq", icon: Factory },
  { label: "Payment Terms", href: "/payment-terms", icon: Award },
  { label: "Shipping & Delivery", href: "/shipping-delivery", icon: Globe },
  { label: "Buyer Login", href: "/login", icon: Clock },
];

interface SocialLinks {
  facebook?: string;
  instagram?: string;
  twitter?: string;
  youtube?: string;
  linkedin?: string;
  whatsapp?: string;
}

interface StoreInfo {
  storeName: string;
  storeEmail: string;
  storePhone: string;
  storeAddress: string;
  storeGSTIN: string;
  logoUrl: string;
}

export function Footer() {
  const [store, setStore] = useState<StoreInfo>({
    storeName: "", storeEmail: "", storePhone: "", storeAddress: "", storeGSTIN: "", logoUrl: "",
  });
  const [social, setSocial] = useState<SocialLinks>({});

  useEffect(() => {
    const fetchSettings = async () => {
      const { data } = await supabase.from("site_settings").select("value").eq("key", "store").maybeSingle();
      if (data?.value) {
        const v = data.value as any;
        setStore({
          storeName: v.storeName || "",
          storeEmail: v.storeEmail || "",
          storePhone: v.storePhone || "",
          storeAddress: v.storeAddress || "",
          storeGSTIN: v.storeGSTIN || "",
          logoUrl: v.logoUrl || "",
        });
        setSocial({
          facebook: v.socialFacebook || "",
          instagram: v.socialInstagram || "",
          twitter: v.socialTwitter || "",
          youtube: v.socialYoutube || "",
          linkedin: v.socialLinkedin || "",
          whatsapp: v.socialWhatsapp || "",
        });
      }
    };
    fetchSettings();
  }, []);

  const socialIcons = [
    { key: "facebook", icon: Facebook, url: social.facebook },
    { key: "instagram", icon: Instagram, url: social.instagram },
    { key: "twitter", icon: Twitter, url: social.twitter },
    { key: "youtube", icon: Youtube, url: social.youtube },
    { key: "linkedin", icon: Linkedin, url: social.linkedin },
    { key: "whatsapp", icon: MessageCircle, url: social.whatsapp },
  ].filter(s => s.url);

  const displayPhone = store.storePhone || "+91 755-112-0242";
  const displayEmail = store.storeEmail || "sales@vendorhub.com";
  const displayAddress = store.storeAddress || "Industrial Area, Phase-II\nBhopal, MP 462001, India";

  return (
    <footer className="bg-primary text-primary-foreground">
      {/* Main Footer */}
      <div className="container mx-auto px-4 py-8 md:py-16">
        {/* Desktop/Tablet View */}
        <div className="hidden sm:grid sm:grid-cols-2 md:grid-cols-5 gap-6 md:gap-8">
          {/* Company Info */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              {store.logoUrl ? (
                <img src={store.logoUrl} alt="Logo" className="h-10 w-auto object-contain" />
              ) : (
                <>
                  <div className="w-10 h-10 rounded-lg bg-accent flex items-center justify-center">
                    <span className="text-xl font-bold text-accent-foreground">V</span>
                  </div>
                  <span className="text-xl font-display font-bold">
                    Vendor<span className="text-accent">Hub</span>
                  </span>
                </>
              )}
            </div>
            <p className="text-primary-foreground/70 text-sm leading-relaxed">
              Your trusted B2B industrial supplier. ISO 9001:2015 certified with 15+ years of 
              manufacturing excellence.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="font-display font-semibold text-lg mb-5">Quick Links</h4>
            <ul className="space-y-3">
              {quickLinks.map((link) => (
                <li key={link.label}>
                  <Link to={link.href} className="text-primary-foreground/70 hover:text-accent transition-colors text-sm">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* For Buyers */}
          <div>
            <h4 className="font-display font-semibold text-lg mb-5">For Buyers</h4>
            <ul className="space-y-3">
              {buyerLinks.map((link) => (
                <li key={link.label}>
                  <Link to={link.href} className="text-primary-foreground/70 hover:text-accent transition-colors text-sm flex items-center gap-2">
                    <link.icon className="h-3.5 w-3.5" />
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="font-display font-semibold text-lg mb-5">Contact Us</h4>
            <ul className="space-y-3">
              <li className="flex items-start gap-2 text-sm">
                <MapPin className="h-4 w-4 mt-0.5 text-accent flex-shrink-0" />
                <span className="text-primary-foreground/70 whitespace-pre-line">{displayAddress}</span>
              </li>
              <li>
                <a href={`tel:${displayPhone}`} className="flex items-center gap-2 text-sm text-primary-foreground/70 hover:text-accent transition-colors">
                  <Phone className="h-4 w-4 text-accent" />
                  {displayPhone}
                </a>
              </li>
              <li>
                <a href={`mailto:${displayEmail}`} className="flex items-center gap-2 text-sm text-primary-foreground/70 hover:text-accent transition-colors">
                  <Mail className="h-4 w-4 text-accent" />
                  {displayEmail}
                </a>
              </li>
            </ul>
          </div>

          {/* Connect */}
          <div>
            <h4 className="font-display font-semibold text-lg mb-5">Connect</h4>
            <div className="flex flex-wrap gap-3">
              {socialIcons.length > 0 ? socialIcons.map(({ key, icon: Icon, url }) => (
                <a key={key} href={url} target="_blank" rel="noopener noreferrer" className="w-9 h-9 rounded-full bg-primary-light flex items-center justify-center hover:bg-accent transition-colors" aria-label={key}>
                  <Icon className="h-4 w-4" />
                </a>
              )) : (
                <a href="#" className="w-9 h-9 rounded-full bg-primary-light flex items-center justify-center hover:bg-accent transition-colors" aria-label="LinkedIn">
                  <Linkedin className="h-4 w-4" />
                </a>
              )}
            </div>
            <div className="mt-4 space-y-2">
              <p className="text-xs text-primary-foreground/50 uppercase tracking-wider font-medium">Certifications</p>
              <div className="flex flex-wrap gap-2">
                <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-primary-light text-[11px]">
                  <Shield className="h-3 w-3 text-accent" />
                  ISO 9001
                </div>
                <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-primary-light text-[11px]">
                  <FileText className="h-3 w-3 text-accent" />
                  GST
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Mobile View Only - Accordion */}
        <div className="sm:hidden space-y-4">
          {/* Company Info */}
          <div className="space-y-4 pb-4 border-b border-primary-light">
            <div className="flex items-center gap-2">
              {store.logoUrl ? (
                <img src={store.logoUrl} alt="Logo" className="h-10 w-auto object-contain" />
              ) : (
                <>
                  <div className="w-10 h-10 rounded-lg bg-accent flex items-center justify-center">
                    <span className="text-xl font-bold text-accent-foreground">V</span>
                  </div>
                  <span className="text-xl font-display font-bold">
                    Vendor<span className="text-accent">Hub</span>
                  </span>
                </>
              )}
            </div>
            <p className="text-primary-foreground/70 text-sm leading-relaxed">
              Your trusted B2B industrial supplier. ISO 9001:2015 certified with 15+ years of 
              manufacturing excellence.
            </p>
            <div className="flex flex-wrap gap-2">
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary-light text-xs">
                <Shield className="h-3 w-3 text-accent" /> ISO 9001
              </div>
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary-light text-xs">
                <FileText className="h-3 w-3 text-accent" /> GST Compliant
              </div>
            </div>
            {socialIcons.length > 0 && (
              <div className="flex gap-3 pt-2">
                {socialIcons.map(({ key, icon: Icon, url }) => (
                  <a key={key} href={url} target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-full bg-primary-light flex items-center justify-center hover:bg-accent transition-colors" aria-label={key}>
                    <Icon className="h-5 w-5" />
                  </a>
                ))}
              </div>
            )}
          </div>

          <Accordion type="multiple" className="w-full">
            <AccordionItem value="quick-links" className="border-primary-light">
              <AccordionTrigger className="text-primary-foreground hover:text-accent py-3">
                <span className="font-semibold">Quick Links</span>
              </AccordionTrigger>
              <AccordionContent className="pb-4">
                <ul className="space-y-3">
                  {quickLinks.map((link) => (
                    <li key={link.label}>
                      <Link to={link.href} className="text-primary-foreground/70 hover:text-accent transition-colors text-sm">{link.label}</Link>
                    </li>
                  ))}
                </ul>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="for-buyers" className="border-primary-light">
              <AccordionTrigger className="text-primary-foreground hover:text-accent py-3">
                <span className="font-semibold">For Buyers</span>
              </AccordionTrigger>
              <AccordionContent className="pb-4">
                <ul className="space-y-3">
                  {buyerLinks.map((link) => (
                    <li key={link.label}>
                      <Link to={link.href} className="text-primary-foreground/70 hover:text-accent transition-colors text-sm flex items-center gap-2">
                        <link.icon className="h-3.5 w-3.5" /> {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="contact" className="border-primary-light border-b-0">
              <AccordionTrigger className="text-primary-foreground hover:text-accent py-3">
                <span className="font-semibold">Contact Us</span>
              </AccordionTrigger>
              <AccordionContent className="pb-2">
                <ul className="space-y-4">
                  <li className="flex items-start gap-3 text-sm">
                    <MapPin className="h-5 w-5 mt-0.5 text-accent flex-shrink-0" />
                    <span className="text-primary-foreground/70 whitespace-pre-line">{displayAddress}</span>
                  </li>
                  <li>
                    <a href={`tel:${displayPhone}`} className="flex items-center gap-3 text-sm text-primary-foreground/70 hover:text-accent transition-colors">
                      <Phone className="h-5 w-5 text-accent" /> {displayPhone}
                    </a>
                  </li>
                  <li>
                    <a href={`mailto:${displayEmail}`} className="flex items-center gap-3 text-sm text-primary-foreground/70 hover:text-accent transition-colors">
                      <Mail className="h-5 w-5 text-accent" /> {displayEmail}
                    </a>
                  </li>
                </ul>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-primary-light">
        <div className="container mx-auto px-4 py-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-1.5 md:gap-4">
            <p className="text-primary-foreground/60 text-xs text-center md:text-left">
              © {new Date().getFullYear()} {store.storeName || "VendorHub"} Industrial Supplies. All rights reserved.
            </p>
            <div className="flex flex-wrap justify-center gap-2 md:gap-5">
              <Link to="/privacy-policy" className="text-primary-foreground/60 hover:text-accent text-xs transition-colors">Privacy Policy</Link>
              <Link to="/terms-of-service" className="text-primary-foreground/60 hover:text-accent text-xs transition-colors">Terms of Service</Link>
              {store.storeGSTIN && (
                <span className="text-primary-foreground/60 text-xs">GSTIN: {store.storeGSTIN}</span>
              )}
              {store.storePhone && (
                <span className="text-primary-foreground/60 text-xs">Ph: {store.storePhone}</span>
              )}
              {store.storeEmail && (
                <span className="text-primary-foreground/60 text-xs">{store.storeEmail}</span>
              )}
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

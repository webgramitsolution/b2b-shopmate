import { useState, useEffect } from "react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SEOHead } from "@/components/SEOHead";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";

interface PageContentProps {
  pageKey: string;
  title: string;
}

export default function PageContent({ pageKey, title }: PageContentProps) {
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      const { data } = await supabase
        .from("site_settings")
        .select("value")
        .eq("key", `page_${pageKey}`)
        .maybeSingle();
      if (data?.value) {
        const v = data.value as any;
        setContent(v.content || "");
      }
      setLoading(false);
    };
    fetch();
  }, [pageKey]);

  return (
    <div className="min-h-screen bg-background">
      <SEOHead title={title} description={`${title} - VendorHub`} />
      <Header />
      <main className="pt-4 pb-20">
        <div className="container mx-auto px-4 max-w-3xl">
          <h1 className="text-2xl md:text-3xl font-display font-bold text-foreground mb-6">{title}</h1>
          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-5/6" />
            </div>
          ) : content ? (
            <div 
              className="prose prose-sm max-w-none text-foreground [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:mt-6 [&_h2]:mb-3 [&_p]:text-muted-foreground [&_p]:leading-relaxed [&_ul]:text-muted-foreground [&_ol]:text-muted-foreground [&_li]:mb-1"
              dangerouslySetInnerHTML={{ __html: content }}
            />
          ) : (
            <p className="text-muted-foreground">This page content has not been set up yet. Please contact the admin.</p>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}

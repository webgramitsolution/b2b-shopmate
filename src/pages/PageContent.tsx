import { useState, useEffect, useMemo } from "react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SEOHead } from "@/components/SEOHead";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";

interface PageContentProps {
  pageKey: string;
  title: string;
}

function formatPlainTextToHtml(text: string): string {
  // If already has HTML tags, return as-is
  if (/<[a-z][\s\S]*>/i.test(text)) return text;

  // Auto-format plain text
  const lines = text.split('\n');
  let html = '';
  let inList = false;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      if (inList) { html += '</ul>'; inList = false; }
      continue;
    }

    // Detect numbered headings like "1. INTRODUCTION" or "2. ELIGIBILITY"
    const headingMatch = trimmed.match(/^(\d+)\.\s+([A-Z][A-Z\s&]+)(?:\s|$)/);
    if (headingMatch) {
      if (inList) { html += '</ul>'; inList = false; }
      const rest = trimmed.slice(headingMatch[0].length).trim();
      html += `<h2>${headingMatch[1]}. ${headingMatch[2].trim()}</h2>`;
      if (rest) html += `<p>${rest}</p>`;
      continue;
    }

    // Detect bullet points
    if (trimmed.startsWith('•') || trimmed.startsWith('-') || trimmed.match(/^\([a-z]\)/)) {
      if (!inList) { html += '<ul>'; inList = true; }
      const content = trimmed.replace(/^[•\-]\s*/, '').replace(/^\([a-z]\)\s*/, '');
      html += `<li>${content}</li>`;
      continue;
    }

    // Detect inline patterns like (a), (b) etc in a single line
    if (trimmed.includes('(a)') && trimmed.includes('(b)')) {
      if (inList) { html += '</ul>'; inList = false; }
      const parts = trimmed.split(/\([a-z]\)\s*/g).filter(Boolean);
      html += '<ul>';
      parts.forEach(p => { if (p.trim()) html += `<li>${p.trim()}</li>`; });
      html += '</ul>';
      continue;
    }

    if (inList) { html += '</ul>'; inList = false; }
    html += `<p>${trimmed}</p>`;
  }

  if (inList) html += '</ul>';
  return html;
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

  const formattedContent = useMemo(() => formatPlainTextToHtml(content), [content]);

  return (
    <div className="min-h-screen bg-background">
      <SEOHead title={`${title} - Fitting Cart`} description={`${title} - Fitting Cart`} />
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
          ) : formattedContent ? (
            <div 
              className="prose prose-sm max-w-none text-foreground
                [&_h2]:text-lg [&_h2]:font-bold [&_h2]:mt-8 [&_h2]:mb-3 [&_h2]:text-foreground [&_h2]:border-b [&_h2]:border-border [&_h2]:pb-2
                [&_p]:text-muted-foreground [&_p]:leading-relaxed [&_p]:mb-4
                [&_ul]:text-muted-foreground [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-4 [&_ul]:space-y-1
                [&_ol]:text-muted-foreground [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:mb-4
                [&_li]:mb-1 [&_li]:leading-relaxed
                [&_strong]:text-foreground [&_strong]:font-semibold"
              dangerouslySetInnerHTML={{ __html: formattedContent }}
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

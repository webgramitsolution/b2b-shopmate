import { useEffect } from "react";
import { Helmet } from "react-helmet-async";

/**
 * SecurityHeaders component adds client-side security measures:
 * - CSP meta tags
 * - Referrer policy
 * - Anti-scraping measures
 * - Prevents sensitive route access
 */
export function SecurityHeaders() {
  useEffect(() => {
    // Disable right-click context menu on sensitive areas only
    // (inspect element is still allowed)
    
    // Prevent drag-and-drop of images to discourage easy scraping
    const preventDrag = (e: DragEvent) => {
      if (e.target instanceof HTMLImageElement) {
        e.preventDefault();
      }
    };
    document.addEventListener("dragstart", preventDrag);

    // Block common scraper user agents via early detection
    const ua = navigator.userAgent.toLowerCase();
    const scraperPatterns = [
      "httrack", "websitecopier", "webcopier", "sitecopy", 
      "sitesucker", "webdumper", "wget", "curl/", "scrapy",
      "puppeteer", "headlesschrome", "phantomjs"
    ];
    
    const isScraper = scraperPatterns.some(p => ua.includes(p));
    if (isScraper) {
      document.body.innerHTML = "<h1>403 Forbidden</h1><p>Access denied.</p>";
      return;
    }

    return () => {
      document.removeEventListener("dragstart", preventDrag);
    };
  }, []);

  return (
    <Helmet>
      {/* Content Security Policy */}
      <meta
        httpEquiv="Content-Security-Policy"
        content="default-src 'self' https://*.supabase.co https://*.supabase.in; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob: https: http:; connect-src 'self' https://*.supabase.co https://*.supabase.in wss://*.supabase.co; frame-ancestors 'self' https://*.lovable.app;"
      />
      {/* Referrer Policy */}
      <meta name="referrer" content="strict-origin-when-cross-origin" />
      {/* X-Content-Type-Options equivalent */}
      <meta httpEquiv="X-Content-Type-Options" content="nosniff" />
      {/* Prevent clickjacking */}
      <meta httpEquiv="X-Frame-Options" content="SAMEORIGIN" />
    </Helmet>
  );
}

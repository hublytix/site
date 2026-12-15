
import fs from "fs";
import path from "path";
import { pathToFileURL } from "url";
import * as esbuild from "esbuild";

const OUT = path.resolve("../public");
const tmp = path.resolve(".build");
fs.mkdirSync(tmp, { recursive: true });
fs.mkdirSync(path.join(OUT, "assets"), { recursive: true });

// 1. client bundle
for (const f of fs.readdirSync(path.join(OUT, "assets"))) if (/^hublytix-app\..*\.js$/.test(f)) fs.unlinkSync(path.join(OUT, "assets", f));
const client = await esbuild.build({
  entryPoints: ["src/client.jsx"], bundle: true, minify: true, format: "esm", target: "es2020", write: false,
  define: { "process.env.NODE_ENV": '"production"' }, loader: { ".jsx": "jsx" }, jsx: "automatic",
});
const js = client.outputFiles[0].contents;
const hash = (await import("crypto")).createHash("sha1").update(js).digest("hex").slice(0, 10);
const jsName = "hublytix-app." + hash + ".js";
fs.writeFileSync(path.join(OUT, "assets", jsName), js);

// 2. server bundle for prerendering
await esbuild.build({
  entryPoints: ["src/server.jsx"], bundle: true, platform: "node", format: "esm", outfile: path.join(tmp, "server.mjs"),
  external: ["react", "react-dom"], define: { "process.env.NODE_ENV": '"production"' }, loader: { ".jsx": "jsx" }, jsx: "automatic", logLevel: "error",
});
const { render, PAGES, PAGE_ORDER, BLUEPRINT, jsonLd, pageTitle, pageDesc, pageUrl } = await import(pathToFileURL(path.join(tmp, "server.mjs")).href);

const analytics = fs.readFileSync("head-analytics.html", "utf8");
const esc = (x) => x.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const OG = "https://hublytix.ai/assets/og-hublytix-1200x630.png";

const page = (k) => {
  const t = esc(pageTitle(k)), d = esc(pageDesc(k)), u = pageUrl(k);
  return '<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n' + analytics +
    "<title>" + t + "</title>\n" +
    '<meta name="description" content="' + d + '">\n' +
    '<link rel="canonical" href="' + u + '">\n' +
    '<meta name="robots" content="index, follow, max-image-preview:large">\n' +
    '<meta name="theme-color" content="#060B19">\n' +
    '<meta property="og:site_name" content="Hublytix">\n<meta property="og:locale" content="en_IN">\n<meta property="og:type" content="website">\n' +
    '<meta property="og:url" content="' + u + '">\n<meta property="og:title" content="' + t + '">\n<meta property="og:description" content="' + d + '">\n' +
    '<meta property="og:image" content="' + OG + '">\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n<meta property="og:image:alt" content="Hublytix. Built for the AI Era. Orchestrated.">\n' +
    '<meta name="twitter:card" content="summary_large_image">\n<meta name="twitter:title" content="' + t + '">\n<meta name="twitter:description" content="' + d + '">\n<meta name="twitter:image" content="' + OG + '">\n' +
    '<link rel="icon" type="image/svg+xml" href="/assets/hublytix-favicon-final.svg">\n<link rel="apple-touch-icon" href="/assets/favicon-blue-512.png">\n' +
    '<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n' +
    '<link href="https://fonts.googleapis.com/css2?family=Outfit:wght@600;700;800&family=Space+Grotesk:wght@400;500;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">\n' +
    '<script type="application/ld+json" id="ld-json">' + jsonLd(k).replace(/</g, "\\u003c") + "<\/script>\n" +
    '<script type="module" src="/assets/' + jsName + '"><\/script>\n</head>\n<body>\n<div id="root">' + render(k) + "</div>\n</body>\n</html>\n";
};

for (const k of PAGE_ORDER) {
  const slug = PAGES[k].slug;
  const dir = slug === "/" ? OUT : path.join(OUT, slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "index.html"), page(k));
}

// 3. sitemap: rebuilt from scratch so removed pages can never linger
const LASTMOD = "2026-12-13";
const urls = [];
for (const k of PAGE_ORDER) {
  const legal = ["privacy", "terms", "refunds", "cookies"].includes(k);
  const pri = k === "home" ? "1.0" : ["solutions", "agentic", "growth", "design"].includes(k) ? "0.9" : legal ? "0.3" : "0.7";
  urls.push([pageUrl(k), k === "home" ? "weekly" : legal ? "yearly" : "monthly", pri]);
}
urls.splice(1, 0, ["https://hublytix.ai/meta-ads-fix-kit", "weekly", "0.9"]);
urls.splice(urls.findIndex((u) => u[0].endsWith("/solutions/design")) + 1, 0, ["https://hublytix.ai/solutions/brand-experience", "monthly", "0.7"]);
const sm = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  urls.map(([loc, cf, pr]) => "  <url>\n    <loc>" + loc + "</loc>\n    <lastmod>" + LASTMOD + "</lastmod>\n    <changefreq>" + cf + "</changefreq>\n    <priority>" + pr + "</priority>\n  </url>\n").join("") + "</urlset>\n";
fs.writeFileSync(path.join(OUT, "sitemap.xml"), sm);

// 4. llms.txt: answer-first summary for AI answer engines
const isLegal = (k) => ["privacy", "terms", "refunds", "cookies"].includes(k);
const L = (k, label) => "- [" + (label || PAGES[k].name) + "](" + pageUrl(k) + "): " + BLUEPRINT[k].sample;
const llms = [
  "# Hublytix", "",
  "> Built for the AI Era. Orchestrated. Hublytix (Hublytix LLP, India) runs AI agent deployment, full-service digital growth and design as one AI-orchestrated system for B2B, B2C and D2C brands, so a business is ready for buyers who are humans and for the AI agents that research on their behalf.", "",
  "## What Hublytix does", "",
  "Hublytix offers three core solutions that run as one loop:", "",
  "1. Agentic AI Deployment: AI agents and bots that run daily operations around the clock with human approvals, evaluations and rollback.",
  "2. Full-Service Digital Growth: agent-ready websites, SEO, AEO (answer engine optimization), GEO (generative engine optimization), email and performance marketing.",
  "3. Design: logo, branding, social media creatives and paid ad creatives, produced with AI and directed by designers.", "",
  "## AI System", "", L("solutions", "System Overview"), L("agentic"), L("growth"), L("design"), "- [Brand Experience](https://hublytix.ai/solutions/brand-experience): Curated corporate gift sets organised by occasion for 2027.", "",
  "## Explore", "", L("home"), L("industries"), L("process"), "",
  "## Resources", "", L("resources", "Resource Library"), L("case-studies"), "",
  "## About Us", "", L("about", "Our Story"), L("contact"), "",
  "## Also on this site", "", "- [Meta Ads Fix Kit](https://hublytix.ai/meta-ads-fix-kit): A one-time digital guide for fixing Meta ads.", "",
  "## Legal", "",
].concat(PAGE_ORDER.filter(isLegal).map((k) => L(k))).concat(["", "## Contact", "", "- Email: hello@hublytix.ai", "- Sitemap: https://hublytix.ai/sitemap.xml", ""]).join("\n");
fs.writeFileSync(path.join(OUT, "llms.txt"), llms);

// 5. robots.txt: search engines and AI crawlers are welcome
const bots = ["Googlebot", "Bingbot", "Google-Extended", "OAI-SearchBot", "GPTBot", "ChatGPT-User", "ClaudeBot", "Claude-SearchBot", "Claude-User", "PerplexityBot", "Perplexity-User", "Applebot", "Applebot-Extended", "DuckDuckBot", "CCBot"];
const robots = bots.map((b) => "User-agent: " + b + "\nAllow: /\n").join("\n") + "\nUser-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: https://hublytix.ai/sitemap.xml\n";
fs.writeFileSync(path.join(OUT, "robots.txt"), robots);

console.log("built", PAGE_ORDER.length, "pages;", jsName, js.length, "bytes");

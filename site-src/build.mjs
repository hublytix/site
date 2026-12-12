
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

// 3. sitemap: keep every existing URL, add the new pages once
const smPath = path.join(OUT, "sitemap.xml");
let sm = fs.readFileSync(smPath, "utf8");
for (const k of PAGE_ORDER) {
  const loc = pageUrl(k);
  if (sm.includes("<loc>" + loc + "</loc>")) continue;
  const pri = k === "home" ? "1.0" : ["solutions", "agentic", "growth", "design"].includes(k) ? "0.9" : "0.7";
  sm = sm.replace("</urlset>", "  <url>\n    <loc>" + loc + "</loc>\n    <changefreq>monthly</changefreq>\n    <priority>" + pri + "</priority>\n  </url>\n</urlset>");
}
fs.writeFileSync(smPath, sm);

// 4. llms.txt
const llms = ["# Hublytix", "", "> Built for the AI Era. Orchestrated. Hublytix runs AI agent deployment, full-service digital growth and design as one AI-orchestrated system for B2B, B2C and D2C brands.", "", "## Pages", ""]
  .concat(PAGE_ORDER.map((k) => "- [" + PAGES[k].name + "](" + pageUrl(k) + "): " + BLUEPRINT[k].purpose + "."))
  .concat(["", "## Also on this site", "", "- [Meta Ads Fix Kit](https://hublytix.ai/meta-ads-fix-kit)", "- [HubSpot duplicate contacts](https://hublytix.ai/hubspot-duplicates)", "- [Blog](https://hublytix.ai/blog)", "", "## Contact", "", "- hello@hublytix.ai", ""]).join("\n");
fs.writeFileSync(path.join(OUT, "llms.txt"), llms);

console.log("built", PAGE_ORDER.length, "pages;", jsName, js.length, "bytes");

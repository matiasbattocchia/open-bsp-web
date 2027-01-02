import { defineConfig, type Plugin } from "vite";
import fs from "node:fs";
import path from "node:path";

const root = import.meta.dirname;
const SITE = "https://openbsp.dev";
const PAGES = ["", "pricing", "blog/supabase-patterns", "terms", "privacy-policy", "refund-policy", "acceptable-use"];

/** {{>name}} is src/parts/name.html; {{stars}} and {{forks}} are the counts of open-bsp-api on GitHub. */
function parts(): Plugin {
  // Used when GitHub doesn't answer the build; the page asks again when it opens (src/counts.ts).
  const last = { stars: 762, forks: 376 };
  const ask = async () => {
    try {
      const r = await fetch("https://api.github.com/repos/matiasbattocchia/open-bsp-api", { signal: AbortSignal.timeout(5000) });
      if (!r.ok) throw new Error(String(r.status));
      const d = (await r.json()) as { stargazers_count: number; forks_count: number };
      return { stars: d.stargazers_count, forks: d.forks_count };
    } catch (e) { console.warn(`GitHub counts: ${e}, using ${last.stars} and ${last.forks}`); return last; }
  };
  let counts: ReturnType<typeof ask> | undefined;
  const fill = (html: string): string => html.replace(/\{\{>(\w+)\}\}/g, (_, name) => fill(fs.readFileSync(path.join(root, "src/parts", name + ".html"), "utf8").trim()));
  return {
    name: "parts",
    transformIndexHtml: {
      order: "pre",
      async handler(html) {
        const c = await (counts ??= ask());
        return fill(html).replace(/\{\{(stars|forks)\}\}/g, (_, k: "stars" | "forks") => c[k].toLocaleString("en-US"));
      },
    },
  };
}

/** What search engines and link previews read: each page's address and preview tags, from its title and description, and the sitemap. */
function found(): Plugin {
  return {
    name: "found",
    transformIndexHtml(html, { path: file }) {
      if (file === "/404.html") return;
      const url = SITE + file.replace(/index\.html$/, "");
      const read = (pattern: RegExp) => {
        const text = html.match(pattern)?.[1];
        if (!text) throw new Error(`${file} has no ${pattern}`);
        return text;
      };
      const tags: Record<string, string> = {
        "og:site_name": "OpenBSP", "og:type": "website", "og:url": url,
        "og:title": read(/<title>(.+?)<\/title>/), "og:description": read(/<meta name="description" content="(.+?)"/),
        "og:image": `${SITE}/share.png`, "og:image:width": "1200", "og:image:height": "630",
        "og:image:alt": "A hermit crab with a server for a shell waves from a beach at sunset",
      };
      // A page may say any of them in its own way.
      const lines = Object.entries(tags).filter(([k]) => !html.includes(`property="${k}"`)).map(([k, v]) => `<meta property="${k}" content="${v}" />`);
      return html.replace("</head>", ["", `<link rel="canonical" href="${url}" />`, ...lines, `<meta name="twitter:card" content="summary_large_image" />`].join("\n  ") + "\n</head>");
    },
    generateBundle() {
      const urls = PAGES.map((p) => `  <url><loc>${SITE}/${p && p + "/"}</loc></url>`);
      this.emitFile({ type: "asset", fileName: "sitemap.xml", source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n` });
    },
  };
}

export default defineConfig({
  plugins: [parts(), found()],
  build: {
    target: "es2022",
    rollupOptions: { input: [...PAGES.map((p) => path.join(root, p, "index.html")), path.join(root, "404.html")] },
  },
});

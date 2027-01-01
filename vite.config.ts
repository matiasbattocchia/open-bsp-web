import { defineConfig, type Plugin } from "vite";
import fs from "node:fs";
import path from "node:path";

const root = import.meta.dirname;
const PAGES = ["", "pricing", "terms", "privacy-policy", "refund-policy", "acceptable-use"];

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

export default defineConfig({
  plugins: [parts()],
  build: {
    target: "es2022",
    rollupOptions: { input: PAGES.map((p) => path.join(root, p, "index.html")) },
  },
});

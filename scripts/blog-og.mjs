// After `vite build`: write dist/blog/<slug>/index.html for every blog post,
// a copy of dist/index.html with that post's title, description and image in
// the meta tags. WhatsApp and other link previews do not run JS, so without
// this every blog link shows the site-wide og-default.jpg.
// Image: public/og/blog/<slug>.jpg if it exists, else the post's cover.
import { build } from "esbuild";
import { readFileSync, writeFileSync, mkdirSync, existsSync, rmSync } from "node:fs";
import { pathToFileURL } from "node:url";

const SITE_URL = "https://rehvampfoundation.org";
const tmp = "node_modules/.blog-og-site.mjs";
await build({ entryPoints: ["src/site.ts"], bundle: true, format: "esm", platform: "node", outfile: tmp, logLevel: "error" });
const { BLOG_POSTS, SITE } = await import(pathToFileURL(tmp).href);
rmSync(tmp);

const base = readFileSync("dist/index.html", "utf8");
const esc = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const abs = (p) => (/^https?:/.test(p) ? p : SITE_URL + (p.startsWith("/") ? p : "/" + p));

for (const post of BLOG_POSTS) {
  const url = `${SITE_URL}/blog/${post.slug}`;
  const title = esc(`${post.title} · ${SITE.name}`);
  const desc = esc(post.excerpt);
  const img = abs(existsSync(`public/og/blog/${post.slug}.jpg`) ? `/og/blog/${post.slug}.jpg` : post.image);
  const html = base
    .replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`)
    .replace(/(<meta\s+name="description"\s+content=")[^"]*"/, `$1${desc}"`)
    .replace(/(<link rel="canonical" href=")[^"]*"/, `$1${url}"`)
    .replace(/(<meta property="og:type" content=")[^"]*"/, `$1article"`)
    .replace(/(<meta property="og:title" content=")[^"]*"/, `$1${title}"`)
    .replace(/(<meta\s+property="og:description"\s+content=")[^"]*"/, `$1${desc}"`)
    .replace(/(<meta property="og:url" content=")[^"]*"/, `$1${url}"`)
    .replace(/(<meta property="og:image" content=")[^"]*"/, `$1${img}"`)
    .replace(/(<meta name="twitter:title" content=")[^"]*"/, `$1${title}"`)
    .replace(/(<meta\s+name="twitter:description"\s+content=")[^"]*"/, `$1${desc}"`)
    .replace(/(<meta name="twitter:image" content=")[^"]*"/, `$1${img}"`);
  mkdirSync(`dist/blog/${post.slug}`, { recursive: true });
  writeFileSync(`dist/blog/${post.slug}/index.html`, html);
}
console.log(`blog-og: wrote ${BLOG_POSTS.length} blog pages`);

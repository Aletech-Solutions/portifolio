// Builds one static page per blog post at blog/<slug>/index.html, from post.html and blog/posts.json,
// so link previews (LinkedIn, X, WhatsApp, Slack...) see the title, description and cover image
// without running JavaScript. No dependencies. Run: node scripts/build-posts.mjs
import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SITE = (process.env.SITE_URL || "https://www.xandai.org").replace(/\/$/, "");
const AUTHOR = "Alexandre Vieira";
const BLOG = join(ROOT, "blog");

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const safeRel = (src) => (typeof src === "string" && /^(?!\w+:|\/\/)[^\s"'<>]+$/.test(src) ? src.replace(/^\/+/, "") : null);
const imgType = (p) => (/\.png$/i.test(p) ? "image/png" : /\.webp$/i.test(p) ? "image/webp" : "image/jpeg");

// inline formatting: escape everything, then re-open `code`, **bold**, *italic*, [text](https://...)
function inline(s) {
  const out = [];
  let rest = String(s);
  while (rest.length) {
    const m = rest.match(/`([^`]+)`|\*\*([^*]+)\*\*|\*([^*]+)\*|\[([^\]]+)\]\((https:\/\/[^)\s"<>]+)\)/);
    if (!m) { out.push(esc(rest)); break; }
    if (m.index > 0) out.push(esc(rest.slice(0, m.index)));
    if (m[1] !== undefined) out.push(`<code>${esc(m[1])}</code>`);
    else if (m[2] !== undefined) out.push(`<strong>${esc(m[2])}</strong>`);
    else if (m[3] !== undefined) out.push(`<em>${esc(m[3])}</em>`);
    else out.push(`<a href="${esc(m[5])}" rel="noopener" target="_blank">${esc(m[4])}</a>`);
    rest = rest.slice(m.index + m[0].length);
  }
  return out.join("");
}

function renderBody(blocks) {
  const rows = [];
  let list = null;
  const flush = () => { if (list) { rows.push(list); list = null; } };
  for (let raw of blocks || []) {
    raw = String(raw);
    const li = raw.match(/^(\d+|[a-z]|[ivx]+)\.\s+(.*)$/i);
    if (li) {
      if (!list || list.ordered !== Boolean(li[1])) { flush(); list = { ordered: Boolean(li[1]), items: [] }; }
      list.items.push(li[2]);
      continue;
    }
    flush();
    const img = raw.match(/^!\[([^\]]*)\]\(([^)\s]+)\)(?:\s*\|\s*(.*))?$/);
    if (img && safeRel(img[2])) {
      const src = safeRel(img[2]), sz = imageSize(join(ROOT, src));
      rows.push(`<figure class="prose__fig"><img src="/${esc(src)}" alt="${esc(img[1])}" loading="lazy"${sz ? ` width="${sz.w}" height="${sz.h}"` : ""}>${img[3] ? `<figcaption>${inline(img[3])}</figcaption>` : ""}</figure>`);
    } else if (raw.startsWith("```")) rows.push(`<pre tabindex="0"><code>${esc(raw.replace(/^```[^\n]*\n?/, "").replace(/\n?```\s*$/, ""))}</code></pre>`);
    else if (raw.startsWith("## ")) rows.push(`<h2>${esc(raw.slice(3))}</h2>`);
    else if (raw.startsWith("> ")) rows.push(`<blockquote>${inline(raw.slice(2))}</blockquote>`);
    else rows.push(`<p>${inline(raw)}</p>`);
  }
  flush();
  return rows.map((r) =>
    typeof r === "string" ? r
      : `<${r.ordered ? "ol" : "ul"} class="prose__list">${r.items.map((i) => `<li>${inline(i)}</li>`).join("")}</${r.ordered ? "ol" : "ul"}>`
  ).join("\n        ");
}

function imageSize(file) {
  // width/height for og:image:width/height; JPEG SOF or PNG IHDR. Returns null if unknown.
  try {
    const b = readFileSync(file);
    if (b[0] === 0x89 && b[1] === 0x50) return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
    if (b[0] === 0xff && b[1] === 0xd8) {
      let i = 2;
      while (i < b.length) {
        if (b[i] !== 0xff) { i++; continue; }
        const m = b[i + 1], len = b.readUInt16BE(i + 2);
        if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { w: b.readUInt16BE(i + 7), h: b.readUInt16BE(i + 5) };
        i += 2 + len;
      }
    }
  } catch {}
  return null;
}

const template = readFileSync(join(ROOT, "post.html"), "utf8");
const posts = (JSON.parse(readFileSync(join(BLOG, "posts.json"), "utf8")).posts || [])
  .filter((p) => p && p.slug && p.title && !p.draft && /^[a-z0-9][a-z0-9-]*$/.test(p.slug));

// remove pages of posts that no longer exist (only folders this script made)
for (const d of readdirSync(BLOG)) {
  const dir = join(BLOG, d);
  if (statSync(dir).isDirectory() && existsSync(join(dir, ".generated"))) {
    if (!posts.some((p) => p.slug === d)) rmSync(dir, { recursive: true });
  }
}

for (const p of posts) {
  const url = `${SITE}/blog/${p.slug}/`;
  const desc = p.summary || p.title;
  const cover = safeRel(p.cover);
  const coverAbs = cover ? `${SITE}/${cover}` : `${SITE}/assets/og-card.jpg`;
  const size = cover ? imageSize(join(ROOT, cover)) : null;
  const title = `${p.title} — ${AUTHOR}`;

  const meta = [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(desc)}">`,
    `<meta name="author" content="${esc(p.author || AUTHOR)}">`,
    `<link rel="canonical" href="${url}">`,
    `<meta property="og:site_name" content="${AUTHOR}">`,
    `<meta property="og:type" content="article">`,
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:title" content="${esc(p.title)}">`,
    `<meta property="og:description" content="${esc(desc)}">`,
    `<meta property="og:image" content="${coverAbs}">`,
    `<meta property="og:image:secure_url" content="${coverAbs}">`,
    `<meta property="og:image:type" content="${imgType(coverAbs)}">`,
    size ? `<meta property="og:image:width" content="${size.w}">\n<meta property="og:image:height" content="${size.h}">` : "",
    `<meta property="og:image:alt" content="${esc(p.coverAlt || p.title)}">`,
    p.date ? `<meta property="article:published_time" content="${esc(p.date)}">` : "",
    `<meta property="article:author" content="${esc(p.author || AUTHOR)}">`,
    ...(p.tags || []).map((t) => `<meta property="article:tag" content="${esc(t)}">`),
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${esc(p.title)}">`,
    `<meta name="twitter:description" content="${esc(desc)}">`,
    `<meta name="twitter:image" content="${coverAbs}">`,
  ].filter(Boolean).join("\n");

  const tags = (p.tags || []).length ? `<ul class="tags tags--left">${p.tags.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` : "";
  const article = `<article id="post" data-static="1">
      <header class="head">
        <p class="label">${esc(p.date || "")}${p.author ? " · " + esc(p.author) : ""}</p>
        <h1 class="post__title">${esc(p.title)}</h1>
        ${tags}
      </header>
      ${cover ? `<img class="post__cover" src="/${esc(cover)}" alt="${esc(p.coverAlt || "")}"${size ? ` width="${size.w}" height="${size.h}"` : ""}>` : ""}
      <div class="prose">
        ${renderBody(p.body)}
      </div>
    </article>`;

  let html = template
    // drop the generic head tags the template carries
    .replace(/<title>[\s\S]*?<\/title>\n?/, "")
    .replace(/<meta name="description"[^>]*>\n?/, "")
    .replace(/<meta property="og:[^"]+"[^>]*>\n?/g, "")
    .replace(/<meta name="viewport"[^>]*>/, (m) => `${m}\n${meta}`)
    // relative asset and page links -> absolute, since the page lives at /blog/<slug>/
    .replace(/(href|src)="(?!https?:|data:|mailto:|#|\/)([^"]+)"/g, (_, a, v) => `${a}="/${v.replace(/^index\.html/, "")}"`)
    .replace(/<article id="post"[\s\S]*?<\/article>/, article);

  const dir = join(BLOG, p.slug);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "index.html"), html);
  writeFileSync(join(dir, ".generated"), "made by scripts/build-posts.mjs\n");
  console.log(`built /blog/${p.slug}/`);
}
console.log(`${posts.length} post page(s)`);

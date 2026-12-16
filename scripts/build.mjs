import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import MarkdownIt from 'markdown-it';
import hljs from 'highlight.js';

export const base = '/tech-blog/';
const origin = 'https://ravello.rocks';
const output = path.resolve('dist');
const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const headingId = value => value.toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, '').replace(/\s/g, '-');
const formatDate = date => new Intl.DateTimeFormat('en', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(date + 'T12:00:00Z'));
const md = new MarkdownIt({
  html: false, linkify: true, typographer: false,
  highlight(code, language) {
    if (language && hljs.getLanguage(language)) return hljs.highlight(code, { language, ignoreIllegals: true }).value;
    return md.utils.escapeHtml(code);
  }
});

function layout({ title, description, canonical, body, schema, article = false }) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(title)}</title><meta name="description" content="${escape(description)}">
<link rel="canonical" href="${escape(canonical)}"><link rel="stylesheet" href="${base}assets/site.css">
<link rel="alternate" type="application/rss+xml" title="Engineering notes" href="${base}feed.xml">
<meta property="og:type" content="${article ? 'article' : 'website'}"><meta property="og:title" content="${escape(title)}">
<meta property="og:description" content="${escape(description)}"><meta property="og:url" content="${escape(canonical)}">
<meta name="twitter:card" content="summary">
${article ? '<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-3550462089051925" crossorigin="anonymous"></script>' : ''}
${schema ? '<script type="application/ld+json">' + JSON.stringify(schema).replace(/</g, '\\u003c') + '</script>' : ''}
</head><body><header class="site-header"><div class="header-inner">
<a class="brand" href="${base}"><span class="brand-mark">&lt;/&gt;</span><span>Engineering notes</span></a>
<nav aria-label="Main navigation"><a href="${base}">Articles</a><a href="/">ravello</a></nav>
</div></header><main>${body}</main><footer class="site-footer"><span>© ${new Date().getUTCFullYear()} Carmine DiMascio</span><a href="/privacy.html">Privacy</a><a href="${base}feed.xml">RSS</a></footer></body></html>`;
}

export function build() {
  const posts = fs.readdirSync('src/posts').filter(f => f.endsWith('.md')).map(file => {
    const { data, content } = matter(fs.readFileSync(path.join('src/posts', file), 'utf8'));
    if (!data.title || !data.description || !/^\d{4}-\d{2}-\d{2}$/.test(data.date) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(data.slug)) throw new Error('Invalid front matter in ' + file);
    const tokens = md.parse(content, {});
    const headings = [];
    const ids = new Map();
    tokens.forEach((token, i) => {
      if (token.type !== 'heading_open') return;
      const label = tokens[i + 1].content;
      const id = headingId(label) || 'section';
      const count = ids.get(id) || 0;
      ids.set(id, count + 1);
      const unique = count ? id + '-' + count : id;
      token.attrSet('id', unique);
      if (token.tag === 'h2' || token.tag === 'h3') headings.push({ label, id: unique });
    });
    return { ...data, tags: data.tags || [], html: md.renderer.render(tokens, md.options, {}), headings,
      minutes: Math.max(1, Math.ceil(content.trim().split(/\s+/).length / 220)) };
  }).sort((a,b) => b.date.localeCompare(a.date));
  if (new Set(posts.map(p => p.slug)).size !== posts.length) throw new Error('Duplicate post slug');
  fs.rmSync(output, { recursive: true, force: true });
  fs.mkdirSync(output, { recursive: true });
  fs.cpSync('public', output, { recursive: true });
  const write = (file, text) => { const target = path.join(output, file); fs.mkdirSync(path.dirname(target), { recursive: true }); fs.writeFileSync(target, text); };
  const tags = post => post.tags.map(tag => '<span class="tag">' + escape(tag) + '</span>').join('');
  const cards = posts.map(post => `<article class="post-card"><div class="post-meta"><time datetime="${post.date}">${formatDate(post.date)}</time><span>·</span><span>${post.minutes} min read</span></div>
<h2><a href="${base}${post.slug}/">${escape(post.title)}</a></h2><p>${escape(post.description)}</p><div class="tags">${tags(post)}</div></article>`).join('');
  write('index.html', layout({ title: 'Engineering notes | Carmine DiMascio', description: 'Articles on software engineering, machine learning, and developer tools by Carmine DiMascio.', canonical: origin + base,
    body: `<div class="index-wrap"><section class="intro"><p class="eyebrow">Carmine DiMascio / Engineering</p><h1>Engineering notes</h1><p>Writing about software, machine learning, and the tools that make development work.</p></section><section class="post-list" aria-label="Articles">${cards}</section></div>`,
    schema: { '@context':'https://schema.org', '@type':'Blog', name:'Engineering notes', url:origin + base, author:{'@type':'Person',name:'Carmine DiMascio'} }
  }));
  for (const post of posts) {
    const canonical = origin + base + post.slug + '/';
    const toc = post.headings.length > 3 ? `<nav class="toc" aria-label="On this page"><h2>On this page</h2><ul>${post.headings.map(h => '<li><a href="#' + escape(h.id) + '">' + escape(h.label) + '</a></li>').join('')}</ul></nav>` : '';
    write(post.slug + '/index.html', layout({ title: post.title + ' | Engineering notes', description: post.description, canonical, article: true,
      schema: { '@context':'https://schema.org', '@type':'BlogPosting', headline:post.title, description:post.description, datePublished:post.date, url:canonical, author:{'@type':'Person',name:'Carmine DiMascio'} },
      body: `<div class="article-wrap"><a class="back-link" href="${base}">← All articles</a><article><header class="article-header"><div class="post-meta"><time datetime="${post.date}">${formatDate(post.date)}</time><span>·</span><span>${post.minutes} min read</span></div><h1>${escape(post.title)}</h1><p class="dek">${escape(post.description)}</p><div class="tags">${tags(post)}</div></header>${toc}<div class="prose">${post.html}</div></article><aside class="blog-ad" aria-label="Advertisement"><span>Advertisement</span><ins class="adsbygoogle" style="display:block" data-ad-client="ca-pub-3550462089051925" data-ad-slot="5703455953" data-ad-format="auto" data-full-width-responsive="true"></ins><script>(window.adsbygoogle = window.adsbygoogle || []).push({});</script></aside></div>`
    }));
  }
  const urls = [origin + base, ...posts.map(p => origin + base + p.slug + '/')];
  write('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + urls.map(url => '<url><loc>' + escape(url) + '</loc></url>').join('') + '</urlset>\n');
  write('feed.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>Engineering notes</title><link>' + origin + base + '</link><description>Articles by Carmine DiMascio</description>' + posts.map(p => '<item><title>' + escape(p.title) + '</title><link>' + origin + base + p.slug + '/</link><guid>' + origin + base + p.slug + '/</guid><pubDate>' + new Date(p.date + 'T12:00:00Z').toUTCString() + '</pubDate><description>' + escape(p.description) + '</description></item>').join('') + '</channel></rss>\n');
}
if (process.argv[1] && path.resolve(process.argv[1]) === new URL(import.meta.url).pathname) build();

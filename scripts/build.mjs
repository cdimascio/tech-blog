import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import MarkdownIt from 'markdown-it';
import hljs from 'highlight.js';
import { fieldArt } from './field-art.mjs';

const analyticsHead = "<!-- Google Analytics -->\n<script async src=\"https://www.googletagmanager.com/gtag/js?id=G-T73CLFKBMC\"></script>\n<script>\n  window.dataLayer = window.dataLayer || [];\n  function gtag(){dataLayer.push(arguments);}\n  gtag('js', new Date());\n  gtag('config', 'G-T73CLFKBMC', {\n    page_location: location.origin + location.pathname,\n    allow_google_signals: false,\n    allow_ad_personalization_signals: false\n  });\n</script>\n<!-- End Google Analytics -->";
export const base = '/tech/';
const origin = 'https://ravello.rocks';
const output = path.resolve('dist');
const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const headingId = value => value.toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, '').replace(/\s/g, '-');
const formatDate = date => new Intl.DateTimeFormat('en', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(date + 'T12:00:00Z'));
const resume = base + 'CarmineDiMascioResume.pdf';
const profiles = [
  ['GitHub', 'Code & projects', 'https://github.com/cdimascio'],
  ['LinkedIn', 'Professional profile', 'https://www.linkedin.com/in/carmine'],
  ['Medium', 'More writing', 'https://medium.com/@cdimascio'],
  ['X / Twitter', 'Short updates', 'https://www.twitter.com/CarmineDiMascio'],
  ['SoundCloud', 'Music & recordings', 'https://soundcloud.com/cdimascio/sets/carmine-and-bob-tracks'],
  ['Résumé', 'PDF · 2 pages', resume],
];
const md = new MarkdownIt({
  html: false, linkify: true, typographer: false,
  highlight(code, language) {
    if (language && hljs.getLanguage(language)) return hljs.highlight(code, { language, ignoreIllegals: true }).value;
    return md.utils.escapeHtml(code);
  }
});
const arrow = '<span class="link-arrow" aria-hidden="true">↗</span>';
const profileLinks = () => profiles.map(([name, detail, url]) =>
  '<a class="profile-link" href="' + escape(url) + '"><span><strong>' + escape(name) + '</strong><small>' +
  escape(detail) + '</small></span>' + arrow + '</a>').join('');
const tags = post => post.tags.map(tag => '<span class="tag">' + escape(tag) + '</span>').join('');
const byline = { '@type': 'Person', name: 'Carmine DiMascio', url: origin + base, sameAs: profiles.slice(0,5).map(p => p[2]) };

function layout({ title, description, canonical, body, schema, article = false, showAd = false }) {
  return '<!doctype html><html lang="en"><head>' + analyticsHead + '<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>' + escape(title) + '</title><meta name="description" content="' + escape(description) + '">' +
    '<meta name="theme-color" content="#101618"><meta name="robots" content="index,follow">' +
    '<link rel="canonical" href="' + escape(canonical) + '"><link rel="icon" type="image/svg+xml" href="' + base + 'assets/mark.svg">' +
    '<link rel="stylesheet" href="' + base + 'assets/site.css"><link rel="alternate" type="application/rss+xml" title="Carmine DiMascio · Engineering notes" href="' + base + 'feed.xml">' +
    '<meta property="og:type" content="' + (article ? 'article' : 'website') + '"><meta property="og:site_name" content="Carmine DiMascio">' +
    '<meta property="og:title" content="' + escape(title) + '"><meta property="og:description" content="' + escape(description) + '">' +
    '<meta property="og:url" content="' + escape(canonical) + '"><meta name="twitter:card" content="summary">' +
    (showAd ? '<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-3550462089051925" crossorigin="anonymous"></script>' : '') +
    (schema ? '<script type="application/ld+json">' + JSON.stringify(schema).replace(/</g, '\\u003c') + '</script>' : '') +
    '</head><body>' + '<a class="skip-link" href="#main">Skip to content</a>' +
    '<header class="site-header"><div class="header-inner"><a class="brand" href="' + base + '"><span class="brand-mark">CD<span>.</span></span><span class="brand-name">Carmine DiMascio</span></a>' +
    '<nav aria-label="Main navigation"><a href="' + base + '#writing">Writing</a><a href="' + base + '#profile">Profile</a><a class="nav-resume" href="' + resume + '">Résumé ' + arrow + '</a></nav></div></header>' +
    '<main id="main">' + body + '</main><footer class="site-footer"><div class="footer-inner"><span>© ' + new Date().getUTCFullYear() + ' Carmine DiMascio</span>' +
    '<div><a href="' + base + 'feed.xml">RSS</a><a href="/tech/privacy/">Privacy</a><a href="/">ravello</a></div></div></footer></body></html>';
}

export function build() {
  const posts = fs.readdirSync('src/posts').filter(f => f.endsWith('.md')).map(file => {
    const { data, content } = matter(fs.readFileSync(path.join('src/posts', file), 'utf8'));
    if (!data.title || !data.description || !/^\d{4}-\d{2}-\d{2}$/.test(data.date) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(data.slug)) throw new Error('Invalid front matter in ' + file);
    if (data.updated !== undefined && (!/^\d{4}-\d{2}-\d{2}$/.test(data.updated) || data.updated < data.date))
      throw new Error('Invalid revision date in ' + file);
    const tokens = md.parse(content, {}), headings = [], ids = new Map();
    tokens.forEach((token, i) => {
      if (token.type !== 'heading_open') return;
      const label = tokens[i + 1].content, id = headingId(label) || 'section', count = ids.get(id) || 0;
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
  const archive = post => post.date < '2020-01-01';
  const topics = [
    ['API design', /OpenAPI|REST|Swagger|Express/i],
    ['Java & Kotlin', /^(Java|Kotlin|JVM)$/i],
    ['Scala', /Scala|PlayFramework/i],
    ['JavaScript', /JavaScript|Node.js|ReactNative/i],
    ['Testing', /test|JUnit|Specs2/i],
  ];
  const link = post => '<li><a href="' + base + post.slug + '/">' + escape(post.title) + '</a></li>';
  const browse = '<details class="browse"><summary>Browse by topic</summary>' + topics.map(([label, pattern]) =>
    '<h3>' + label + '</h3><ul>' + posts.filter(p => p.tags.some(t => pattern.test(t))).map(link).join('') + '</ul>').join('') + '</details>';
  function related(post) {
    const tags = post.tags.map(tag => tag.toLowerCase());
    const score = other => other.tags.filter(tag => tags.includes(tag.toLowerCase())).length;
    const matches = posts.filter(p => p !== post && score(p)).sort((a,b) => score(b)-score(a)).slice(0,2);
    return matches.length ? '<nav class="related" aria-label="Related articles"><h2>Related reading</h2><ul>' + matches.map(link).join('') + '</ul></nav>' : '';
  }
  const cards = posts.map((post, i) =>
    (archive(post) && !archive(posts[i-1] ?? post) ? '<h2 id="archive">Historical archive</h2><p class="profile-intro">From my original blog and Medium, 2013–2019. Articles are sorted by original publication date. Revised tutorials also show when they were updated.</p>' : '') +
    '<article class="post-card"><div class="post-number">' + String(i + 1).padStart(2,'0') + '</div><div class="post-content">' +
    '<div class="post-meta"><time datetime="' + post.date + '">' + formatDate(post.date) + '</time><span>·</span><span>' + post.minutes + ' min read</span></div>' +
    '<h3><a href="' + base + post.slug + '/">' + escape(post.title) + ' <span aria-hidden="true">→</span></a></h3>' +
    '<p>' + escape(post.summary || post.description) + '</p><div class="tags">' + tags(post) + '</div></div></article>').join('');
  const home = '<div class="page-wrap"><section class="hero" aria-labelledby="hero-title"><div class="hero-copy">' +
    '<p class="kicker"><span class="signal-dot"></span> TECHNICAL PORTFOLIO</p><h1 id="hero-title">Carmine<br>DiMascio<span class="hero-period">.</span></h1>' +
    '<p class="hero-role">Technical leader &amp; engineer</p><p class="hero-description">Notes on distributed systems, applied AI, and building tools developers love.</p>' +
    '<div class="hero-actions"><a class="text-action" href="#writing">Explore writing <span aria-hidden="true">↓</span></a><a class="text-action" href="' + resume + '">View résumé ' + arrow + '</a></div></div>' +
    '<div class="hero-visual"><div class="visual-top"><span>FIELD STUDY</span><span>FIG. 01</span></div>' + fieldArt() +
    '<div class="visual-bottom"><span>● &nbsp; SIGNAL / SYSTEMS</span><span>3D MESH</span></div></div></section>' +
    '<div class="content-grid"><section id="writing" class="writing" aria-labelledby="writing-title"><div class="section-heading"><div><p class="kicker">SELECTED WORK &amp; ARCHIVE</p><h2 id="writing-title">Engineering notes</h2></div><span class="count">' + posts.length + ' articles</span></div>' + browse + '<p class="profile-intro"><a href="#archive">Jump to the historical archive ↓</a></p>' + cards + '</section>' +
    '<aside id="profile" class="profile-panel" aria-labelledby="profile-title"><p class="kicker">PROFILE</p><h2 id="profile-title">About me</h2><p class="profile-intro">I’m Carmine DiMascio, maintainer of <a href="https://github.com/cdimascio/express-openapi-validator">express-openapi-validator</a> and creator of <a href="/tuner/">Stringline</a>. I perform as <a href="/">Ravello</a> in Boston.</p><div class="profile-links">' + profileLinks() + '</div></aside></div></div>';
  write('index.html', layout({ title: 'Carmine DiMascio | Technical Portfolio & Engineering Notes',
    description: 'Carmine DiMascio’s technical portfolio and engineering notes on distributed systems, applied AI, and developer tools.',
    canonical: origin + base, body: home, schema: { '@context':'https://schema.org', '@type':'ProfilePage', url:origin + base, mainEntity:byline } }));
  for (const post of posts) {
    // New posts and imports are ad-free until individually reviewed.
    const showAd = post.ads === true;
    const canonical = origin + base + post.slug + '/';
    const toc = post.headings.length > 3 ? '<nav class="toc" aria-label="On this page"><h2>On this page</h2><ul>' +
      post.headings.map(h => '<li><a href="#' + escape(h.id) + '">' + escape(h.label) + '</a></li>').join('') + '</ul></nav>' : '';
    const body = '<div class="article-wrap"><a class="back-link" href="' + base + '#writing">← All articles</a><article><header class="article-header">' +
      '<div class="post-meta"><time datetime="' + post.date + '">' + formatDate(post.date) + '</time><span>·</span><span>' + post.minutes + ' min read</span></div>' +
      '<h1>' + escape(post.title) + '</h1><p class="dek">' + escape(post.summary || post.description) + '</p><div class="tags">' + tags(post) + '</div></header>' +
      (post.updated ? '<p class="archive-note">Updated <time datetime="' + post.updated + '">' + formatDate(post.updated) + '</time></p>' :
       archive(post) ? '<p class="archive-note">From the ' + post.date.slice(0,4) + ' archive. Examples use the versions available then. <a href="/tech/#writing">Recent writing →</a></p>' : '') +
      (post.featuredImage ? '<img class="featured-image" src="' + escape(post.featuredImage) + '" alt="' + escape(post.featuredImageAlt || '') + '">' : '') +
      toc + '<div class="prose">' + post.html + '</div></article>' +
      (showAd ? '<aside class="blog-ad" aria-label="Advertisement"><span>Advertisement</span>' +
      '<ins class="adsbygoogle" style="display:block" data-ad-client="ca-pub-3550462089051925" data-ad-slot="5703455953" data-ad-format="auto" data-full-width-responsive="true"></ins>' +
      '<script>(window.adsbygoogle = window.adsbygoogle || []).push({});</script></aside>' : '') +
      related(post) + '<div class="article-author"><span class="author-mark">CD.</span><div><strong>Carmine DiMascio</strong><br><a href="' + base + '#profile">View profile and links →</a></div></div></div>';
    write(post.slug + '/index.html', layout({ title: post.title + ' | Carmine DiMascio', description: post.summary || post.description, canonical, article: true, showAd, body,
      schema: { '@context':'https://schema.org', '@type':'BlogPosting', headline:post.title, description:post.summary || post.description, datePublished:post.date, dateModified:post.updated, url:canonical, author:byline } }));
  }
  // A post must be opted in and reviewed. Verify the emitted files, including static utility pages.
  const reviewed = new Set([
    'llm-agents-lightweight-tool-selection-with-bert', 'working-with-scala-futures',
    'java-logging-using-the-java-logging-apis', 'applying-the-builder-pattern',
  ]);
  for (const file of fs.readdirSync(output, { recursive: true })) {
    if (!file.endsWith('.html')) continue;
    const html = fs.readFileSync(path.join(output, file), 'utf8');
    const post = posts.find(p => file === path.join(p.slug, 'index.html'));
    if (post?.ads === true) {
      if (!reviewed.has(post.slug) || (html.match(/adsbygoogle\.js/g) || []).length !== 1 ||
          (html.match(/data-ad-slot=/g) || []).length !== 1 || !html.includes('</article><aside class="blog-ad"'))
        throw new Error('Review ad placement in ' + file);
    } else if (/adsbygoogle|googlesyndication|data-ad-slot|doubleclick\.net/i.test(html)) {
      throw new Error('Unexpected advertising in ' + file);
    }
    if (/---img---/.test(html)) throw new Error('Unresolved image in ' + file);
    for (const [, url] of html.matchAll(/(?:href|src)="(\/tech\/[^"#?]*)/g)) {
      const target = url.slice(base.length) + (url.endsWith('/') ? 'index.html' : '');
      if (target !== 'feed.xml' && !fs.existsSync(path.join(output, target))) throw new Error(file + ' links to missing ' + url);
    }
  }
  const urls = [origin + base, ...posts.map(p => origin + base + p.slug + '/')];
  write('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + urls.map(url => '<url><loc>' + escape(url) + '</loc></url>').join('') + '</urlset>\n');
  write('feed.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>Engineering notes</title><link>' + origin + base +
    '</link><description>Articles by Carmine DiMascio</description>' + posts.map(p => '<item><title>' + escape(p.title) + '</title><link>' + origin + base + p.slug +
    '/</link><guid>' + origin + base + p.slug + '/</guid><pubDate>' + new Date(p.date + 'T12:00:00Z').toUTCString() + '</pubDate><description>' +
    escape(p.summary || p.description) + '</description></item>').join('') + '</channel></rss>\n');
}
if (process.argv[1] && path.resolve(process.argv[1]) === new URL(import.meta.url).pathname) build();

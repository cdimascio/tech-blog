import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import MarkdownIt from 'markdown-it';
import hljs from 'highlight.js';
import { fieldArt } from './field-art.mjs';

const gtmHead = "<!-- Google Tag Manager -->\n<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','GTM-PX4655R2');</script>\n<!-- End Google Tag Manager -->";
const gtmBody = "<!-- Google Tag Manager (noscript) -->\n<noscript><iframe src=\"https://www.googletagmanager.com/ns.html?id=GTM-PX4655R2\" height=\"0\" width=\"0\" style=\"display:none;visibility:hidden\" title=\"Google Tag Manager\"></iframe></noscript>\n<!-- End Google Tag Manager (noscript) -->";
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

function layout({ title, description, canonical, body, schema, article = false }) {
  return '<!doctype html><html lang="en"><head>' + gtmHead + '<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>' + escape(title) + '</title><meta name="description" content="' + escape(description) + '">' +
    '<meta name="theme-color" content="#101618"><meta name="robots" content="index,follow">' +
    '<link rel="canonical" href="' + escape(canonical) + '"><link rel="icon" type="image/svg+xml" href="' + base + 'assets/mark.svg">' +
    '<link rel="stylesheet" href="' + base + 'assets/site.css"><script type="module" src="' + base + 'assets/newsletter.js"></script><link rel="alternate" type="application/rss+xml" title="Carmine DiMascio · Engineering notes" href="' + base + 'feed.xml">' +
    '<meta property="og:type" content="' + (article ? 'article' : 'website') + '"><meta property="og:site_name" content="Carmine DiMascio">' +
    '<meta property="og:title" content="' + escape(title) + '"><meta property="og:description" content="' + escape(description) + '">' +
    '<meta property="og:url" content="' + escape(canonical) + '"><meta name="twitter:card" content="summary">' +
    (article ? '<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-3550462089051925" crossorigin="anonymous"></script>' : '') +
    (schema ? '<script type="application/ld+json">' + JSON.stringify(schema).replace(/</g, '\\u003c') + '</script>' : '') +
    '</head><body>' + gtmBody + '<a class="skip-link" href="#main">Skip to content</a>' +
    '<header class="site-header"><div class="header-inner"><a class="brand" href="' + base + '"><span class="brand-mark">CD<span>.</span></span><span class="brand-name">Carmine DiMascio</span></a>' +
    '<nav aria-label="Main navigation"><a href="' + base + '#newsletter">Mailing list</a><a href="' + base + '#writing">Writing</a><a href="' + base + '#profile">Profile</a><a class="nav-resume" href="' + resume + '">Résumé ' + arrow + '</a></nav></div></header>' +
    '<main id="main">' + body + '</main><footer class="site-footer"><div class="footer-inner"><span>© ' + new Date().getUTCFullYear() + ' Carmine DiMascio</span>' +
    '<div><a href="' + base + 'feed.xml">RSS</a><a href="/privacy.html">Privacy</a><a href="/">ravello</a></div></div></footer></body></html>';
}

export function build() {
  const posts = fs.readdirSync('src/posts').filter(f => f.endsWith('.md')).map(file => {
    const { data, content } = matter(fs.readFileSync(path.join('src/posts', file), 'utf8'));
    if (!data.title || !data.description || !/^\d{4}-\d{2}-\d{2}$/.test(data.date) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(data.slug)) throw new Error('Invalid front matter in ' + file);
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
  const cards = posts.map((post, i) =>
    '<article class="post-card"><div class="post-number">' + String(i + 1).padStart(2,'0') + '</div><div class="post-content">' +
    '<div class="post-meta"><time datetime="' + post.date + '">' + formatDate(post.date) + '</time><span>·</span><span>' + post.minutes + ' min read</span></div>' +
    '<h3><a href="' + base + post.slug + '/">' + escape(post.title) + ' <span aria-hidden="true">→</span></a></h3>' +
    '<p>' + escape(post.summary || post.description) + '</p><div class="tags">' + tags(post) + '</div></div></article>').join('');
  const home = '<div class="page-wrap"><section class="hero" aria-labelledby="hero-title"><div class="hero-copy">' +
    '<p class="kicker"><span class="signal-dot"></span> TECHNICAL PORTFOLIO</p><h1 id="hero-title">Carmine<br>DiMascio<span class="hero-period">.</span></h1>' +
    '<p class="hero-role">Technical leader &amp; engineer</p><p class="hero-description">Notes on distributed systems, applied AI, and building tools developers love.</p>' +
    '<section class="newsletter-card" id="newsletter" aria-labelledby="newsletter-title"><p class="kicker">RAVELLO NEWSLETTER</p><h2 id="newsletter-title">Join the mailing list.</h2>' +
    '<p>New music, upcoming shows, and the occasional note from the road.</p>' +
    '<form id="newsletter-form" hidden><label for="newsletter-email">Email address</label><div class="newsletter-fields">' +
    '<input id="newsletter-email" type="email" autocomplete="email" required maxlength="254" placeholder="you@example.com">' +
    '<button type="submit">Subscribe to emails <span aria-hidden="true">→</span></button></div>' +
    '<div class="form-trap" aria-hidden="true"><label>Website<input id="newsletter-website" tabindex="-1" autocomplete="off"></label></div>' +
    '<p class="form-note">Unsubscribe anytime. <a href="/privacy.html">Privacy</a></p><p id="newsletter-status" role="status"></p></form>' +
    '<noscript><a href="/#updates">Sign up on the Ravello site</a></noscript></section>' +
    '<div class="hero-actions"><a class="text-action" href="#writing">Explore writing <span aria-hidden="true">↓</span></a><a class="text-action" href="' + resume + '">View résumé ' + arrow + '</a></div></div>' +
    '<div class="hero-visual"><div class="visual-top"><span>FIELD STUDY</span><span>FIG. 01</span></div>' + fieldArt() +
    '<div class="visual-bottom"><span>● &nbsp; SIGNAL / SYSTEMS</span><span>3D MESH</span></div></div></section>' +
    '<div class="content-grid"><section id="writing" class="writing" aria-labelledby="writing-title"><div class="section-heading"><div><p class="kicker">THE ARCHIVE</p><h2 id="writing-title">Engineering notes</h2></div><span class="count">' + posts.length + ' articles</span></div>' + cards + '</section>' +
    '<aside id="profile" class="profile-panel" aria-labelledby="profile-title"><p class="kicker">PROFILE</p><h2 id="profile-title">Find me</h2><p class="profile-intro">Code, professional work, writing, and music.</p><div class="profile-links">' + profileLinks() + '</div></aside></div></div>';
  write('index.html', layout({ title: 'Carmine DiMascio | Technical Portfolio & Engineering Notes',
    description: 'Carmine DiMascio’s technical portfolio and engineering notes on distributed systems, applied AI, and developer tools.',
    canonical: origin + base, body: home, schema: { '@context':'https://schema.org', '@type':'ProfilePage', url:origin + base, mainEntity:byline } }));
  for (const post of posts) {
    const canonical = origin + base + post.slug + '/';
    const toc = post.headings.length > 3 ? '<nav class="toc" aria-label="On this page"><h2>On this page</h2><ul>' +
      post.headings.map(h => '<li><a href="#' + escape(h.id) + '">' + escape(h.label) + '</a></li>').join('') + '</ul></nav>' : '';
    const body = '<div class="article-wrap"><a class="back-link" href="' + base + '#writing">← All articles</a><article><header class="article-header">' +
      '<div class="post-meta"><time datetime="' + post.date + '">' + formatDate(post.date) + '</time><span>·</span><span>' + post.minutes + ' min read</span></div>' +
      '<h1>' + escape(post.title) + '</h1><p class="dek">' + escape(post.summary || post.description) + '</p><div class="tags">' + tags(post) + '</div></header>' +
      toc + '<div class="prose">' + post.html + '</div></article><aside class="blog-ad" aria-label="Advertisement"><span>Advertisement</span>' +
      '<ins class="adsbygoogle" style="display:block" data-ad-client="ca-pub-3550462089051925" data-ad-slot="5703455953" data-ad-format="auto" data-full-width-responsive="true"></ins>' +
      '<script>(window.adsbygoogle = window.adsbygoogle || []).push({});</script></aside>' +
      '<div class="article-author"><span class="author-mark">CD.</span><div><strong>Carmine DiMascio</strong><br><a href="' + base + '#profile">View profile and links →</a></div></div></div>';
    write(post.slug + '/index.html', layout({ title: post.title + ' | Carmine DiMascio', description: post.summary || post.description, canonical, article: true, body,
      schema: { '@context':'https://schema.org', '@type':'BlogPosting', headline:post.title, description:post.summary || post.description, datePublished:post.date, url:canonical, author:byline } }));
  }
  const urls = [origin + base, ...posts.map(p => origin + base + p.slug + '/')];
  write('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + urls.map(url => '<url><loc>' + escape(url) + '</loc></url>').join('') + '</urlset>\n');
  write('feed.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>Engineering notes</title><link>' + origin + base +
    '</link><description>Articles by Carmine DiMascio</description>' + posts.map(p => '<item><title>' + escape(p.title) + '</title><link>' + origin + base + p.slug +
    '/</link><guid>' + origin + base + p.slug + '/</guid><pubDate>' + new Date(p.date + 'T12:00:00Z').toUTCString() + '</pubDate><description>' +
    escape(p.summary || p.description) + '</description></item>').join('') + '</channel></rss>\n');
}
if (process.argv[1] && path.resolve(process.argv[1]) === new URL(import.meta.url).pathname) build();

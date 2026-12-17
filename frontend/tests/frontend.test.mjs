import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('platforms.json has honest availability statuses and troubleshooting', () => {
  const data = JSON.parse(fs.readFileSync(path.join(root, 'src/data/platforms.json'), 'utf8'));
  const byId = Object.fromEntries(data.platforms.map((p) => [p.id, p]));
  assert.equal(byId.facebook.status, 'Available');
  assert.equal(byId.youtube.status, 'Available');
  assert.equal(byId.tiktok.status, 'Available');
  assert.equal(byId.instagram.status, 'Coming Soon');
  assert.equal(byId.x.status, 'Coming Soon');
  assert.equal(byId.pinterest.status, 'Coming Soon');
  assert.equal(byId.reddit.status, 'Coming Soon');
  for (const p of data.platforms) {
    assert.ok(Array.isArray(p.troubleshooting) && p.troubleshooting.length >= 2, `${p.id} missing troubleshooting`);
  }
});

test('sitemap.xml includes lastmod and excludes Coming Soon platforms', () => {
  const sitemap = fs.readFileSync(path.join(root, 'public/sitemap.xml'), 'utf8');
  assert.match(sitemap, /<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/);
  assert.match(sitemap, /\/platform\/facebook/);
  assert.match(sitemap, /\/platform\/youtube/);
  assert.match(sitemap, /\/platform\/tiktok/);
  assert.doesNotMatch(sitemap, /\/platform\/instagram/);
  assert.doesNotMatch(sitemap, /\/platform\/reddit/);
  assert.doesNotMatch(sitemap, /\/platform\/pinterest/);
  assert.doesNotMatch(sitemap, /\/platform\/x</);
});

test('og-image.png exists and is a valid PNG', () => {
  const buf = fs.readFileSync(path.join(root, 'public/og-image.png'));
  assert.equal(buf.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
});

test('structured-data.ts has no 1,000+ sites claim or unused getWebsiteJsonLd', () => {
  const sd = fs.readFileSync(path.join(root, 'src/lib/structured-data.ts'), 'utf8');
  assert.doesNotMatch(sd, /1,000\+/);
  assert.doesNotMatch(sd, /getWebsiteJsonLd/);
});

test('home.tsx does not expose InterfacePreview demo widget', () => {
  const home = fs.readFileSync(path.join(root, 'src/views/home.tsx'), 'utf8');
  assert.doesNotMatch(home, /InterfacePreview/);
});

test('backend-api.ts does not buffer Blob in saveFile', () => {
  const api = fs.readFileSync(path.join(root, 'src/services/backend-api.ts'), 'utf8');
  assert.doesNotMatch(api, /new Blob/);
  assert.match(api, /triggerNativeDownload/);
  assert.match(api, /filename\\\*=UTF-8/);
});

test('next.config.ts configures required security headers', () => {
  const cfg = fs.readFileSync(path.join(root, 'next.config.ts'), 'utf8');
  assert.match(cfg, /X-Frame-Options/);
  assert.match(cfg, /Strict-Transport-Security/);
  assert.match(cfg, /Content-Security-Policy/);
  assert.match(cfg, /poweredByHeader:\s*false/);
});

test('llms.txt and robots.txt include AEO/GEO foundation rules', () => {
  const llms = fs.readFileSync(path.join(root, 'public/llms.txt'), 'utf8');
  assert.match(llms, /^# ReelFetch/m);
  assert.match(llms, /Available platforms: Facebook, YouTube, TikTok/);
  assert.match(llms, /Coming soon: Instagram, X, Pinterest, Reddit/);

  const robots = fs.readFileSync(path.join(root, 'public/robots.txt'), 'utf8');
  assert.match(robots, /User-agent: \*\nAllow: \/\nDisallow: \/api\//);
  for (const bot of ['GPTBot', 'ClaudeBot', 'PerplexityBot', 'Google-Extended', 'Bingbot']) {
    assert.match(robots, new RegExp(`User-agent: ${bot}\\nAllow: /`));
  }
  assert.match(robots, /Sitemap: https:\/\/bestdownloader\.site\/sitemap\.xml/);
});

test('built homepage HTML contains single valid FAQPage JSON-LD matching all 8 visible questions', () => {
  const htmlPath = path.join(root, '.next/server/app/index.html');
  assert.ok(fs.existsSync(htmlPath), 'Run npm run build before running this test');
  const html = fs.readFileSync(htmlPath, 'utf8');
  assert.match(html, /ReelFetch is a free online video downloader\./);

  const ldMatches = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  const faqNodes = [];
  for (const match of ldMatches) {
    const parsed = JSON.parse(match[1]);
    if (parsed['@type'] === 'FAQPage') faqNodes.push(parsed);
    if (Array.isArray(parsed['@graph'])) {
      for (const node of parsed['@graph']) {
        if (node['@type'] === 'FAQPage') faqNodes.push(node);
      }
    }
  }
  assert.equal(faqNodes.length, 1, 'Expected exactly one FAQPage JSON-LD block on homepage');
  assert.equal(faqNodes[0].mainEntity.length, 8, 'Expected 8 FAQ questions in FAQPage JSON-LD');
  for (const item of faqNodes[0].mainEntity) {
    assert.ok(html.includes(item.name), `Missing visible question in HTML: ${item.name}`);
    assert.ok(html.includes(item.acceptedAnswer.text), `Missing visible answer in HTML for: ${item.name}`);
  }
});

test('built platform pages for facebook, youtube, and tiktok each contain single valid 6-question FAQPage JSON-LD', () => {
  for (const slug of ['facebook', 'youtube', 'tiktok']) {
    const htmlPath = path.join(root, `.next/server/app/platform/${slug}.html`);
    assert.ok(fs.existsSync(htmlPath), `Missing built HTML for /platform/${slug}`);
    const html = fs.readFileSync(htmlPath, 'utf8');
    const decoded = html.replaceAll('&#x27;', "'").replaceAll('&amp;', '&').replaceAll('&quot;', '"');

    const ldMatches = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
    const faqNodes = [];
    for (const match of ldMatches) {
      const parsed = JSON.parse(match[1]);
      if (parsed['@type'] === 'FAQPage') faqNodes.push(parsed);
      if (Array.isArray(parsed['@graph'])) {
        for (const node of parsed['@graph']) {
          if (node['@type'] === 'FAQPage') faqNodes.push(node);
        }
      }
    }
    assert.equal(faqNodes.length, 1, `Expected exactly 1 FAQPage JSON-LD on /platform/${slug}`);
    assert.equal(faqNodes[0].mainEntity.length, 6, `Expected 6 FAQ questions on /platform/${slug}`);
    for (const item of faqNodes[0].mainEntity) {
      assert.ok(decoded.includes(item.name), `Missing visible question on /platform/${slug}: ${item.name}`);
      assert.ok(decoded.includes(item.acceptedAnswer.text), `Missing visible answer on /platform/${slug}: ${item.name}`);
    }
  }
});

test('built homepage and about page contain identical Organization JSON-LD and homepage has WebApplication without ratings', () => {
  const extractTypes = (html) => {
    const nodes = [];
    for (const match of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
      const parsed = JSON.parse(match[1]);
      if (Array.isArray(parsed['@graph'])) nodes.push(...parsed['@graph']);
      else nodes.push(parsed);
    }
    return nodes;
  };

  const homeHtml = fs.readFileSync(path.join(root, '.next/server/app/index.html'), 'utf8');
  const aboutHtml = fs.readFileSync(path.join(root, '.next/server/app/about.html'), 'utf8');

  const homeNodes = extractTypes(homeHtml);
  const aboutNodes = extractTypes(aboutHtml);

  const homeOrgs = homeNodes.filter((n) => n['@type'] === 'Organization');
  const aboutOrgs = aboutNodes.filter((n) => n['@type'] === 'Organization');
  assert.equal(homeOrgs.length, 1, 'Expected exactly 1 Organization node on homepage');
  assert.equal(aboutOrgs.length, 1, 'Expected exactly 1 Organization node on about page');
  assert.deepEqual(homeOrgs[0], aboutOrgs[0], 'Homepage and About Organization JSON-LD must match');
  assert.equal(homeOrgs[0].name, 'FutureSolutionAI');
  assert.equal(homeOrgs[0].url, 'https://bestdownloader.site/');
  assert.equal(homeOrgs[0].logo, 'https://bestdownloader.site/icons/icon-512.png');
  assert.equal(homeOrgs[0].foundingDate, '2026');
  assert.deepEqual(homeOrgs[0].founder, { '@type': 'Person', name: 'Md. Sazidul islam' });
  assert.deepEqual(homeOrgs[0].address, { '@type': 'PostalAddress', addressLocality: 'Dhaka', addressCountry: 'BD' });
  assert.equal(homeOrgs[0].sameAs.length, 6);

  const webApps = homeNodes.filter((n) => n['@type'] === 'WebApplication');
  const softApps = homeNodes.filter((n) => n['@type'] === 'SoftwareApplication');
  assert.equal(webApps.length, 1, 'Expected exactly 1 WebApplication node on homepage');
  assert.equal(softApps.length, 0, 'Expected no duplicate SoftwareApplication node on homepage');
  assert.equal(webApps[0].name, 'ReelFetch');
  assert.equal(webApps[0].operatingSystem, 'Any (web browser)');
  assert.equal(webApps[0].aggregateRating, undefined);

  assert.match(aboutHtml, /FutureSolutionAI/);
  assert.match(aboutHtml, /2026/);
  assert.match(aboutHtml, /Dhaka, Bangladesh/);
  assert.match(aboutHtml, /Md\. Sazidul islam/);
  assert.match(aboutHtml, /support@reelfetch\.com/);
});

test('reelfetch-vs-snapsave comparison page is built, in sitemap, and has valid 5-question FAQPage JSON-LD', () => {
  const sitemap = fs.readFileSync(path.join(root, 'public/sitemap.xml'), 'utf8');
  assert.match(sitemap, /https:\/\/bestdownloader\.site\/reelfetch-vs-snapsave/);

  const htmlPath = path.join(root, '.next/server/app/reelfetch-vs-snapsave.html');
  assert.ok(fs.existsSync(htmlPath), 'Missing built HTML for /reelfetch-vs-snapsave');
  const html = fs.readFileSync(htmlPath, 'utf8');
  const decoded = html.replaceAll('&#x27;', "'").replaceAll('&amp;', '&').replaceAll('&quot;', '"');

  assert.match(html, /ReelFetch vs SnapSave: Which Free Video Downloader Is Better\? \| ReelFetch/);
  assert.match(html, /https:\/\/bestdownloader\.site\/reelfetch-vs-snapsave/);
  assert.match(html, /<table class="rf-compare-table">/);
  for (const href of ['href="/"', 'href="/platform/facebook"', 'href="/platform/youtube"', 'href="/platform/tiktok"', 'href="/blog"']) {
    assert.ok(html.includes(href), `Missing internal link ${href}`);
  }

  const faqNodes = [];
  for (const match of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    const parsed = JSON.parse(match[1]);
    if (parsed['@type'] === 'FAQPage') faqNodes.push(parsed);
    if (Array.isArray(parsed['@graph'])) {
      for (const node of parsed['@graph']) {
        if (node['@type'] === 'FAQPage') faqNodes.push(node);
      }
    }
  }
  assert.equal(faqNodes.length, 1, 'Expected 1 FAQPage JSON-LD on /reelfetch-vs-snapsave');
  assert.equal(faqNodes[0].mainEntity.length, 5, 'Expected 5 FAQ items on /reelfetch-vs-snapsave');
  for (const item of faqNodes[0].mainEntity) {
    assert.ok(decoded.includes(item.name), `Missing visible FAQ question: ${item.name}`);
    assert.ok(decoded.includes(item.acceptedAnswer.text), `Missing visible FAQ answer: ${item.name}`);
  }
});

test('tiktok direct-answer blog post is built, in sitemap & blog index, with BlogPosting and FAQPage JSON-LD', () => {
  const slug = 'how-to-download-tiktok-video-without-watermark-free';
  const sitemap = fs.readFileSync(path.join(root, 'public/sitemap.xml'), 'utf8');
  assert.ok(sitemap.includes(`https://bestdownloader.site/blog/${slug}`), 'Missing TikTok blog post in sitemap.xml');

  const blogIndexHtml = fs.readFileSync(path.join(root, '.next/server/app/blog.html'), 'utf8');
  assert.ok(blogIndexHtml.includes(`/blog/${slug}`), 'Missing TikTok blog post link on /blog index');

  const htmlPath = path.join(root, `.next/server/app/blog/${slug}.html`);
  assert.ok(fs.existsSync(htmlPath), 'Missing built HTML for TikTok blog post');
  const html = fs.readFileSync(htmlPath, 'utf8');
  const decoded = html.replaceAll('&#x27;', "'").replaceAll('&amp;', '&').replaceAll('&quot;', '"');

  assert.ok(html.includes('How to Download TikTok Video Without Watermark Free (No Account) | ReelFetch'));
  assert.ok(html.includes(`https://bestdownloader.site/blog/${slug}`));
  for (const href of [
    'href="/platform/tiktok"',
    'href="/platform/facebook"',
    'href="/platform/youtube"',
    'href="/reelfetch-vs-ssstik"',
    'href="/blog/how-to-download-facebook-reels-video-free"',
  ]) {
    assert.ok(html.includes(href), `Missing internal link ${href}`);
  }

  const faqNodes = [];
  const blogNodes = [];
  for (const match of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    const parsed = JSON.parse(match[1]);
    if (parsed['@type'] === 'FAQPage') faqNodes.push(parsed);
    if (parsed['@type'] === 'BlogPosting') blogNodes.push(parsed);
  }
  assert.equal(blogNodes.length, 1, 'Expected 1 BlogPosting JSON-LD');
  assert.equal(blogNodes[0].datePublished, '2026-12-17');
  assert.equal(faqNodes.length, 1, 'Expected 1 FAQPage JSON-LD');
  assert.equal(faqNodes[0].mainEntity.length, 5, 'Expected 5 FAQ items');
  for (const item of faqNodes[0].mainEntity) {
    assert.ok(decoded.includes(item.name), `Missing visible FAQ question: ${item.name}`);
    assert.ok(decoded.includes(item.acceptedAnswer.text), `Missing visible FAQ answer: ${item.name}`);
  }
});

test('HowTo, BreadcrumbList, FAQ direct answer, and no duplicate schema types across built pages', () => {
  const extractNodes = (html) => {
    const nodes = [];
    for (const match of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
      const parsed = JSON.parse(match[1]);
      if (Array.isArray(parsed['@graph'])) nodes.push(...parsed['@graph']);
      else nodes.push(parsed);
    }
    return nodes;
  };

  // 1. Check /platform/{facebook,youtube,tiktok} have exactly 1 HowTo matching visible steps + 1 BreadcrumbList + 1 FAQPage
  for (const slug of ['facebook', 'youtube', 'tiktok']) {
    const html = fs.readFileSync(path.join(root, `.next/server/app/platform/${slug}.html`), 'utf8');
    const decoded = html.replaceAll('&#x27;', "'").replaceAll('&amp;', '&').replaceAll('&quot;', '"');
    const nodes = extractNodes(html);
    const types = nodes.map((n) => n['@type']);
    assert.equal(types.length, new Set(types).size, `Duplicate JSON-LD @type on /platform/${slug}: ${types.join(', ')}`);

    const howTos = nodes.filter((n) => n['@type'] === 'HowTo');
    assert.equal(howTos.length, 1, `Expected 1 HowTo JSON-LD on /platform/${slug}`);
    assert.equal(howTos[0].totalTime, 'PT1M');
    assert.equal(howTos[0].step.length, 3);
    for (const step of howTos[0].step) {
      assert.ok(decoded.includes(step.text), `Missing visible HowTo step text on /platform/${slug}: ${step.text}`);
    }
    assert.equal(nodes.filter((n) => n['@type'] === 'BreadcrumbList').length, 1);
  }

  // 2. Check /faq has direct-answer paragraph and no duplicate schema types
  const faqHtml = fs.readFileSync(path.join(root, '.next/server/app/faq.html'), 'utf8');
  assert.ok(faqHtml.includes('ReelFetch is a free online video downloader for public Facebook, YouTube, and TikTok videos.'));
  const faqTypes = extractNodes(faqHtml).map((n) => n['@type']);
  assert.equal(faqTypes.length, new Set(faqTypes).size, `Duplicate JSON-LD @type on /faq: ${faqTypes.join(', ')}`);

  // 3. Check BreadcrumbList + zero duplicate schema types on comparison, statistics, and blog pages
  const checkPages = [
    '.next/server/app/reelfetch-vs-snapsave.html',
    '.next/server/app/reelfetch-vs-ssstik.html',
    '.next/server/app/reelfetch-vs-savefrom.html',
    '.next/server/app/best-free-video-downloader-online.html',
    '.next/server/app/reelfetch-in-numbers.html',
    '.next/server/app/blog/how-to-download-facebook-reels-video-free.html',
    '.next/server/app/blog/how-to-download-tiktok-video-without-watermark-free.html',
  ];
  for (const relPath of checkPages) {
    const html = fs.readFileSync(path.join(root, relPath), 'utf8');
    const nodes = extractNodes(html);
    const types = nodes.map((n) => n['@type']);
    assert.equal(types.length, new Set(types).size, `Duplicate JSON-LD @type in ${relPath}: ${types.join(', ')}`);
    assert.equal(nodes.filter((n) => n['@type'] === 'BreadcrumbList').length, 1, `Expected 1 BreadcrumbList in ${relPath}`);
    for (const node of nodes) {
      assert.equal(node.aggregateRating, undefined, `Unexpected aggregateRating in ${relPath}`);
    }
  }
});

test('reelfetch-in-numbers facts page is built, in sitemap, has directory links and valid 4-question FAQPage JSON-LD', () => {
  const sitemap = fs.readFileSync(path.join(root, 'public/sitemap.xml'), 'utf8');
  assert.ok(sitemap.includes('https://bestdownloader.site/reelfetch-in-numbers'), 'Missing /reelfetch-in-numbers in sitemap.xml');

  const htmlPath = path.join(root, '.next/server/app/reelfetch-in-numbers.html');
  assert.ok(fs.existsSync(htmlPath), 'Missing built HTML for /reelfetch-in-numbers');
  const html = fs.readFileSync(htmlPath, 'utf8');
  const decoded = html.replaceAll('&#x27;', "'").replaceAll('&amp;', '&').replaceAll('&quot;', '"');

  assert.ok(html.includes('ReelFetch in Numbers: Free Video Downloader Facts | ReelFetch'));
  assert.ok(html.includes('https://bestdownloader.site/reelfetch-in-numbers'));
  assert.match(html, /<table class="rf-compare-table">/);
  for (const url of [
    'https://www.saashub.com/bestdownloader-site-alternatives',
    'https://www.producthunt.com/products/reelfetch',
    'https://www.crunchbase.com/organization/reelfetch',
    'https://www.indiehackers.com/product/reelfetch',
    'https://www.directree.io/tool/reelfetch',
    'https://peerlist.io/futuregenai0/project/reelfetch',
    'href="/"',
    'href="/platform/facebook"',
    'href="/platform/youtube"',
    'href="/platform/tiktok"',
    'href="/best-free-video-downloader-online"',
    'href="/reelfetch-vs-snapsave"',
    'href="/reelfetch-vs-ssstik"',
    'href="/reelfetch-vs-savefrom"',
  ]) {
    assert.ok(html.includes(url), `Missing expected link on /reelfetch-in-numbers: ${url}`);
  }

  const faqNodes = [];
  for (const match of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    const parsed = JSON.parse(match[1]);
    if (parsed['@type'] === 'FAQPage') faqNodes.push(parsed);
    if (Array.isArray(parsed['@graph'])) {
      for (const node of parsed['@graph']) {
        if (node['@type'] === 'FAQPage') faqNodes.push(node);
      }
    }
  }
  assert.equal(faqNodes.length, 1, 'Expected 1 FAQPage JSON-LD on /reelfetch-in-numbers');
  assert.equal(faqNodes[0].mainEntity.length, 4, 'Expected 4 FAQ items on /reelfetch-in-numbers');
  for (const item of faqNodes[0].mainEntity) {
    assert.ok(decoded.includes(item.name), `Missing visible FAQ question: ${item.name}`);
    assert.ok(decoded.includes(item.acceptedAnswer.text), `Missing visible FAQ answer: ${item.name}`);
  }
});

test('reelfetch-vs-ssstik comparison page is built, in sitemap, and has valid 5-question FAQPage JSON-LD', () => {
  const sitemap = fs.readFileSync(path.join(root, 'public/sitemap.xml'), 'utf8');
  assert.match(sitemap, /https:\/\/bestdownloader\.site\/reelfetch-vs-ssstik/);

  const htmlPath = path.join(root, '.next/server/app/reelfetch-vs-ssstik.html');
  assert.ok(fs.existsSync(htmlPath), 'Missing built HTML for /reelfetch-vs-ssstik');
  const html = fs.readFileSync(htmlPath, 'utf8');
  const decoded = html.replaceAll('&#x27;', "'").replaceAll('&amp;', '&').replaceAll('&quot;', '"');

  assert.match(html, /ReelFetch vs SSSTik: TikTok Downloader Comparison \| ReelFetch/);
  assert.match(html, /https:\/\/bestdownloader\.site\/reelfetch-vs-ssstik/);
  assert.match(html, /<table class="rf-compare-table">/);
  for (const href of ['href="/"', 'href="/platform/tiktok"', 'href="/platform/facebook"', 'href="/platform/youtube"', 'href="/reelfetch-vs-snapsave"']) {
    assert.ok(html.includes(href), `Missing internal link ${href}`);
  }

  const faqNodes = [];
  for (const match of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    const parsed = JSON.parse(match[1]);
    if (parsed['@type'] === 'FAQPage') faqNodes.push(parsed);
    if (Array.isArray(parsed['@graph'])) {
      for (const node of parsed['@graph']) {
        if (node['@type'] === 'FAQPage') faqNodes.push(node);
      }
    }
  }
  assert.equal(faqNodes.length, 1, 'Expected 1 FAQPage JSON-LD on /reelfetch-vs-ssstik');
  assert.equal(faqNodes[0].mainEntity.length, 5, 'Expected 5 FAQ items on /reelfetch-vs-ssstik');
  for (const item of faqNodes[0].mainEntity) {
    assert.ok(decoded.includes(item.name), `Missing visible FAQ question: ${item.name}`);
    assert.ok(decoded.includes(item.acceptedAnswer.text), `Missing visible FAQ answer: ${item.name}`);
  }
});

test('reelfetch-vs-savefrom and best-free-video-downloader-online are built, in sitemap, and have valid 5-question FAQPage JSON-LD', () => {
  const sitemap = fs.readFileSync(path.join(root, 'public/sitemap.xml'), 'utf8');
  const pages = [
    {
      slug: 'reelfetch-vs-savefrom',
      title: 'ReelFetch vs SaveFrom: Free Video Downloader Comparison | ReelFetch',
      links: ['href="/"', 'href="/platform/facebook"', 'href="/platform/youtube"', 'href="/platform/tiktok"', 'href="/reelfetch-vs-snapsave"', 'href="/reelfetch-vs-ssstik"'],
    },
    {
      slug: 'best-free-video-downloader-online',
      title: 'Best Free Video Downloader Online (No Account) | ReelFetch',
      links: ['href="/"', 'href="/platform/facebook"', 'href="/platform/youtube"', 'href="/platform/tiktok"', 'href="/reelfetch-vs-snapsave"', 'href="/reelfetch-vs-ssstik"', 'href="/reelfetch-vs-savefrom"'],
    },
  ];

  for (const p of pages) {
    assert.ok(sitemap.includes(`https://bestdownloader.site/${p.slug}`), `Missing ${p.slug} in sitemap.xml`);
    const htmlPath = path.join(root, `.next/server/app/${p.slug}.html`);
    assert.ok(fs.existsSync(htmlPath), `Missing built HTML for /${p.slug}`);
    const html = fs.readFileSync(htmlPath, 'utf8');
    const decoded = html.replaceAll('&#x27;', "'").replaceAll('&amp;', '&').replaceAll('&quot;', '"');

    assert.ok(html.includes(p.title), `Missing title on /${p.slug}`);
    assert.ok(html.includes(`https://bestdownloader.site/${p.slug}`), `Missing canonical on /${p.slug}`);
    assert.match(html, /<table class="rf-compare-table">/);
    for (const href of p.links) {
      assert.ok(html.includes(href), `Missing internal link ${href} on /${p.slug}`);
    }

    const faqNodes = [];
    for (const match of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
      const parsed = JSON.parse(match[1]);
      if (parsed['@type'] === 'FAQPage') faqNodes.push(parsed);
      if (Array.isArray(parsed['@graph'])) {
        for (const node of parsed['@graph']) {
          if (node['@type'] === 'FAQPage') faqNodes.push(node);
        }
      }
    }
    assert.equal(faqNodes.length, 1, `Expected 1 FAQPage JSON-LD on /${p.slug}`);
    assert.equal(faqNodes[0].mainEntity.length, 5, `Expected 5 FAQ items on /${p.slug}`);
    for (const item of faqNodes[0].mainEntity) {
      assert.ok(decoded.includes(item.name), `Missing visible FAQ question on /${p.slug}: ${item.name}`);
      assert.ok(decoded.includes(item.acceptedAnswer.text), `Missing visible FAQ answer on /${p.slug}: ${item.name}`);
    }
  }
});

test('facebook reels direct-answer blog post is built, in sitemap & blog index, with BlogPosting and FAQPage JSON-LD', () => {
  const slug = 'how-to-download-facebook-reels-video-free';
  const sitemap = fs.readFileSync(path.join(root, 'public/sitemap.xml'), 'utf8');
  assert.ok(sitemap.includes(`https://bestdownloader.site/blog/${slug}`), 'Missing blog post in sitemap.xml');

  const blogIndexHtml = fs.readFileSync(path.join(root, '.next/server/app/blog.html'), 'utf8');
  assert.ok(blogIndexHtml.includes(`/blog/${slug}`), 'Missing blog post link on /blog index');

  const htmlPath = path.join(root, `.next/server/app/blog/${slug}.html`);
  assert.ok(fs.existsSync(htmlPath), 'Missing built HTML for blog post');
  const html = fs.readFileSync(htmlPath, 'utf8');
  const decoded = html.replaceAll('&#x27;', "'").replaceAll('&amp;', '&').replaceAll('&quot;', '"');

  assert.ok(html.includes('How to Download Facebook Reels Video Free (No Account) | ReelFetch'));
  assert.ok(html.includes(`https://bestdownloader.site/blog/${slug}`));
  for (const href of [
    'href="/platform/facebook"',
    'href="/platform/youtube"',
    'href="/platform/tiktok"',
    'href="/reelfetch-vs-snapsave"',
    'href="/best-free-video-downloader-online"',
  ]) {
    assert.ok(html.includes(href), `Missing internal link ${href}`);
  }

  const faqNodes = [];
  const blogNodes = [];
  for (const match of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    const parsed = JSON.parse(match[1]);
    if (parsed['@type'] === 'FAQPage') faqNodes.push(parsed);
    if (parsed['@type'] === 'BlogPosting') blogNodes.push(parsed);
  }
  assert.equal(blogNodes.length, 1, 'Expected 1 BlogPosting JSON-LD');
  assert.equal(blogNodes[0].datePublished, '2026-12-17');
  assert.equal(faqNodes.length, 1, 'Expected 1 FAQPage JSON-LD');
  assert.equal(faqNodes[0].mainEntity.length, 5, 'Expected 5 FAQ items');
  for (const item of faqNodes[0].mainEntity) {
    assert.ok(decoded.includes(item.name), `Missing visible FAQ question: ${item.name}`);
    assert.ok(decoded.includes(item.acceptedAnswer.text), `Missing visible FAQ answer: ${item.name}`);
  }
});

test('all internal links across every built HTML page resolve with zero 404s and sitemap has unique entries', () => {
  const appDir = path.join(root, '.next/server/app');
  const publicDir = path.join(root, 'public');

  const walkHtml = (dir) => {
    const out = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) out.push(...walkHtml(full));
      else if (entry.name.endsWith('.html')) out.push(full);
    }
    return out;
  };

  const htmlFiles = walkHtml(appDir);
  assert.ok(htmlFiles.length >= 20, `Expected built HTML pages, found ${htmlFiles.length}`);

  const validRoutes = new Set(['/', '/manifest.webmanifest']);
  for (const file of htmlFiles) {
    const rel = path.relative(appDir, file).replace(/\.html$/, '').replace(/\\/g, '/');
    if (rel === 'index') validRoutes.add('/');
    else if (!rel.startsWith('_')) validRoutes.add(`/${rel}`);
  }

  const broken = [];
  for (const file of htmlFiles) {
    const html = fs.readFileSync(file, 'utf8');
    for (const m of html.matchAll(/<a\b[^>]*\bhref="(\/[^"]*)"/g)) {
      const raw = m[1];
      const clean = raw.split(/[?#]/, 1)[0].replace(/\/+$/, '') || '/';
      if (validRoutes.has(clean)) continue;
      if (fs.existsSync(path.join(publicDir, clean.slice(1)))) continue;
      broken.push(`${path.relative(appDir, file)} -> ${raw}`);
    }
  }
  assert.deepEqual(broken, [], `Found broken internal links: ${broken.join(', ')}`);

  // Sitemap uniqueness & completeness
  const sitemap = fs.readFileSync(path.join(publicDir, 'sitemap.xml'), 'utf8');
  const locs = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
  assert.equal(locs.length, new Set(locs).size, 'Duplicate <loc> entries found in sitemap.xml');
  for (const expected of [
    'https://bestdownloader.site/best-free-video-downloader-online',
    'https://bestdownloader.site/reelfetch-vs-snapsave',
    'https://bestdownloader.site/reelfetch-vs-ssstik',
    'https://bestdownloader.site/reelfetch-vs-savefrom',
    'https://bestdownloader.site/reelfetch-in-numbers',
    'https://bestdownloader.site/blog/how-to-download-facebook-reels-video-free',
    'https://bestdownloader.site/blog/how-to-download-tiktok-video-without-watermark-free',
  ]) {
    assert.equal(locs.filter((u) => u === expected).length, 1, `Expected ${expected} exactly once in sitemap.xml`);
  }

  // Verify Directree badge, footer llms.txt, homepage Compare & learn, and platform cross-links
  const homeHtml = fs.readFileSync(path.join(appDir, 'index.html'), 'utf8');
  assert.ok(homeHtml.includes('https://www.directree.io/badge/directree-badge-lightmode.svg'), 'Directree badge missing from footer');
  assert.ok(homeHtml.includes('href="/llms.txt"'), 'llms.txt link missing from footer');
  assert.ok(homeHtml.includes('id="compare-and-learn"'), 'Compare & learn section missing from homepage');

  const fbHtml = fs.readFileSync(path.join(appDir, 'platform/facebook.html'), 'utf8');
  assert.ok(fbHtml.includes('/blog/how-to-download-facebook-reels-video-free') && fbHtml.includes('/reelfetch-vs-snapsave'));
  const ytHtml = fs.readFileSync(path.join(appDir, 'platform/youtube.html'), 'utf8');
  assert.ok(ytHtml.includes('/reelfetch-vs-savefrom') && ytHtml.includes('/best-free-video-downloader-online'));
  const ttHtml = fs.readFileSync(path.join(appDir, 'platform/tiktok.html'), 'utf8');
  assert.ok(ttHtml.includes('/blog/how-to-download-tiktok-video-without-watermark-free') && ttHtml.includes('/reelfetch-vs-ssstik'));
});

test('4 new direct-answer blog posts are built, in sitemap & blog index uniquely, with BlogPosting and 5-question FAQPage JSON-LD', () => {
  const sitemap = fs.readFileSync(path.join(root, 'public/sitemap.xml'), 'utf8');
  const locs = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
  assert.equal(locs.length, new Set(locs).size, 'Duplicate <loc> entries in sitemap.xml');

  const blogIndexHtml = fs.readFileSync(path.join(root, '.next/server/app/blog.html'), 'utf8');

  const posts = [
    {
      slug: 'how-to-download-youtube-shorts-video-free',
      title: 'How to Download YouTube Shorts Video Free (No Account) | ReelFetch',
      links: ['href="/platform/youtube"'],
    },
    {
      slug: 'facebook-video-downloader-hd-quality-guide',
      title: 'Facebook Video Downloader HD: How Quality Really Works | ReelFetch',
      links: ['href="/platform/facebook"'],
    },
    {
      slug: 'download-reels-shorts-tiktok-one-tool',
      title: 'Download Reels, Shorts and TikTok Videos With One Free Tool | ReelFetch',
      links: ['href="/platform/facebook"', 'href="/platform/youtube"', 'href="/platform/tiktok"'],
    },
    {
      slug: 'is-it-legal-to-download-facebook-videos',
      title: 'Is It Legal to Download Facebook Videos? What You Should Know | ReelFetch',
      links: ['href="/platform/facebook"', 'href="/copyright"'],
    },
  ];

  for (const post of posts) {
    const url = `https://bestdownloader.site/blog/${post.slug}`;
    assert.equal(locs.filter((u) => u === url).length, 1, `Expected ${url} exactly once in sitemap.xml`);
    assert.ok(blogIndexHtml.includes(`/blog/${post.slug}`), `Missing /blog/${post.slug} on /blog index`);

    const htmlPath = path.join(root, `.next/server/app/blog/${post.slug}.html`);
    assert.ok(fs.existsSync(htmlPath), `Missing built HTML for /blog/${post.slug}`);
    const html = fs.readFileSync(htmlPath, 'utf8');
    const decoded = html.replaceAll('&#x27;', "'").replaceAll('&amp;', '&').replaceAll('&quot;', '"');

    assert.ok(html.includes(post.title), `Missing title on /blog/${post.slug}`);
    assert.ok(html.includes(url), `Missing canonical on /blog/${post.slug}`);
    for (const link of post.links) {
      assert.ok(html.includes(link), `Missing link ${link} on /blog/${post.slug}`);
    }

    const faqNodes = [];
    const blogNodes = [];
    for (const match of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
      const parsed = JSON.parse(match[1]);
      if (parsed['@type'] === 'FAQPage') faqNodes.push(parsed);
      if (parsed['@type'] === 'BlogPosting') blogNodes.push(parsed);
    }
    assert.equal(blogNodes.length, 1, `Expected 1 BlogPosting JSON-LD on /blog/${post.slug}`);
    assert.equal(blogNodes[0].datePublished, '2026-12-17');
    assert.equal(faqNodes.length, 1, `Expected 1 FAQPage JSON-LD on /blog/${post.slug}`);
    assert.equal(faqNodes[0].mainEntity.length, 5, `Expected 5 FAQ items on /blog/${post.slug}`);
    for (const item of faqNodes[0].mainEntity) {
      assert.ok(decoded.includes(item.name), `Missing visible FAQ question on /blog/${post.slug}: ${item.name}`);
      assert.ok(decoded.includes(item.acceptedAnswer.text), `Missing visible FAQ answer on /blog/${post.slug}: ${item.name}`);
    }
  }
});


test('www.bestdownloader.site 301 redirect is configured and zero www URLs exist in built SEO assets or HTML', () => {
  const nextConfigSource = fs.readFileSync(path.join(root, 'next.config.ts'), 'utf8');
  assert.ok(nextConfigSource.includes('async redirects()'), 'Missing redirects() in next.config.ts');
  assert.ok(nextConfigSource.includes("type: 'host'"), 'Missing host redirect rule in next.config.ts');
  assert.ok(nextConfigSource.includes("key: 'x-forwarded-host'"), 'Missing x-forwarded-host redirect rule in next.config.ts');
  assert.ok(nextConfigSource.includes("destination: 'https://bestdownloader.site/:path*'"), 'Missing non-www redirect destination');
  assert.ok(nextConfigSource.includes('statusCode: 301'), 'Expected HTTP 301 statusCode for www redirect');

  const routesManifest = JSON.parse(fs.readFileSync(path.join(root, '.next/routes-manifest.json'), 'utf8'));
  const wwwRedirects = (routesManifest.redirects || []).filter(
    (r) => r.statusCode === 301 && r.destination === 'https://bestdownloader.site/:path*',
  );
  assert.equal(wwwRedirects.length, 2, 'Expected both host and x-forwarded-host 301 redirects in built routes-manifest.json');

  const publicFiles = ['public/sitemap.xml', 'public/robots.txt', 'public/llms.txt'];
  for (const rel of publicFiles) {
    const content = fs.readFileSync(path.join(root, rel), 'utf8');
    assert.ok(!/www\.bestdownloader\.site/i.test(content), `Found www.bestdownloader.site in ${rel}`);
  }
  const robotsTxt = fs.readFileSync(path.join(root, 'public/robots.txt'), 'utf8');
  assert.ok(robotsTxt.includes('Sitemap: https://bestdownloader.site/sitemap.xml'), 'robots.txt Sitemap must be non-www');

  const appDir = path.join(root, '.next/server/app');
  const htmlFiles = [];
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith('.html')) htmlFiles.push(full);
    }
  }
  walk(appDir);
  assert.ok(htmlFiles.length >= 30, `Expected built HTML pages, found ${htmlFiles.length}`);

  for (const file of htmlFiles) {
    const html = fs.readFileSync(file, 'utf8');
    const rel = path.relative(appDir, file);
    assert.ok(!/www\.bestdownloader\.site/i.test(html), `Found www.bestdownloader.site in built page ${rel}`);
    if (rel === '_not-found.html' || rel === '_global-error.html') continue;
    assert.ok(
      /<link rel="canonical" href="https:\/\/bestdownloader\.site(\/[^"]*)?"/.test(html),
      `Missing non-www canonical tag on ${rel}`,
    );
    assert.ok(
      /<meta property="og:url" content="https:\/\/bestdownloader\.site(\/[^"]*)?"/.test(html),
      `Missing non-www og:url tag on ${rel}`,
    );
  }
});


test('consent versioned storage, pre-consent defaults, revocation, and gated GA4 download tracking work accurately', async () => {
  const analytics = await import('../src/lib/analytics.ts');

  // 1. Versioned storage parsing & serialization
  assert.equal(analytics.parseStoredConsent(null), null);
  assert.equal(analytics.parseStoredConsent(''), null);
  assert.equal(analytics.parseStoredConsent('invalid-json'), null);
  assert.equal(analytics.parseStoredConsent(JSON.stringify({ version: 99, choice: 'accepted' })), null);

  const serializedAccepted = analytics.serializeStoredConsent('accepted');
  const parsedAccepted = analytics.parseStoredConsent(serializedAccepted);
  assert.equal(parsedAccepted?.version, analytics.CONSENT_VERSION);
  assert.equal(parsedAccepted?.choice, 'accepted');
  assert.ok(parsedAccepted?.updatedAt);

  const legacyRejected = analytics.parseStoredConsent('rejected');
  assert.equal(legacyRejected?.version, analytics.CONSENT_VERSION);
  assert.equal(legacyRejected?.choice, 'rejected');

  // 2. Mock browser environment for consent lifecycle
  const appendedScripts = [];
  const cookieWrites = [];
  let cookieJar = '_ga=GA1.1.123; _ga_V30LSQ672C=GS1.1.456; _clck=abc; _clsk=def; unrelated=keep';
  const mockDoc = {
    title: 'ReelFetch Test',
    get cookie() {
      return cookieJar;
    },
    set cookie(val) {
      cookieWrites.push(val);
    },
    head: {
      appendChild(el) {
        appendedScripts.push(el);
        return el;
      },
    },
    createElement(tag) {
      return { tagName: tag.toUpperCase(), async: false, src: '', dataset: {} };
    },
    querySelector(selector) {
      const m = selector.match(/data-rf-consent-script="([^"]+)"/);
      if (!m) return null;
      return appendedScripts.find((s) => s.dataset.rfConsentScript === m[1]) || null;
    },
  };
  const mockWin = {
    location: {
      href: 'https://bestdownloader.site/',
      pathname: '/',
      search: '',
      hostname: 'bestdownloader.site',
    },
  };

  // Before choice (null): GA/Clarity must NOT load; ad personalization denied
  analytics.applyConsentState(null, mockWin, mockDoc);
  assert.equal(mockWin[`ga-disable-${analytics.GA_MEASUREMENT_ID}`], true);
  assert.equal(mockWin.adsbygoogle.requestNonPersonalizedAds, 1);
  assert.equal(appendedScripts.length, 0, 'No analytics scripts may load before consent');
  assert.equal(analytics.trackDownloadSuccess({ platform: 'facebook', consentChoice: null, win: mockWin }), false);

  // Reject: stays off, no GA/Clarity scripts loaded
  analytics.applyConsentState('rejected', mockWin, mockDoc);
  assert.equal(mockWin[`ga-disable-${analytics.GA_MEASUREMENT_ID}`], true);
  assert.equal(mockWin.adsbygoogle.requestNonPersonalizedAds, 1);
  assert.equal(appendedScripts.length, 0, 'No analytics scripts may load after Reject');
  assert.equal(analytics.trackDownloadSuccess({ platform: 'youtube', consentChoice: 'rejected', win: mockWin }), false);

  // Accept All: GA4 + Clarity load ONCE, consent granted, download event works
  analytics.applyConsentState('accepted', mockWin, mockDoc);
  assert.equal(mockWin[`ga-disable-${analytics.GA_MEASUREMENT_ID}`], false);
  assert.equal(mockWin.adsbygoogle.requestNonPersonalizedAds, 0);
  assert.equal(appendedScripts.length, 2, 'Expected exactly GA4 and Clarity scripts after Accept All');
  assert.ok(appendedScripts.some((s) => s.src === 'https://www.googletagmanager.com/gtag/js?id=G-V30LSQ672C'));
  assert.ok(appendedScripts.some((s) => s.src === 'https://www.clarity.ms/tag/zbyj1kutx9'));

  const dlEntries = () => mockWin.dataLayer.map((args) => Array.from(args));
  const configCalls = dlEntries().filter((e) => e[0] === 'config' && e[1] === 'G-V30LSQ672C');
  assert.equal(configCalls.length, 1, 'Expected GA4 config/page_view exactly once on Accept All');

  // Track successful download for each active platform
  assert.equal(analytics.trackDownloadSuccess({ platform: 'facebook', consentChoice: 'accepted', win: mockWin }), true);
  assert.equal(analytics.trackDownloadSuccess({ platform: 'YouTube (yt-dlp)', consentChoice: 'accepted', win: mockWin }), true);
  assert.equal(analytics.trackDownloadSuccess({ platform: 'tiktok', consentChoice: 'accepted', win: mockWin }), true);
  assert.equal(analytics.trackDownloadSuccess({ platform: 'instagram', consentChoice: 'accepted', win: mockWin }), false);

  const downloadEvents = dlEntries().filter((e) => e[0] === 'event' && e[1] === 'download');
  assert.deepEqual(
    downloadEvents.map((e) => e[2]),
    [{ platform: 'facebook' }, { platform: 'youtube' }, { platform: 'tiktok' }],
  );

  // Switch back to Reject via Cookie Settings: immediately disables GA/Clarity and clears cookies
  cookieWrites.length = 0;
  analytics.applyConsentState('rejected', mockWin, mockDoc);
  assert.equal(mockWin[`ga-disable-${analytics.GA_MEASUREMENT_ID}`], true);
  assert.equal(mockWin.adsbygoogle.requestNonPersonalizedAds, 1);
  assert.ok(cookieWrites.some((c) => c.startsWith('_ga=;')), 'Expected _ga cookie to be cleared on Reject');
  assert.ok(cookieWrites.some((c) => c.startsWith('_clck=;')), 'Expected _clck cookie to be cleared on Reject');
  assert.ok(!cookieWrites.some((c) => c.startsWith('unrelated=;')), 'Unrelated cookies must not be cleared');
  assert.equal(analytics.trackDownloadSuccess({ platform: 'facebook', consentChoice: 'rejected', win: mockWin }), false);

  // 3. Built HTML verification across /, /platform/facebook, and a blog page
  const pagesToCheck = [
    '.next/server/app/index.html',
    '.next/server/app/platform/facebook.html',
    '.next/server/app/blog/how-to-download-facebook-reels-video-free.html',
  ];
  for (const rel of pagesToCheck) {
    const html = fs.readFileSync(path.join(root, rel), 'utf8');
    const headEndIdx = html.indexOf('</head>');
    const consentIdx = html.indexOf('id="rf-consent-default"');
    const adsenseIdx = html.indexOf('pagead2.googlesyndication.com/pagead/js/adsbygoogle.js');
    assert.ok(consentIdx > -1 && consentIdx < headEndIdx, `Missing pre-consent default script in <head> on ${rel}`);
    assert.ok(adsenseIdx > -1 && adsenseIdx < headEndIdx, `Missing AdSense script in <head> on ${rel}`);
    assert.ok(html.includes("analytics_storage:'denied'") && html.includes('requestNonPersonalizedAds'), `Pre-consent default script missing denied defaults on ${rel}`);
    assert.ok(!html.includes('https://www.googletagmanager.com/gtag/js'), `GA4 must not be statically injected before consent on ${rel}`);
    assert.ok(!html.includes('https://www.clarity.ms/tag/'), `Clarity must not be statically injected before consent on ${rel}`);
  }

  // 4. Verify VideoResultCard only fires trackDownloadSuccess after provider.download resolves
  const cardSource = fs.readFileSync(path.join(root, 'src/components/video-result-card.tsx'), 'utf8');
  assert.ok(cardSource.includes('trackDownloadSuccess('), 'VideoResultCard must call trackDownloadSuccess');
  const downloadAwaitIdx = cardSource.indexOf('await provider.download?.(');
  const trackCallIdx = cardSource.indexOf('trackDownloadSuccess(');
  const catchIdx = cardSource.indexOf('} catch (error) {');
  assert.ok(downloadAwaitIdx > -1 && trackCallIdx > downloadAwaitIdx && trackCallIdx < catchIdx, 'trackDownloadSuccess must run only after await provider.download succeeds');
});

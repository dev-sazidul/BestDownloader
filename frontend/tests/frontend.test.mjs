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
  assert.equal(byId.youtube.status, 'Temporarily unavailable');
  assert.equal(byId.tiktok.status, 'Available');
  assert.equal(byId.instagram.status, 'Available');
  assert.equal(byId.x.status, 'Available');
  assert.equal(byId.pinterest.status, 'Available');
  assert.equal(byId.reddit.status, 'Unavailable');
  for (const p of data.platforms) {
    assert.ok(Array.isArray(p.troubleshooting) && p.troubleshooting.length >= 2, `${p.id} missing troubleshooting`);
  }
});

test('sitemap.xml includes lastmod and excludes Coming Soon platforms', () => {
  const sitemap = fs.readFileSync(path.join(root, 'public/sitemap.xml'), 'utf8');
  assert.match(sitemap, /<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/);
  assert.match(sitemap, /\/platform\/facebook/);
  assert.doesNotMatch(sitemap, /\/platform\/youtube/);
  assert.match(sitemap, /\/platform\/tiktok/);
  assert.match(sitemap, /\/platform\/instagram/);
  assert.match(sitemap, /\/platform\/x</);
  assert.match(sitemap, /\/platform\/pinterest/);
  assert.doesNotMatch(sitemap, /\/platform\/reddit/);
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
  assert.match(llms, /Available platforms: Facebook, TikTok, Instagram, X \(Twitter\), Pinterest/);
  assert.doesNotMatch(llms, /\/platform\/youtube/);
  assert.doesNotMatch(llms, /Reddit/i);
  assert.doesNotMatch(llms, /Coming soon/i);
  assert.match(llms, /https:\/\/bestdownloader\.site\/platform\/instagram/);
  assert.match(llms, /https:\/\/bestdownloader\.site\/platform\/x/);
  assert.match(llms, /https:\/\/bestdownloader\.site\/platform\/pinterest/);
  assert.match(llms, /https:\/\/bestdownloader\.site\/blog\/how-to-download-instagram-reels-video-free/);
  assert.match(llms, /https:\/\/bestdownloader\.site\/blog\/how-to-download-x-twitter-video-free/);
  assert.match(llms, /https:\/\/bestdownloader\.site\/blog\/how-to-download-pinterest-video-free/);

  const robots = fs.readFileSync(path.join(root, 'public/robots.txt'), 'utf8');
  assert.match(robots, /User-agent: \*\nAllow: \/\nDisallow: \/api\//);
  for (const bot of ['GPTBot', 'ClaudeBot', 'PerplexityBot', 'Google-Extended', 'Bingbot']) {
    assert.match(robots, new RegExp(`User-agent: ${bot}\\nAllow: /`));
  }
  assert.match(robots, /Sitemap: https:\/\/bestdownloader\.site\/sitemap\.xml/);
});

test('built homepage HTML contains single valid FAQPage JSON-LD matching all 5 visible questions', () => {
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
  assert.equal(faqNodes[0].mainEntity.length, 5, 'Expected 5 FAQ questions in homepage FAQPage JSON-LD');
  for (const item of faqNodes[0].mainEntity) {
    assert.ok(html.includes(item.name), `Missing visible question in HTML: ${item.name}`);
    assert.ok(html.includes(item.acceptedAnswer.text), `Missing visible answer in HTML for: ${item.name}`);
  }
});

test('built platform pages for facebook, tiktok, instagram, x, and pinterest each contain single valid 6-question FAQPage JSON-LD', () => {
  for (const slug of ['facebook', 'tiktok', 'instagram', 'x', 'pinterest']) {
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

test('noindexed vs pages are excluded from sitemap, contain zero placeholders, and have valid FAQPage JSON-LD', () => {
  const sitemap = fs.readFileSync(path.join(root, 'public/sitemap.xml'), 'utf8');
  for (const slug of ['reelfetch-vs-snapsave', 'reelfetch-vs-ssstik', 'reelfetch-vs-savefrom']) {
    assert.ok(!sitemap.includes(`/${slug}`), `Noindexed /${slug} must not appear in sitemap.xml`);
    const htmlPath = path.join(root, `.next/server/app/${slug}.html`);
    assert.ok(fs.existsSync(htmlPath), `Missing built HTML for /${slug}`);
    const html = fs.readFileSync(htmlPath, 'utf8');
    const decoded = html.replaceAll('&#x27;', "'").replaceAll('&amp;', '&').replaceAll('&quot;', '"');
    assert.match(html, /<meta name="robots" content="noindex,\s*follow"/i, `/${slug} must be noindex,follow`);
    assert.ok(!/Check SnapSave|Check SSSTik|Check SaveFrom|Check site/i.test(html), `Placeholder text found in /${slug}`);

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
    assert.equal(faqNodes.length, 1, `Expected 1 FAQPage JSON-LD on /${slug}`);
    assert.ok(faqNodes[0].mainEntity.length >= 4, `Expected >=4 FAQ items on /${slug}`);
    for (const item of faqNodes[0].mainEntity) {
      assert.ok(decoded.includes(item.name), `Missing visible FAQ question on /${slug}: ${item.name}`);
      assert.ok(decoded.includes(item.acceptedAnswer.text), `Missing visible FAQ answer on /${slug}: ${item.name}`);
    }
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
    'href="/platform/instagram"',
    'href="/best-free-video-downloader-online"',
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

  // 1. Check /platform/{facebook,tiktok,instagram,x,pinterest} have exactly 1 HowTo matching visible steps + 1 BreadcrumbList + 1 FAQPage
  for (const slug of ['facebook', 'tiktok', 'instagram', 'x', 'pinterest']) {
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
  assert.ok(faqHtml.includes('ReelFetch is a free online video downloader for public Facebook, TikTok, Instagram, X (Twitter), and Pinterest videos.'));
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

  assert.ok(html.includes('ReelFetch in Numbers: Verified Technical Facts | ReelFetch'));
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
    'href="/platform/tiktok"',
    'href="/platform/instagram"',
    'href="/platform/x"',
    'href="/platform/pinterest"',
    'href="/best-free-video-downloader-online"',
    'href="/copyright"',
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

test('best-free-video-downloader-online guide is built, in sitemap, placeholder-free, and has valid 5-question FAQPage JSON-LD', () => {
  const sitemap = fs.readFileSync(path.join(root, 'public/sitemap.xml'), 'utf8');
  assert.ok(sitemap.includes('https://bestdownloader.site/best-free-video-downloader-online'), 'Missing best-free-video-downloader-online in sitemap.xml');
  const htmlPath = path.join(root, '.next/server/app/best-free-video-downloader-online.html');
  assert.ok(fs.existsSync(htmlPath), 'Missing built HTML for /best-free-video-downloader-online');
  const html = fs.readFileSync(htmlPath, 'utf8');
  const decoded = html.replaceAll('&#x27;', "'").replaceAll('&amp;', '&').replaceAll('&quot;', '"');

  assert.ok(html.includes('How to Choose a Free Online Video Downloader (No Account) | ReelFetch'));
  assert.ok(html.includes('https://bestdownloader.site/best-free-video-downloader-online'));
  assert.match(html, /<table class="rf-compare-table">/);
  assert.ok(!/Check site|Check SnapSave|Check SSSTik|Check SaveFrom/i.test(html), 'Found placeholder text in /best-free-video-downloader-online');
  for (const href of ['href="/"', 'href="/platform/facebook"', 'href="/platform/tiktok"', 'href="/platform/instagram"', 'href="/platform/x"', 'href="/platform/pinterest"', 'href="/reelfetch-in-numbers"', 'href="/copyright"']) {
    assert.ok(html.includes(href), `Missing internal link ${href} on /best-free-video-downloader-online`);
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
  assert.equal(faqNodes.length, 1, 'Expected 1 FAQPage JSON-LD on /best-free-video-downloader-online');
  assert.equal(faqNodes[0].mainEntity.length, 5, 'Expected 5 FAQ items on /best-free-video-downloader-online');
  for (const item of faqNodes[0].mainEntity) {
    assert.ok(decoded.includes(item.name), `Missing visible FAQ question: ${item.name}`);
    assert.ok(decoded.includes(item.acceptedAnswer.text), `Missing visible FAQ answer: ${item.name}`);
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
    'href="/platform/tiktok"',
    'href="/reelfetch-in-numbers"',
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
    'https://bestdownloader.site/reelfetch-in-numbers',
    'https://bestdownloader.site/blog/how-to-download-facebook-reels-video-free',
    'https://bestdownloader.site/blog/how-to-download-tiktok-video-without-watermark-free',
  ]) {
    assert.equal(locs.filter((u) => u === expected).length, 1, `Expected ${expected} exactly once in sitemap.xml`);
  }

  // Verify Directree badge, footer llms.txt, homepage Guides & Facts, and platform cross-links
  const homeHtml = fs.readFileSync(path.join(appDir, 'index.html'), 'utf8');
  assert.ok(homeHtml.includes('https://www.directree.io/badge/directree-badge-lightmode.svg'), 'Directree badge missing from footer');
  assert.ok(homeHtml.includes('href="/llms.txt"'), 'llms.txt link missing from footer');
  assert.ok(homeHtml.includes('id="compare-and-learn"'), 'Guides & Facts section missing from homepage');

  const fbHtml = fs.readFileSync(path.join(appDir, 'platform/facebook.html'), 'utf8');
  assert.ok(fbHtml.includes('/blog/how-to-download-facebook-reels-video-free') && fbHtml.includes('/reelfetch-in-numbers'));
  const ttHtml = fs.readFileSync(path.join(appDir, 'platform/tiktok.html'), 'utf8');
  assert.ok(ttHtml.includes('/blog/how-to-download-tiktok-video-without-watermark-free') && ttHtml.includes('/reelfetch-in-numbers'));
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
      links: ['href="/platform/facebook"', 'href="/#tool"'],
    },
    {
      slug: 'facebook-video-downloader-hd-quality-guide',
      title: 'Facebook Video Downloader HD: How Quality Really Works | ReelFetch',
      links: ['href="/platform/facebook"'],
    },
    {
      slug: 'download-reels-shorts-tiktok-one-tool',
      title: 'Download Reels, Shorts and TikTok Videos With One Free Tool | ReelFetch',
      links: ['href="/platform/facebook"', 'href="/platform/tiktok"', 'href="/platform/instagram"'],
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
  assert.equal(analytics.trackDownloadSuccess({ platform: 'instagram', consentChoice: 'accepted', win: mockWin }), true);
  assert.equal(analytics.trackDownloadSuccess({ platform: 'x', consentChoice: 'accepted', win: mockWin }), true);
  assert.equal(analytics.trackDownloadSuccess({ platform: 'pinterest', consentChoice: 'accepted', win: mockWin }), true);
  assert.equal(analytics.trackDownloadSuccess({ platform: 'reddit', consentChoice: 'accepted', win: mockWin }), false);

  const downloadEvents = dlEntries().filter((e) => e[0] === 'event' && e[1] === 'download');
  assert.deepEqual(
    downloadEvents.map((e) => e[2]),
    [{ platform: 'facebook' }, { platform: 'youtube' }, { platform: 'tiktok' }, { platform: 'instagram' }, { platform: 'x' }, { platform: 'pinterest' }],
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


test('Instagram platform page and Instagram Reels blog guide are built, indexed, linked, and schema-valid', () => {
  const sitemap = fs.readFileSync(path.join(root, 'public/sitemap.xml'), 'utf8');
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.equal(locs.filter((u) => u === 'https://bestdownloader.site/platform/instagram').length, 1);
  assert.equal(locs.filter((u) => u === 'https://bestdownloader.site/blog/how-to-download-instagram-reels-video-free').length, 1);

  const igHtml = fs.readFileSync(path.join(root, '.next/server/app/platform/instagram.html'), 'utf8');
  assert.ok(igHtml.includes('<title>Instagram Video Downloader | ReelFetch</title>'), 'Exact Instagram page title required');
  assert.ok(igHtml.includes('https://bestdownloader.site/platform/instagram'), 'Instagram canonical required');
  assert.ok(igHtml.includes('data-testid="input-video-url"'), 'Instagram platform page must render the working tool');
  assert.ok(igHtml.includes('href="/blog/how-to-download-instagram-reels-video-free"'), 'Instagram page must link to Instagram blog guide');

  const blogIndexHtml = fs.readFileSync(path.join(root, '.next/server/app/blog.html'), 'utf8');
  assert.ok(blogIndexHtml.includes('/blog/how-to-download-instagram-reels-video-free'), 'Blog index must list Instagram guide');

  const postHtml = fs.readFileSync(path.join(root, '.next/server/app/blog/how-to-download-instagram-reels-video-free.html'), 'utf8');
  const decoded = postHtml.replaceAll('&#x27;', "'").replaceAll('&amp;', '&').replaceAll('&quot;', '"');
  assert.ok(postHtml.includes('How to Download Instagram Reels Video Free (No Account) | ReelFetch'));
  assert.ok(postHtml.includes('href="/platform/instagram"'));
  const blogNodes = [];
  const faqNodes = [];
  for (const match of postHtml.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    const parsed = JSON.parse(match[1]);
    if (parsed['@type'] === 'BlogPosting') blogNodes.push(parsed);
    if (parsed['@type'] === 'FAQPage') faqNodes.push(parsed);
  }
  assert.equal(blogNodes.length, 1);
  assert.equal(faqNodes.length, 1);
  assert.equal(faqNodes[0].mainEntity.length, 5);
  for (const item of faqNodes[0].mainEntity) {
    assert.ok(decoded.includes(item.name));
    assert.ok(decoded.includes(item.acceptedAnswer.text));
  }
});


test('X (Twitter) platform page and blog guide are built, indexed, linked, and schema-valid', () => {
  const sitemap = fs.readFileSync(path.join(root, 'public/sitemap.xml'), 'utf8');
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.equal(locs.filter((u) => u === 'https://bestdownloader.site/platform/x').length, 1);
  assert.equal(locs.filter((u) => u === 'https://bestdownloader.site/blog/how-to-download-x-twitter-video-free').length, 1);

  const xHtml = fs.readFileSync(path.join(root, '.next/server/app/platform/x.html'), 'utf8');
  assert.ok(xHtml.includes('<title>X (Twitter) Video Downloader | ReelFetch</title>'), 'Exact X page title required');
  assert.ok(xHtml.includes('https://bestdownloader.site/platform/x'), 'X canonical required');
  assert.ok(xHtml.includes('data-testid="input-video-url"'), 'X platform page must render the working tool');
  assert.ok(xHtml.includes('href="/blog/how-to-download-x-twitter-video-free"'), 'X page must link to X blog guide');

  const blogIndexHtml = fs.readFileSync(path.join(root, '.next/server/app/blog.html'), 'utf8');
  assert.ok(blogIndexHtml.includes('/blog/how-to-download-x-twitter-video-free'), 'Blog index must list X guide');

  const postHtml = fs.readFileSync(path.join(root, '.next/server/app/blog/how-to-download-x-twitter-video-free.html'), 'utf8');
  const decoded = postHtml.replaceAll('&#x27;', "'").replaceAll('&amp;', '&').replaceAll('&quot;', '"');
  assert.ok(postHtml.includes('How to Download X (Twitter) Video Free (No Account) | ReelFetch'));
  assert.ok(postHtml.includes('href="/platform/x"'));
  const blogNodes = [];
  const faqNodes = [];
  for (const match of postHtml.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    const parsed = JSON.parse(match[1]);
    if (parsed['@type'] === 'BlogPosting') blogNodes.push(parsed);
    if (parsed['@type'] === 'FAQPage') faqNodes.push(parsed);
  }
  assert.equal(blogNodes.length, 1);
  assert.equal(faqNodes.length, 1);
  assert.equal(faqNodes[0].mainEntity.length, 5);
  for (const item of faqNodes[0].mainEntity) {
    assert.ok(decoded.includes(item.name));
    assert.ok(decoded.includes(item.acceptedAnswer.text));
  }
});


test('Pinterest platform page and blog guide are built, indexed, linked, and schema-valid', () => {
  const sitemap = fs.readFileSync(path.join(root, 'public/sitemap.xml'), 'utf8');
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.equal(locs.filter((u) => u === 'https://bestdownloader.site/platform/pinterest').length, 1);
  assert.equal(locs.filter((u) => u === 'https://bestdownloader.site/blog/how-to-download-pinterest-video-free').length, 1);

  const pinHtml = fs.readFileSync(path.join(root, '.next/server/app/platform/pinterest.html'), 'utf8');
  assert.ok(pinHtml.includes('<title>Pinterest Video Downloader | ReelFetch</title>'), 'Exact Pinterest page title required');
  assert.ok(pinHtml.includes('https://bestdownloader.site/platform/pinterest'), 'Pinterest canonical required');
  assert.ok(pinHtml.includes('data-testid="input-video-url"'), 'Pinterest platform page must render the working tool');
  assert.ok(pinHtml.includes('href="/blog/how-to-download-pinterest-video-free"'), 'Pinterest page must link to Pinterest blog guide');

  const blogIndexHtml = fs.readFileSync(path.join(root, '.next/server/app/blog.html'), 'utf8');
  assert.ok(blogIndexHtml.includes('/blog/how-to-download-pinterest-video-free'), 'Blog index must list Pinterest guide');

  const postHtml = fs.readFileSync(path.join(root, '.next/server/app/blog/how-to-download-pinterest-video-free.html'), 'utf8');
  const decoded = postHtml.replaceAll('&#x27;', "'").replaceAll('&amp;', '&').replaceAll('&quot;', '"');
  assert.ok(postHtml.includes('How to Download Pinterest Video Free (No Account) | ReelFetch'));
  assert.ok(postHtml.includes('href="/platform/pinterest"'));
  const blogNodes = [];
  const faqNodes = [];
  for (const match of postHtml.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    const parsed = JSON.parse(match[1]);
    if (parsed['@type'] === 'BlogPosting') blogNodes.push(parsed);
    if (parsed['@type'] === 'FAQPage') faqNodes.push(parsed);
  }
  assert.equal(blogNodes.length, 1);
  assert.equal(faqNodes.length, 1);
  assert.equal(faqNodes[0].mainEntity.length, 5);
  for (const item of faqNodes[0].mainEntity) {
    assert.ok(decoded.includes(item.name));
    assert.ok(decoded.includes(item.acceptedAnswer.text));
  }
});


test('Reddit is hidden from cards, internal links, sitemap, and llms.txt, and /platform/reddit is noindex', () => {
  const sitemap = fs.readFileSync(path.join(root, 'public/sitemap.xml'), 'utf8');
  assert.doesNotMatch(sitemap, /\/platform\/reddit/);

  const llms = fs.readFileSync(path.join(root, 'public/llms.txt'), 'utf8');
  assert.doesNotMatch(llms, /reddit/i);
  assert.doesNotMatch(llms, /coming soon/i);

  const homeHtml = fs.readFileSync(path.join(root, '.next/server/app/index.html'), 'utf8');
  assert.ok(!homeHtml.includes('link-platform-reddit'), 'Homepage must not render a Reddit platform card');
  assert.ok(!homeHtml.includes('/platform/reddit'), 'Homepage must not link to /platform/reddit');
  assert.ok(!/Coming Soon/i.test(homeHtml), 'Homepage must not promote Coming Soon');

  const redditHtml = fs.readFileSync(path.join(root, '.next/server/app/platform/reddit.html'), 'utf8');
  assert.match(redditHtml, /<meta name="robots" content="noindex,\s*follow"/i, '/platform/reddit must be noindex');
  assert.ok(!redditHtml.includes('data-testid="input-video-url"'), '/platform/reddit must not render an active downloader form');

  // Verify zero built HTML pages link to /platform/reddit
  const appDir = path.join(root, '.next/server/app');
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith('.html')) {
        const html = fs.readFileSync(full, 'utf8');
        const rel = path.relative(appDir, full);
        assert.ok(!html.includes('href="/platform/reddit"'), `Found hidden /platform/reddit link in ${rel}`);
        if (rel !== 'platform/reddit.html') {
          assert.ok(!/\breddit\b/i.test(html), `Found hidden platform name "Reddit" in indexable page ${rel}`);
        }
      }
    }
  }
  walk(appDir);
});


test('AdSense trust signals: /dmca 301, expanded /copyright & /terms, permission notes, About editorial policy, reduced cross-promo, zero placeholders', () => {
  const routesManifest = JSON.parse(fs.readFileSync(path.join(root, '.next/routes-manifest.json'), 'utf8'));
  const dmcaRedirect = (routesManifest.redirects || []).find(
    (r) => r.source === '/dmca' && r.destination === '/copyright' && r.statusCode === 301,
  );
  assert.ok(dmcaRedirect, 'Expected 301 redirect from /dmca to /copyright');

  const copyrightHtml = fs.readFileSync(path.join(root, '.next/server/app/copyright.html'), 'utf8');
  assert.ok(copyrightHtml.includes('dmca@reelfetch.com'), '/copyright must list dmca@reelfetch.com');
  assert.ok(copyrightHtml.includes('good-faith belief'), '/copyright must specify good-faith notice statement');
  assert.ok(copyrightHtml.includes('2 business days'), '/copyright must specify response timeframe');
  assert.ok(copyrightHtml.includes('Repeat-Infringer'), '/copyright must include repeat-infringer/URL-blocking policy');

  const termsHtml = fs.readFileSync(path.join(root, '.next/server/app/terms.html'), 'utf8');
  assert.ok(termsHtml.includes('Own Content or Permission Only'), '/terms must include own-content/permission rule');
  assert.ok(termsHtml.includes('Prohibited Uses'), '/terms must include prohibited uses');
  assert.ok(termsHtml.includes('No Private or Login Bypass'), '/terms must include no private/login bypass rule');

  const aboutHtml = fs.readFileSync(path.join(root, '.next/server/app/about.html'), 'utf8');
  assert.ok(aboutHtml.includes('support@reelfetch.com') && aboutHtml.includes('contact@bestdownloader.site'), '/about must list both support emails');
  assert.ok(aboutHtml.includes('Editorial Policy'), '/about must include Editorial Policy section');
  assert.ok(aboutHtml.includes('bestdownloader.site'), '/about must explain bestdownloader.site relationship');

  const homeHtml = fs.readFileSync(path.join(root, '.next/server/app/index.html'), 'utf8');
  assert.ok(!homeHtml.includes('rf-ecosystem-section'), 'Large homepage EcosystemSection must be removed');
  const installBtnSrc = fs.readFileSync(path.join(root, 'src/components/pwa/install-app-button.tsx'), 'utf8');
  assert.ok(!installBtnSrc.includes('>Installed<'), 'Confusing Installed label must be removed');

  for (const slug of ['facebook', 'tiktok', 'instagram', 'x', 'pinterest']) {
    const html = fs.readFileSync(path.join(root, `.next/server/app/platform/${slug}.html`), 'utf8');
    assert.ok(html.includes('Permission reminder:'), `Missing permission note on /platform/${slug}`);
  }

  // Verify zero placeholder text and zero links to noindexed /reelfetch-vs-* across all built HTML pages
  const appDir = path.join(root, '.next/server/app');
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith('.html')) {
        const html = fs.readFileSync(full, 'utf8');
        const rel = path.relative(appDir, full);
        assert.ok(!/Check SnapSave|Check SSSTik|Check SaveFrom|Check site/i.test(html), `Placeholder text found in ${rel}`);
        assert.ok(!/href="\/reelfetch-vs-/i.test(html), `Found internal link to noindexed /reelfetch-vs-* in ${rel}`);
      }
    }
  }
  walk(appDir);
});


test('deepened content: distinct platform sections, deduplicated FAQs, blog images/bylines/author bio, and selective sitemap lastmod', () => {
  const platforms = JSON.parse(fs.readFileSync(path.join(root, 'src/data/platforms.json'), 'utf8')).platforms;
  const activePlatforms = platforms.filter((p) => p.status === 'Available');
  assert.equal(activePlatforms.length, 5);

  // 1. Platform pages have unique deep sections + Last tested note
  const seenQuality = new Set();
  const seenDirect = new Set();
  for (const p of activePlatforms) {
    assert.ok(p.lastTested && /December 2\d, 2026/.test(p.lastTested), `${p.id} missing dated lastTested`);
    assert.ok(Array.isArray(p.supportedFormats) && p.supportedFormats.length >= 2, `${p.id} missing supportedFormats`);
    assert.ok(p.qualityBehavior && p.qualityBehavior.length >= 120, `${p.id} missing qualityBehavior`);
    assert.ok(!seenQuality.has(p.qualityBehavior), `Duplicate qualityBehavior on ${p.id}`);
    seenQuality.add(p.qualityBehavior);
    assert.ok(p.directAnswer && !seenDirect.has(p.directAnswer), `Duplicate directAnswer on ${p.id}`);
    seenDirect.add(p.directAnswer);
    assert.ok(Array.isArray(p.commonErrors) && p.commonErrors.length >= 3, `${p.id} missing commonErrors`);
    assert.ok(Array.isArray(p.deviceNotes) && p.deviceNotes.length === 3, `${p.id} missing Android/iPhone/Desktop deviceNotes`);
    assert.ok(Array.isArray(p.limitations) && p.limitations.length >= 3, `${p.id} missing limitations`);

    const html = fs.readFileSync(path.join(root, `.next/server/app/platform/${p.id}.html`), 'utf8');
    assert.ok(html.includes('data-testid="platform-last-tested"'), `Missing Last tested note on /platform/${p.id}`);
    assert.ok(html.includes('rf-platform-device-grid'), `Missing device notes grid on /platform/${p.id}`);
    assert.ok(html.includes('rf-compare-table'), `Missing link formats/errors tables on /platform/${p.id}`);
  }

  // 2. Zero duplicated identical FAQ questions across homepage, /faq, and all 6 platform pages
  const extractFaqQuestions = (htmlPath) => {
    const html = fs.readFileSync(htmlPath, 'utf8');
    const questions = [];
    for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
      const parsed = JSON.parse(m[1]);
      const nodes = Array.isArray(parsed['@graph']) ? parsed['@graph'] : [parsed];
      for (const n of nodes) {
        if (n['@type'] === 'FAQPage' && Array.isArray(n.mainEntity)) {
          for (const q of n.mainEntity) questions.push(q.name.trim().toLowerCase());
        }
      }
    }
    return questions;
  };

  const homeQs = extractFaqQuestions(path.join(root, '.next/server/app/index.html'));
  const faqPageQs = extractFaqQuestions(path.join(root, '.next/server/app/faq.html'));
  assert.equal(homeQs.length, 5, 'Expected 5 quick FAQ items on homepage');
  assert.equal(faqPageQs.length, 10, 'Expected 10 distinct FAQ items on /faq');

  const allSiteQs = [...homeQs, ...faqPageQs];
  for (const p of activePlatforms) {
    allSiteQs.push(...extractFaqQuestions(path.join(root, `.next/server/app/platform/${p.id}.html`)));
  }
  assert.equal(allSiteQs.length, new Set(allSiteQs).size, 'Found duplicated identical FAQ question across homepage, /faq, or platform pages');

  // 3. Blog index + all 15 blog posts have author, published+updated dates, author bio linking /about, and local existing images with alt
  const blogIndexHtml = fs.readFileSync(path.join(root, '.next/server/app/blog.html'), 'utf8');
  assert.ok(blogIndexHtml.includes('Md. Sazidul islam'), '/blog index missing author name');
  assert.ok(blogIndexHtml.includes('rf-blog-card-thumb'), '/blog index missing card images');

  const blogDir = path.join(root, '.next/server/app/blog');
  const blogFiles = fs.readdirSync(blogDir).filter((f) => f.endsWith('.html'));
  assert.equal(blogFiles.length, 15, `Expected 15 built blog posts, found ${blogFiles.length}`);

  for (const file of blogFiles) {
    const html = fs.readFileSync(path.join(blogDir, file), 'utf8');
    assert.ok(html.includes('Md. Sazidul islam'), `Missing author name in blog/${file}`);
    assert.ok(html.includes('Published ') && html.includes('Updated '), `Missing Published + Updated dates in blog/${file}`);
    assert.ok(html.includes('rf-author-bio-box') && html.includes('href="/about"'), `Missing Author Bio box linking /about in blog/${file}`);
    assert.ok(html.includes('rf-article-hero-figure'), `Missing hero image figure in blog/${file}`);

    const imgMatch = html.match(/<figure class="rf-article-hero-figure"><img[^>]*src="([^"]+)"[^>]*alt="([^"]+)"/);
    assert.ok(imgMatch, `Missing hero <img> with src and alt in blog/${file}`);
    assert.ok(imgMatch[1].startsWith('/blog/'), `Blog hero image must be local under /blog/, got ${imgMatch[1]}`);
    assert.ok(imgMatch[2].trim().length >= 20, `Blog hero image alt text too short in blog/${file}`);
    assert.ok(fs.existsSync(path.join(root, 'public', imgMatch[1].slice(1))), `Broken blog image asset: ${imgMatch[1]}`);

    const blogLdMatch = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
      .map((m) => JSON.parse(m[1]))
      .find((n) => n['@type'] === 'BlogPosting');
    assert.ok(blogLdMatch && typeof blogLdMatch.image === 'string' && blogLdMatch.image.startsWith('https://bestdownloader.site/blog/'), `Missing BlogPosting.image in blog/${file}`);
  }

  // 4. Selective sitemap lastmod: untouched routes keep prior dates, changed routes show 2026-12-20
  const sitemap = fs.readFileSync(path.join(root, 'public/sitemap.xml'), 'utf8');
  const lastmodByUrl = Object.fromEntries(
    [...sitemap.matchAll(/<url>\s*<loc>([^<]+)<\/loc>\s*<lastmod>([^<]+)<\/lastmod>/g)].map((m) => [m[1], m[2]]),
  );
  assert.equal(lastmodByUrl['https://bestdownloader.site/contact'], '2026-11-23', '/contact should remain at 2026-11-23');
  assert.equal(lastmodByUrl['https://bestdownloader.site/privacy'], '2026-12-20', 'Privacy should keep 2026-12-20');
  assert.equal(lastmodByUrl['https://bestdownloader.site/blog/guide-to-cross-platform-video-archiving'], '2026-11-01', 'Unchanged older blog post should keep 2026-11-01');
  assert.equal(lastmodByUrl['https://bestdownloader.site/faq'], '2026-12-28', 'Updated /faq should have 2026-12-28');
  assert.equal(lastmodByUrl['https://bestdownloader.site/platform/facebook'], '2026-12-20', 'Facebook platform page should keep 2026-12-20');
  assert.equal(lastmodByUrl['https://bestdownloader.site/blog/how-to-download-facebook-reels-video-free'], '2026-12-20', 'FB Reels guide should keep 2026-12-20');
});


test('on-page SEO update: homepage title/OG/Twitter/H1/featureList, /blog title/meta/H1, /about meta, and zero Coming Soon/Reddit leaks', () => {
  const homeHtml = fs.readFileSync(path.join(root, '.next/server/app/index.html'), 'utf8');
  const expectedHomeTitle = 'Video Downloader for Facebook, TikTok, Instagram, X &amp; Pinterest | ReelFetch';
  assert.ok(homeHtml.includes(`<title>${expectedHomeTitle}</title>`), 'Homepage <title> mismatch');
  assert.ok(homeHtml.includes(`<meta property="og:title" content="${expectedHomeTitle}"/>`), 'Homepage og:title mismatch');
  assert.ok(homeHtml.includes(`<meta name="twitter:title" content="${expectedHomeTitle}"/>`), 'Homepage twitter:title mismatch');
  assert.ok(homeHtml.includes('<h1>Download Public Videos &amp; Reels</h1>'), 'Homepage H1 must remain intact');

  const webAppNode = [...homeHtml.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .flatMap((m) => {
      const p = JSON.parse(m[1]);
      return Array.isArray(p['@graph']) ? p['@graph'] : [p];
    })
    .find((n) => n['@type'] === 'WebApplication');
  assert.ok(webAppNode && Array.isArray(webAppNode.featureList) && webAppNode.featureList.length === 5, 'WebApplication featureList must list all 5 active platforms');
  const flJoined = webAppNode.featureList.join(' ');
  for (const name of ['Facebook', 'TikTok', 'Instagram', 'X (Twitter)', 'Pinterest']) {
    assert.ok(flJoined.includes(name), `WebApplication featureList missing ${name}`);
  }
  assert.ok(!flJoined.includes('YouTube'), 'WebApplication featureList must not advertise YouTube while temporarily unavailable');

  const blogHtml = fs.readFileSync(path.join(root, '.next/server/app/blog.html'), 'utf8');
  assert.ok(blogHtml.includes('<title>Video Downloader Guides &amp; Creator Tips | ReelFetch</title>'), '/blog title mismatch');
  assert.ok(blogHtml.includes('<h1>Video Downloader Guides</h1>'), '/blog H1 mismatch');
  assert.ok(blogHtml.includes('Free how-to guides for downloading public Facebook, TikTok, Instagram, X (Twitter), and Pinterest videos'), '/blog meta mismatch');

  const aboutHtml = fs.readFileSync(path.join(root, '.next/server/app/about.html'), 'utf8');
  assert.ok(aboutHtml.includes('<title>About ReelFetch | Online Video Downloader</title>'), '/about title must remain intact');
  assert.ok(aboutHtml.includes('downloading public Facebook, TikTok, Instagram, X (Twitter), and Pinterest videos'), '/about meta mismatch');

  // Verify /platform/youtube is live (no 404), Temporarily unavailable, noindex, no active form, and zero internal links point to it
  const ytHtml = fs.readFileSync(path.join(root, '.next/server/app/platform/youtube.html'), 'utf8');
  assert.match(ytHtml, /<meta name="robots" content="noindex,\s*follow"/i, '/platform/youtube must be noindex,follow');
  assert.ok(ytHtml.includes('Temporarily unavailable'), '/platform/youtube must show Temporarily unavailable status');
  assert.ok(!ytHtml.includes('data-testid="input-video-url"'), '/platform/youtube must not render an active download form');
  assert.ok(!homeHtml.includes('link-platform-youtube'), 'Homepage must not render a YouTube platform card');

  // Verify zero Coming Soon / Reddit mentions and zero /platform/youtube internal links across all built pages
  const appDir = path.join(root, '.next/server/app');
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith('.html')) {
        const rel = path.relative(appDir, full);
        const html = fs.readFileSync(full, 'utf8');
        assert.ok(!html.includes('href="/platform/youtube"'), `Found internal link to temporarily unavailable /platform/youtube in ${rel}`);
        if (rel === 'platform/reddit.html') continue;
        assert.ok(!/Coming Soon/i.test(html), `Found "Coming Soon" in ${rel}`);
        assert.ok(!/\breddit\b/i.test(html), `Found "Reddit" in ${rel}`);
      }
    }
  }
  walk(appDir);
});


test('every built HTML page has at most one JSON-LD node per @type (zero duplicate FAQPage/HowTo/BreadcrumbList/BlogPosting/Organization/WebSite/WebApplication)', () => {
  const appDir = path.join(root, '.next/server/app');
  const htmlFiles = [];
  (function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith('.html')) htmlFiles.push(full);
    }
  })(appDir);
  assert.ok(htmlFiles.length >= 35, `Expected built HTML pages, found ${htmlFiles.length}`);

  const checkedTypes = ['FAQPage', 'HowTo', 'BreadcrumbList', 'BlogPosting', 'WebApplication', 'Organization', 'WebSite'];
  for (const file of htmlFiles) {
    const rel = path.relative(appDir, file);
    const html = fs.readFileSync(file, 'utf8');
    const scripts = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)];
    const counts = Object.create(null);
    const walkJson = (obj) => {
      if (!obj || typeof obj !== 'object') return;
      if (Array.isArray(obj)) {
        for (const item of obj) walkJson(item);
        return;
      }
      if (typeof obj['@type'] === 'string' && checkedTypes.includes(obj['@type'])) {
        counts[obj['@type']] = (counts[obj['@type']] || 0) + 1;
      }
      for (const val of Object.values(obj)) walkJson(val);
    };
    for (const m of scripts) {
      walkJson(JSON.parse(m[1]));
    }
    for (const [type, count] of Object.entries(counts)) {
      assert.equal(count, 1, `Duplicate JSON-LD @type "${type}" (${count}x) in ${rel}`);
    }
  }
});

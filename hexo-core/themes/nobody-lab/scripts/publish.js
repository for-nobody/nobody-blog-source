const { text } = require('node:stream/consumers');
const { full_url_for, unescapeHTML } = require('hexo-util');

const production = 'https://lab.for-nobody.com/';

hexo.extend.generator.register('pages_control_files', function () {
  const site = new URL(this.config.url);
  if (site.href !== production) return [];
  return [
    { path: 'CNAME', data: site.hostname + '\n' },
    { path: '.nojekyll', data: '' }
  ];
});

hexo.extend.filter.register('after_generate', async function () {
  // The standalone city owns its own canonical host, outside the blog sitemap.
  const routes = this.route.list().filter(path =>
    path.endsWith('.html') && path !== '404.html' && path !== 'ihateit/index.html').sort();
  const urls = new Set();
  for (const path of routes) {
    const html = await text(this.route.get(path));
    const head = html.slice(0, html.indexOf('</head>'));
    if (/<meta name="robots" content="[^"]*\bnoindex\b[^"]*">/i.test(head)) continue;
    // The shared head emits a canonical only for indexable documents.
    const canonical = head.match(/<link rel="canonical" href="([^"]+)">/)?.[1];
    if (canonical) urls.add(unescapeHTML(canonical));
  }
  const entries = [...urls].map(url => {
    const escaped = url.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
    return '  <url><loc>' + escaped + '</loc></url>';
  });
  this.route.set('sitemap.xml', [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries,
    '</urlset>',
    ''
  ].join('\n'));

  const robots = new URL(this.config.url).href === production
    ? 'User-agent: *\nAllow: /\nSitemap: ' + full_url_for.call(this, 'sitemap.xml') + '\n'
    : 'User-agent: *\nDisallow: /\n';
  this.route.set('robots.txt', robots);
});

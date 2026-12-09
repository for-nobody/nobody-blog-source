const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const { Script } = require('node:vm');
const { JSDOM } = require('jsdom');
const { faviconFiles } = require('../../art_resources/favicon-formats.cjs');
const {
  buildFixture, page, testTitle, lastPost, singlePost, singlePostPath, expectedGroups, expectedArchiveOrder, project
} = require('./site-fixture.cjs');

function cards(document) {
  return [...document.querySelectorAll('[data-archive-item]')];
}

function cardPaths(document) {
  return cards(document).map(card => card.querySelector('h2 a').getAttribute('href'));
}

function fixtureNumbers(document) {
  return cardPaths(document).map(href => Number(href.match(/\/fixture-(\d{2})\/$/)[1]));
}

function inspectOutput(fixture) {
  const routes = fs.readdirSync(fixture.publicDir, { recursive: true })
    .filter(name => name.endsWith('.html')).map(name => name.replaceAll(path.sep, '/'));
  for (const route of routes) {
    const url = new URL(fixture.prefix + '/' + route.replace(/index\.html$/, ''), 'http://127.0.0.1');
    const html = fs.readFileSync(path.join(fixture.publicDir, route), 'utf8');
    const { document } = new JSDOM(html, { url }).window;
    const alternate = document.getElementById('glass-template').content;
    const active = document.getElementById('theme-root');
    assert.equal(active.dataset.activeTheme, 'rupture');
    assert.notEqual(active.firstElementChild.tagName, alternate.firstElementChild.tagName);
    for (const view of [active, alternate]) {
      assert.equal(view.querySelectorAll('main').length, 1, route);
      assert.equal(view.querySelectorAll('h1').length, 1, route);
      assert.equal(view.querySelectorAll('[aria-label="主导航"] [aria-current]').length, route === '404.html' ? 0 : 1, route);
      assert.equal(view.querySelectorAll('a[href="#"]').length, 0, route);
      const ids = [...view.querySelectorAll('[id]')].map(element => element.id);
      assert.equal(new Set(ids).size, ids.length, 'duplicate IDs in ' + route);
    }
    assert.deepEqual(cardPathsFor(active), cardPathsFor(alternate), route);
    assert.equal(alternate.querySelectorAll('[data-prose]').length, 0);
    assert.equal(active.querySelectorAll('[data-prose]').length, active.querySelectorAll('[data-prose-slot]').length);
    const bootstrap = document.querySelector('script[data-glass][data-rupture]');
    assert.doesNotThrow(() => new Script(bootstrap.textContent));
    assert.deepEqual([...document.querySelectorAll('head link[rel="icon"]')].map(link => [
      new URL(link.href).pathname, link.type, link.getAttribute('sizes')
    ]), faviconFiles.map(file => [fixture.prefix + '/' + file.path, file.type, file.sizes]), route);
    assert.equal(document.querySelector('meta[property="og:title"]').content, document.title, route);
    assert.equal(document.querySelector('meta[name="twitter:title"]').content, document.title, route);
    const findLinks = view => [...view.querySelectorAll('a[href], link[href], script[src], img[src]')]
      .map(element => element.getAttribute('href') ?? element.getAttribute('src'));
    const links = findLinks(document).concat(findLinks(alternate),
      Object.values(bootstrap.dataset).flatMap(base => [base + 'theme.css', base + 'theme.js']));
    for (const value of links) {
      const link = new URL(value, url);
      if (link.origin !== url.origin) continue;
      assert.ok(link.pathname.startsWith(fixture.prefix + '/'), value);
      assert.doesNotMatch(link.pathname, /\/(?:about|articles|projects)\.html$/);
      const relative = decodeURIComponent(link.pathname.slice(fixture.prefix.length));
      const target = path.join(fixture.publicDir, relative.endsWith('/') ? relative + 'index.html' : relative);
      assert.ok(fs.existsSync(target), route + ' has missing link: ' + value);
    }
  }
  return routes;
}

function cardPathsFor(view) {
  return [...view.querySelectorAll('[data-archive-item] h2 a')].map(link => link.getAttribute('href'));
}

test('JS syntax and independent theme assets', () => {
  for (const name of ['core/site.js', 'glass/theme.js', 'glass/environment/regions.js', 'rupture/theme.js', 'rupture/tab-identity.js']) {
    execFileSync(process.execPath, ['--check', path.join(project, 'themes/nobody-lab/source', name)]);
  }
  for (const name of ['core/base.css', 'glass/theme.css', 'rupture/theme.css']) {
    assert.ok(fs.statSync(path.join(project, 'themes/nobody-lab/source', name)).size);
  }
});

test('current theme assets use independent names and contain no retired controls', () => {
  const assets = path.join(project, 'themes/nobody-lab/source');
  for (const name of fs.readdirSync(assets, { recursive: true }).filter(name => /\.(?:js|css)$/.test(name))) {
    const contents = fs.readFileSync(path.join(assets, name), 'utf8');
    assert.doesNotMatch(contents, /apple|苹果|blinkmacsystemfont|sf\s+(?:pro|mono)|cupertino|macos|acid v3/i, name);
    assert.doesNotMatch(contents, /node-glow-bar|glow-bar-bg|--fill\b|liubai|orbFloat|fa-feather/i, name);
    assert.doesNotMatch(contents, /prefers-color-scheme|themeToggle|versionToggle|data-theme=/, name);
  }
});

test('zero posts render the home, archive empty state, about and projects', t => {
  const fixture = buildFixture(0);
  t.after(fixture.close);
  assert.equal(inspectOutput(fixture).length, 5);
  const archive = page(fixture, '/archives/');
  assert.equal(archive.querySelector('[data-archive-empty]').textContent.trim(), '暂无文章。');
  assert.deepEqual(cardPaths(archive), []);
  assert.equal(archive.querySelector('#articlesTree'), null);

  const about = page(fixture, '/about/');
  const matrix = about.querySelector('[data-skill-matrix]');
  assert.equal(matrix.querySelectorAll(':scope > [data-optic-view][aria-hidden="true"]').length, 1);
  assert.deepEqual([...matrix.querySelectorAll('li[data-skill][tabindex="0"]')].map(node => [
    node.dataset.skill,
    node.querySelector('.node-label').textContent
  ]), [
    ['qt', 'QT'], ['react', 'React'], ['node', 'Node.js'], ['docker', 'Docker'],
    ['database', '数据库'], ['nginx', 'NGINX'], ['python', 'Python']
  ]);
  assert.equal(matrix.querySelectorAll('.optic-skill-symbol[aria-hidden="true"]').length, 7);
  assert.doesNotMatch(matrix.outerHTML, /glow-bar|--fill\b|\d+%/);

  const projects = page(fixture, '/projects/');
  const categories = [...projects.querySelectorAll('[data-project-toggle]')];
  assert.deepEqual(categories.map(button => button.textContent.trim()), ['C++', '算法', '解决方案']);
  const panels = [...projects.querySelectorAll('.project-category-panel')];
  assert.deepEqual(panels.map(panel => panel.id), ['panel-cpp', 'panel-algorithm', 'panel-solution']);
  assert.deepEqual(categories.map(button => button.getAttribute('aria-controls')), panels.map(panel => panel.id));
  assert.ok(panels.every(panel => !panel.hidden && !panel.hasAttribute('aria-hidden') && !panel.hasAttribute('inert')));
  assert.ok(projects.getElementById('panel-default').hidden);
  assert.ok(projects.getElementById('projectTagSidebar').hidden);
  assert.doesNotMatch(projects.querySelector('main').outerHTML, /liubai|留白/);
});

test('project data renders the InputFlow repository link and planned status under a base path', t => {
  const fixture = buildFixture(0, '/preview/blog');
  t.after(fixture.close);
  const projects = page(fixture, '/projects/');
  for (const id of ['panel-cpp', 'panel-algorithm']) {
    const panel = projects.getElementById(id);
    assert.equal(panel.querySelector('[data-project-empty]').textContent, '暂无项目');
    assert.equal(panel.querySelector('.project-card'), null);
  }
  const cards = projects.querySelectorAll('#panel-solution .project-card');
  assert.equal(cards.length, 1);
  assert.equal(projects.querySelectorAll('.project-card').length, 1);
  const [card] = cards;
  assert.equal(card.querySelector('h3').textContent, 'InputFlow');
  assert.equal(card.getAttribute('aria-labelledby'), 'showcase-input-flow-title');
  assert.equal(card.querySelector('.project-description').textContent,
    '一款面向 Windows 的开源输入重映射工具，支持键盘、鼠标及实验性触控板输入扩展，为用户提供个性化的输入交互方式。');
  assert.deepEqual([...card.querySelectorAll('dl div')].map(entry => [
    entry.querySelector('dt').textContent, entry.querySelector('dd').textContent
  ]), [['平台', 'Windows'], ['许可证', 'MIT'], ['版本', 'v1.0.0'], ['技术栈', 'Rust、Win32 API、WinUI 3']]);
  assert.deepEqual([...card.querySelectorAll('a')].map(link => [link.textContent, link.getAttribute('href')]), [
    ['GitHub 仓库', 'https://github.com/for-nobody/input-flow']
  ]);
  for (const link of card.querySelectorAll('a')) {
    assert.equal(link.target, '_blank');
    assert.ok(link.relList.contains('noopener') && link.relList.contains('noreferrer'));
  }
  assert.equal(card.querySelector('.project-primary-link'), null);
  const notice = projects.getElementById(card.querySelector('.project-repository-link').getAttribute('aria-describedby'));
  assert.equal(notice.textContent, '详情页建设中');
  assert.equal(fs.existsSync(path.join(fixture.publicDir, '_data')), false);
  assert.equal(fs.existsSync(path.join(fixture.publicDir, 'projects.yml')), false);
});

test('empty and missing project data keep all three empty states', t => {
  for (const projects of [[], null]) {
    const fixture = buildFixture(0, '', { projects });
    t.after(fixture.close);
    const document = page(fixture, '/projects/');
    assert.deepEqual([...document.querySelectorAll('[data-project-empty]')].map(title => title.textContent),
      ['暂无项目', '暂无项目', '暂无项目']);
    assert.equal(document.querySelectorAll('.project-card').length, 0);
  }
});

test('project data rejects invalid entries and links, and escapes valid text', t => {
  const title = '工具 <example> & "引号"';
  const base = { id: 'utility', category: 'cpp', name: title, description: '<b>普通文字</b>' };
  const unsafeRepository = 'https://example-user:example-password@example.org/project';
  const fixture = buildFixture(0, '', { projects: [
    { ...base, website: 'mailto:fixture@example.org', repository: unsafeRepository },
    { ...base, id: 'invalid category', category: 'missing', name: '', description: 10 },
    { ...base, category: 'algorithm' },
    { ...base, id: 'live', category: 'solution', website: 'http://example.org/project', website_status: 'live' }
  ] });
  t.after(fixture.close);
  assert.match(fixture.build, /entry 1: website must be an absolute HTTP\(S\) URL/);
  assert.match(fixture.build, /entry 1: repository must be an absolute HTTP\(S\) URL/);
  assert.doesNotMatch(fixture.build, /example-password/);
  assert.match(fixture.build, /entry 2: skipped project with invalid id .*category .*name, description/);
  assert.match(fixture.build, /entry 3: skipped project with invalid id/);
  const document = page(fixture, '/projects/');
  const card = document.querySelector('#panel-cpp .project-card');
  assert.equal(card.querySelector('h3').textContent, title);
  assert.equal(card.querySelector('.project-description').textContent, base.description);
  assert.equal(card.querySelector('dl, a, example, p b'), null);
  assert.equal(document.querySelector('#panel-algorithm [data-project-empty]').textContent, '暂无项目');
  const live = document.querySelector('#panel-solution .project-card');
  assert.equal(live.querySelector('a').getAttribute('href'), 'http://example.org/project');
  const exhibitForms = card => [...card.querySelectorAll('[data-exhibit] [data-optic]')].map(node => node.dataset.optic);
  assert.deepEqual(exhibitForms(card), ['slab', 'polyhedral', 'sphere']);
  assert.deepEqual(exhibitForms(live), ['lens', 'prism', 'slab']);
  assert.equal(live.querySelector('.project-status'), null);
  assert.equal(document.querySelectorAll('.project-card').length, 2);
});

test('one fixture post is visible and linked under all and other', t => {
  const fixture = buildFixture(1);
  t.after(fixture.close);
  assert.equal(inspectOutput(fixture).length, 10);
  const archive = page(fixture, '/archives/');
  assert.deepEqual(cardPaths(archive), [singlePostPath]);
  assert.equal(cards(archive)[0].dataset.category, 'other');
  assert.equal(archive.querySelector('[data-archive-branch] li'), null);
  assert.equal(archive.querySelector('article[hidden]'), null);
  const post = page(fixture, singlePostPath);
  assert.equal(post.querySelector('h1').textContent, singlePost.title);
  assert.equal(post.querySelector('time').dateTime, singlePost.date);
  assert.equal(post.querySelector('.post-content p').textContent, singlePost.body);
  assert.deepEqual([...post.querySelectorAll('.post-taxonomies li')].map(li => li.textContent.trim()), singlePost.tags);
});

test('generic pages reuse the quiet reading plane and shared prose', t => {
  const fixture = buildFixture(0, '/preview/blog', { genericPage: '通用页面正文。' });
  t.after(fixture.close);
  const glass = page(fixture, '/ordinary/');
  const rupture = page(fixture, '/ordinary/', 'rupture');
  assert.equal(glass.querySelector('main').dataset.scene, 'quiet');
  assert.equal(glass.querySelector('main h1').textContent, '普通页面');
  assert.equal(glass.querySelector('.reading-slab [data-prose]').innerHTML, rupture.querySelector('[data-prose]').innerHTML);
  assert.equal(glass.querySelector('[data-prose] p').textContent, '通用页面正文。');
});

test('13 posts, same-day ordering, taxonomy mapping, pagination, escaped text and nested base paths', t => {
  const fixture = buildFixture(13, '/preview/blog');
  t.after(fixture.close);
  const routes = inspectOutput(fixture);
  assert.ok(!routes.includes('page/2/index.html'), 'landing page is not paginated');
  const first = page(fixture, '/archives/');
  const second = page(fixture, '/archives/page/2/');
  assert.deepEqual([cards(first).length, cards(second).length], [10, 3]);
  assert.equal(first.querySelector('[rel=next]').getAttribute('href'), fixture.prefix + '/archives/page/2/');
  assert.equal(second.querySelector('[rel=prev]').getAttribute('href'), fixture.prefix + '/archives/');
  const allCards = [...cards(first), ...cards(second)];
  assert.deepEqual(fixtureNumbers(first), expectedArchiveOrder.slice(0, 10));
  assert.deepEqual(fixtureNumbers(second), expectedArchiveOrder.slice(10));
  const latePost = fixture.prefix + '/2026/10/03/fixture-04/';
  assert.equal(cardPaths(second)[0], latePost);
  for (const [index, card] of allCards.entries()) {
    const expected = expectedGroups[expectedArchiveOrder[index] - 1];
    assert.deepEqual(card.dataset.category.split(' ').sort(), expected.length ? [...expected].sort() : ['other']);
  }
  assert.deepEqual([...first.querySelectorAll('[data-archive-branch]')].map(group => [
    group.dataset.category,
    [...group.querySelectorAll('[aria-controls] ~ div a')].map(link => link.getAttribute('href'))
  ]), ['tech', 'life', 'thought', 'tutorial'].map(key => [
    key,
    cards(first).filter(card => card.dataset.category.split(' ').includes(key))
      .map(card => card.querySelector('h2 a').getAttribute('href'))
  ]));
  assert.ok(!first.querySelector('note'));
  assert.equal(first.querySelector('[data-archive-item] h2').textContent, testTitle);
  const summary = first.querySelector('[data-archive-item] .slice-summary');
  assert.match(summary.textContent, /摘要 粗体 & <示例>/);
  assert.equal(summary.children.length, 0);
  assert.equal(Array.from(summary.textContent).length, 151);

  const detail = page(fixture, lastPost);
  assert.equal(detail.querySelector('h1').textContent, testTitle);
  assert.equal(detail.querySelector('meta[property="og:title"]').content, testTitle + ' | nobody-lab');
  assert.equal(detail.querySelector('note'), null);
  assert.equal(detail.querySelector('time').dateTime, '2026-10-13');
  assert.ok(detail.querySelector('.post-content h2'));
  assert.ok(detail.querySelector('.post-content .highlight pre'));
  assert.ok(detail.querySelector('.post-content img'));
  assert.ok(detail.querySelector(`.post-content a[href="${latePost}"]`));
  const taxonomy = [...detail.querySelectorAll('.post-taxonomies a')].map(a => [
    a.textContent, a.getAttribute('href')
  ]);
  for (const [name, href] of taxonomy) {
    const archive = page(fixture, decodeURIComponent(href.slice(fixture.prefix.length)));
    assert.equal(archive.querySelector('h1').textContent.trim(), name);
    assert.ok(cardPaths(archive).includes(fixture.prefix + lastPost));
  }
  for (const route of ['/archives/2026/', '/archives/2026/10/', '/tags/标签/']) {
    assert.deepEqual(fixtureNumbers(page(fixture, route)), expectedArchiveOrder.slice(0, 10), route);
    assert.deepEqual(fixtureNumbers(page(fixture, route + 'page/2/')), expectedArchiveOrder.slice(10), route);
  }
  const tagged = page(fixture, '/tags/标签/page/2/');
  assert.equal(tagged.querySelector('h1').textContent.trim(), '标签');
  assert.deepEqual(fixtureNumbers(page(fixture, '/categories/教程/')), [10, 3, 4]);
});

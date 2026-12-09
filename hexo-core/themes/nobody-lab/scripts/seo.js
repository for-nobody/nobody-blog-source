const { unescapeHTML } = require('hexo-util');

function descriptionText(value, strip) {
  if (typeof value !== 'string') return '';
  const text = unescapeHTML(strip(value.replace(/<\/(?:p|li|pre|h[1-6])\s*>|<br\s*\/?\s*>/gi, '$& ')))
    .replace(/\s+/gu, ' ').trim();
  const characters = Array.from(text);
  return characters.length > 160 ? characters.slice(0, 160).join('') + '…' : text;
}

hexo.extend.helper.register('theme_seo', function () {
  const { config, page, path } = this;
  const article = this.is_post();
  const taxonomy = this.is_tag() ? page.tag : this.is_category() ? page.category : '';
  const archive = this.is_archive();
  const errorPage = page.layout === 'not-found';
  const pageName = page.title || taxonomy || (archive ? '文章' : '');
  const pageNumber = page.current > 1 ? ' · 第 ' + page.current + ' 页' : '';
  const title = pageName ? pageName + pageNumber + ' | ' + config.title : config.title;
  let description;

  if (errorPage) description = '这里什么都没有喵。';
  else if (article || pageName && !taxonomy && !archive) {
    description = descriptionText(page.description, this.strip_html) ||
      descriptionText(page.excerpt || page.content, this.strip_html);
    if (!description && page.layout === 'projects') description = 'nobody-lab 的 C++、算法与解决方案项目展示。';
  } else if (taxonomy) {
    const label = this.is_tag() ? '标签' : '分类';
    description = config.title + ' 的' + label + '「' + taxonomy + '」文章' + pageNumber + '。';
  } else if (archive) {
    const period = [page.year, page.month, page.day].filter(Boolean).join('/');
    description = config.title + ' 的' + (period ? ' ' + period + ' ' : '') + '文章归档' + pageNumber + '。';
  }

  return {
    title,
    description: description || config.description,
    article,
    published: article && page.date ? page.date.toISOString() : null,
    canonical: page.noindex || errorPage ? null : this.full_url_for(path.replace(/(^|\/)index\.html$/, '$1'))
  };
});

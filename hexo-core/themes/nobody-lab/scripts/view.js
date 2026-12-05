hexo.extend.helper.register('site_navigation', function () {
  const archive = this.config.archive_dir + '/';
  return [
    ['home', '/', '首页', 'fa-meteor', this.is_home() && 'page'],
    ['about', 'about/', '关于我', 'fa-user-astronaut', this.page.layout === 'about' && 'page'],
    ['archive', archive, '文章', 'fa-scroll', this.is_current(archive, true) ? 'page' :
      (this.is_archive() || this.is_post() || this.is_category() || this.is_tag()) && 'location'],
    ['projects', 'projects/', '项目', 'fa-flask', this.page.layout === 'projects' && 'page']
  ].map(([key, path, label, icon, current]) => ({
    key, url: this.url_for(path), label, icon, current
  }));
});

hexo.extend.helper.register('theme_view', function (type) {
  const view = {
    navigation: this.site_navigation(),
    motto: this.site.data.identity.motto,
    skills: this.site.data.skills,
    type
  };

  if (type === 'archive') {
    const category = this.is_category();
    const tag = this.is_tag();
    const { page } = this;
    view.archive = {
      ...this.archive_articles(page.posts),
      url: this.url_for(this.config.archive_dir + '/'),
      heading: category ? page.category : tag ? page.tag :
        [page.year, page.month, page.day].filter(Boolean).join(' / '),
      pagination: page.total > 1 && {
        current: page.current,
        total: page.total,
        previous: page.prev && this.url_for(page.prev_link),
        next: page.next && this.url_for(page.next_link)
      }
    };
  }
  if (type === 'projects') view.sections = this.project_sections(this.site.data.projects);
  if (type === 'post') {
    view.published = this.date(this.page.date, 'YYYY-MM-DD');
    view.taxonomies = [['分类', this.page.categories], ['标签', this.page.tags]]
      .filter(([, terms]) => terms?.length)
      .map(([label, terms]) => ({
        label,
        links: terms.map(term => ({ label: term.name, url: this.url_for(term.path) }))
      }));
  }
  return view;
});

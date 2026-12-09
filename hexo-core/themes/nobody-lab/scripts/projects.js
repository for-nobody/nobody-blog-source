const categories = [
  ['cpp', 'C++', 'fa-code'],
  ['algorithm', '算法', 'fa-brain'],
  ['solution', '解决方案', 'fa-lightbulb']
];

const text = value => typeof value === 'string' ? value.trim() : '';

function externalUrl(value, field, entry) {
  if (value == null || value === '') return;

  const address = text(value);
  if (/^https?:\/\//i.test(address)) {
    try {
      const url = new URL(address);
      if (!url.username && !url.password) return url.href;
    } catch {
      // Invalid addresses are omitted from the rendered card.
    }
  }
  hexo.log.warn(`projects.yml entry ${entry}: ${field} must be an absolute HTTP(S) URL without credentials.`);
}

hexo.extend.helper.register('project_sections', function (data) {
  const sections = categories.map(([key, label, icon]) => ({ key, label, icon, projects: [] }));
  if (data == null) return sections;
  if (!Array.isArray(data)) {
    hexo.log.warn('projects.yml must contain a list of projects.');
    return sections;
  }

  const byCategory = new Map(sections.map(section => [section.key, section]));
  const ids = new Set();
  for (const [index, item] of data.entries()) {
    const entry = index + 1;
    const id = text(item?.id);
    const name = text(item?.name);
    const description = text(item?.description);
    const section = byCategory.get(text(item?.category));
    const invalid = [];
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) || ids.has(id)) invalid.push('id (unique lower-case slug)');
    if (!section) invalid.push('category (cpp, algorithm or solution)');
    if (!name) invalid.push('name');
    if (!description) invalid.push('description');
    if (invalid.length) {
      hexo.log.warn(`projects.yml entry ${entry}: skipped project with invalid ${invalid.join(', ')}.`);
      continue;
    }

    const website = externalUrl(item.website, 'website', entry);
    const status = item.website_status;
    if (status != null && status !== 'planned' && status !== 'live') {
      hexo.log.warn(`projects.yml entry ${entry}: website_status must be planned or live. Using planned.`);
    }
    const websitePlanned = Boolean(website && status != null && status !== 'live');
    const version = text(item.version);
    section.projects.push({
      id, name, description, website: websitePlanned ? undefined : website,
      platform: text(item.platform),
      license: text(item.license),
      version: version && (version.startsWith('v') ? version : 'v' + version),
      technologies: Array.isArray(item.technologies) ? item.technologies.map(text).filter(Boolean) : [],
      repository: externalUrl(item.repository, 'repository', entry),
      websitePlanned
    });
    ids.add(id);
  }
  return sections;
});

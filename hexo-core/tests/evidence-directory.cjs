const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');

const repository = fs.realpathSync(path.resolve(__dirname, '../..'));
const runs = path.join(repository, 'artifacts', 'runs');
const reportNames = new Set(['pages', 'filmstrip', 'publication.json', 'functional.json', 'performance.json', 'network.json']);

function resolveDestination(directory) {
  try {
    return fs.realpathSync(directory);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return path.join(resolveDestination(path.dirname(directory)), path.basename(directory));
  }
}

function relativeWithin(parent, child) {
  const relative = path.relative(parent, child);
  return relative === '' || (relative !== '..' && !relative.startsWith('..' + path.sep) && !path.isAbsolute(relative))
    ? relative : null;
}

function resolveEvidenceDirectory(explicit) {
  const runId = new Date().toISOString().replace(/[-:.]/g, '') + '-' + randomUUID();
  const directory = resolveDestination(explicit ? path.resolve(explicit) : path.join(runs, '06C', runId));
  const withinRepo = relativeWithin(repository, directory);
  const withinRuns = relativeWithin(runs, directory);
  if (relativeWithin(directory, repository) !== null ||
      (withinRepo !== null && (withinRuns === null || withinRuns.split(path.sep).length < 2))) {
    throw new Error('Choose a new run under artifacts/runs/<task>/<run> or a dedicated directory outside the repository.');
  }
  return directory;
}

function createEvidenceDirectory(explicit = process.env.THEME_EVIDENCE) {
  const directory = resolveEvidenceDirectory(explicit);
  fs.mkdirSync(directory, { recursive: true });
  fs.writeFileSync(path.join(directory, '.acceptance-started'), new Date().toISOString() + '\n', { flag: 'wx' });
  if (fs.readdirSync(directory).some(name => reportNames.has(name.toLowerCase()))) {
    throw new Error('THEME_EVIDENCE contains an existing report, screenshots or filmstrip. Choose a new directory.');
  }
  return directory;
}

module.exports = { createEvidenceDirectory, resolveEvidenceDirectory };

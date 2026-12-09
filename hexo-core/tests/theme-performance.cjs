const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { setTimeout: delay } = require('node:timers/promises');
const { faviconFiles } = require('../../art_resources/favicon-formats.cjs');

const mobileNetwork = { offline: false, latency: 150, downloadThroughput: 200000, uploadThroughput: 93750 };
const unthrottled = { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 };
const staticIcons = new Set(faviconFiles.map(file => '/' + file.path));

async function recordFilmstrip(browser, navigate, directory, theme) {
  const { send, evaluate, waitFor, on } = browser;
  const frames = [];
  const removeListener = on('Page.screencastFrame', frame => {
    send('Page.screencastFrameAck', { sessionId: frame.sessionId }).catch(() => {});
    if (frames.length < 60) frames.push(frame);
  });
  const { identifier } = await send('Page.addScriptToEvaluateOnNewDocument', { source: '(' + function () {
    window.paintSamples = [];
    function sample(at) {
      const root = document.getElementById('theme-root');
      if (root && Number(getComputedStyle(root).opacity) && !root.inert) {
        paintSamples.push({ at: Math.round(at), theme: root.dataset.activeTheme });
      }
      if (paintSamples.length < 5 && at < 4500) requestAnimationFrame(sample);
    }
    requestAnimationFrame(sample);
  }.toString() + ')()' });
  await send('Network.setCacheDisabled', { cacheDisabled: true });
  await send('Network.emulateNetworkConditions', mobileNetwork);
  await send('Page.startScreencast', { format: 'jpeg', quality: 65, maxWidth: 390, maxHeight: 844, everyNthFrame: 1 });
  try {
    await navigate();
    await waitFor(() => window.paintSamples?.length >= 5, [], theme + ' first visible frames');
    await delay(500);
    const selected = await evaluate(() => ({
      origin: performance.timeOrigin,
      samples: window.paintSamples,
      requests: performance.getEntriesByType('resource').map(entry => ({
        path: new URL(entry.name).pathname, transferBytes: entry.transferSize
      }))
    }));
    assert.ok(selected.samples.every(sample => sample.theme === theme));
    assert.ok(selected.samples[0].at < 3000, JSON.stringify(selected.samples));
    const inactive = theme === 'glass' ? 'rupture' : 'glass';
    assert.ok(!selected.requests.some(entry => entry.path.startsWith('/' + inactive + '/') && !staticIcons.has(entry.path)),
      JSON.stringify(selected.requests));
    const frameDir = path.join(directory, 'filmstrip', theme);
    fs.mkdirSync(frameDir, { recursive: true });
    const published = [];
    for (const frame of frames) {
      const timestamp = Math.round(frame.metadata.timestamp * 1000 - selected.origin);
      if (!Number.isFinite(timestamp) || timestamp < 0) continue;
      const name = 'filmstrip/' + theme + '/' + String(timestamp).padStart(5, '0') + '.jpg';
      fs.writeFileSync(path.join(directory, name), Buffer.from(frame.data, 'base64'));
      published.push({ timestamp, path: name });
    }
    assert.ok(published.length > 0, theme + ' screencast evidence');
    return { frames: published, visible: selected.samples, requests: selected.requests };
  } finally {
    await send('Page.stopScreencast');
    removeListener();
    await send('Page.removeScriptToEvaluateOnNewDocument', { identifier });
    await send('Network.setCacheDisabled', { cacheDisabled: false });
    await send('Network.emulateNetworkConditions', unthrottled);
  }
}

async function measurePerformance(browser, { visit, choose, viewport, click, firstPost, save }) {
  const { send, evaluate, waitFor, on } = browser;
  const record = new Map();
  const stop = [
    on('Network.responseReceived', ({ requestId, response, type }) => {
      record.set(requestId, { url: response.url, type, status: response.status, cache: !!response.fromDiskCache, bytes: 0 });
    }),
    on('Network.loadingFinished', ({ requestId, encodedDataLength }) => {
      if (record.has(requestId)) record.get(requestId).bytes = encodedDataLength;
    })
  ];
  const { identifier } = await send('Page.addScriptToEvaluateOnNewDocument', { source: '(' + function () {
    const performanceLog = window.themePerformance = { lcp: null, cls: 0, shifts: [], longTasks: [], events: [] };
    let windowStart = 0;
    let latestShift = 0;
    let windowScore = 0;
    for (const type of ['largest-contentful-paint', 'layout-shift', 'longtask', 'event']) {
      if (!PerformanceObserver.supportedEntryTypes.includes(type)) continue;
      new PerformanceObserver(list => {
        for (const entry of list.getEntries()) {
          if (type === 'largest-contentful-paint') {
            performanceLog.lcp = { at: Math.round(entry.startTime),
              element: entry.element?.getAttribute('class') ?? entry.element?.tagName ?? null, url: entry.url || null };
          } else if (type === 'layout-shift' && !entry.hadRecentInput) {
            if (entry.startTime - latestShift >= 1000 || entry.startTime - windowStart >= 5000) {
              windowStart = entry.startTime;
              windowScore = 0;
            }
            latestShift = entry.startTime;
            windowScore += entry.value;
            performanceLog.cls = Math.max(performanceLog.cls, windowScore);
            performanceLog.shifts.push({ at: Math.round(entry.startTime), value: entry.value,
              nodes: entry.sources?.map(source => source.node?.nodeName || null) });
          } else if (type === 'longtask') {
            performanceLog.longTasks.push({ at: Math.round(entry.startTime), duration: Math.round(entry.duration) });
          } else if (type === 'event' && entry.interactionId) {
            performanceLog.events.push({ name: entry.name, duration: entry.duration, interaction: entry.interactionId });
          }
        }
      }).observe({ type, buffered: true, ...(type === 'event' ? { durationThreshold: 16 } : {}) });
    }
  }.toString() + ')()' });

  const profiles = [
    { name: 'mobile', width: 390, height: 844, dpr: 2, mobile: true, cpu: 4, network: mobileNetwork },
    { name: 'desktop', width: 1440, height: 900, dpr: 1, mobile: false, cpu: 1, network: unthrottled }
  ];
  const scenarios = [
    { name: 'rupture-home', theme: 'rupture', route: '/' },
    { name: 'rupture-projects', theme: 'rupture', route: '/projects/', action: '[data-project-toggle][data-category="solution"]' },
    { name: 'rupture-article', theme: 'rupture', route: firstPost, action: '.rupture-contents summary' },
    { name: 'glass-projects', theme: 'glass', route: '/projects/', action: '[data-project-toggle][data-category="solution"]' }
  ];
  const cases = [];
  let navigationNumber = 0;
  const median = values => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
  const maxEvent = sample => Math.max(0, ...sample.interaction.events.map(event => event.duration));

  async function sample(scenario, interact) {
    record.clear();
    const url = scenario.route + '?lab-run=' + ++navigationNumber;
    await visit(url, scenario.theme);
    try {
      await waitFor(() => Boolean(window.themePerformance?.lcp), [], scenario.name + ' LCP');
    } catch (error) {
      const state = await evaluate(() => ({
        display: document.visibilityState,
        firstInput: performance.getEntriesByType('first-input').length,
        paints: performance.getEntriesByType('paint').map(entry => [entry.name, entry.startTime]),
        heading: document.querySelector('main h1').getBoundingClientRect().toJSON(),
        pending: document.documentElement.hasAttribute('data-theme-pending')
      }));
      throw new Error(error.message + ' ' + JSON.stringify(state), { cause: error });
    }
    await delay(850);
    const initially = await evaluate(() => ({
      ...window.themePerformance,
      resources: performance.getEntriesByType('resource').map(entry => ({
        url: entry.name, transferBytes: entry.transferSize, encodedBytes: entry.encodedBodySize
      }))
    }));
    const load = [...record.values()];
    let interaction = null;
    if (interact) {
      if (scenario.action && scenario.theme === 'glass') {
        await evaluate(selector => document.querySelector(selector).focus(), scenario.action);
        await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', text: '\r', windowsVirtualKeyCode: 13 });
        await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', windowsVirtualKeyCode: 13 });
      } else if (scenario.action) {
        await click(scenario.action);
      }
      // Measure scrolling after the control can paint its response to the input.
      if (scenario.action) await delay(240);
      const scroll = await evaluate(() => new Promise(resolve => {
        const times = [];
        const maxScroll = document.documentElement.scrollHeight - innerHeight;
        function scrollFrame(at) {
          times.push(at);
          window.scrollTo({ top: Math.min(maxScroll, times.length * 55), behavior: 'instant' });
          if (times.length < 16) requestAnimationFrame(scrollFrame);
          else resolve({ distance: Math.min(maxScroll, times.length * 55),
            gaps: times.slice(1).map((time, i) => Math.round(time - times[i])) });
        }
        requestAnimationFrame(scrollFrame);
      }));
      await delay(300);
      interaction = await evaluate(() => ({
        events: window.themePerformance.events,
        laterLongTasks: window.themePerformance.longTasks,
        solution: document.querySelector('[data-project-toggle][data-category="solution"]')?.getAttribute('aria-pressed')
      }));
      interaction.scroll = scroll;
      if (scenario.route === '/projects/') assert.equal(interaction.solution, 'true', scenario.name);
    }
    return {
      ...initially,
      artBytes: initially.resources.filter(entry => entry.url.includes('/rupture/assets/'))
        .reduce((total, entry) => total + entry.transferBytes, 0),
      wireBytes: load.reduce((total, entry) => total + entry.bytes, 0),
      requests: load,
      interaction
    };
  }

  try {
    for (const profile of profiles) {
      await viewport(profile.width, profile.height, profile.mobile, profile.dpr);
      await send('Emulation.setCPUThrottlingRate', { rate: profile.cpu });
      await send('Network.emulateNetworkConditions', profile.network);
      for (const scenario of scenarios) {
        await choose(scenario.theme);
        await send('Network.setCacheDisabled', { cacheDisabled: true });
        const cold = [];
        for (let attempt = 0; attempt < 3; attempt++) cold.push(await sample(scenario, true));
        await send('Network.setCacheDisabled', { cacheDisabled: false });
        await send('Network.clearBrowserCache');
        await sample(scenario, false);
        const warm = await sample(scenario, true);
        const warmRepeat = maxEvent(warm) > 200 ? await sample(scenario, true) : null;
        const interactive = warmRepeat ? [...cold, warm, warmRepeat] : [...cold, warm];
        const summary = {
          profile: profile.name, scenario: scenario.name,
          lcpMedian: median(cold.map(sample => sample.lcp.at)),
          clsMax: Math.max(...cold.map(sample => sample.cls)),
          artMaximum: Math.max(...cold.map(sample => sample.artBytes)),
          maxEvent: Math.max(...interactive.map(maxEvent)),
          typicalColdEvent: median(cold.map(maxEvent)),
          maxFrameGap: Math.max(0, ...interactive.flatMap(sample => sample.interaction.scroll.gaps)),
          cold, warm, warmRepeat
        };
        cases.push(summary);
        save('performance.json', { browser: browser.version, profiles, cases });
        console.log(profile.name + ' ' + scenario.name + ': LCP ' + summary.lcpMedian + ' ms, CLS ' +
          summary.clsMax.toFixed(3) + ', art ' + summary.artMaximum + ' B, interaction ' + summary.maxEvent + ' ms');
      }
    }
    for (const item of cases) {
      assert.ok(item.profile !== 'mobile' || item.lcpMedian <= 2500, item.scenario + ' mobile LCP ' + item.lcpMedian);
      assert.ok(item.clsMax <= .1, item.scenario + ' CLS ' + item.clsMax);
      assert.ok(item.artMaximum <= 1000000, item.scenario + ' art transfer ' + item.artMaximum);
      if (item.maxEvent > 200) console.log(item.profile + ' ' + item.scenario +
        ': Event Timing outlier ' + item.maxEvent + ' ms, see samples for diagnosis');
    }
    return cases.map(({ cold, warm, warmRepeat, ...item }) => ({ ...item,
      cold: cold.map(sample => [sample.lcp.at, sample.cls, sample.wireBytes]),
      warm: [warm.lcp.at, warm.cls, warm.wireBytes],
      warmRepeat: warmRepeat && [warmRepeat.lcp.at, warmRepeat.cls, warmRepeat.wireBytes] }));
  } finally {
    for (const remove of stop) remove();
    await send('Page.removeScriptToEvaluateOnNewDocument', { identifier });
    await send('Network.emulateNetworkConditions', unthrottled);
    await send('Emulation.setCPUThrottlingRate', { rate: 1 });
  }
}

module.exports = { measurePerformance, recordFilmstrip };

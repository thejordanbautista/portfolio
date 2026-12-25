// This function runs in Browser Run, outside the inspected page.
export async function scan(page, { url, viewport }, publicUrl, axeSource) {
  await page.setViewport(viewport);
  await page.setBypassServiceWorker(true);
  await page.setRequestInterception(true);
  let requests = 0,
    navigations = 0,
    blocked = false,
    partial = false;
  page.on('request', (req) => {
    const navigation = req.isNavigationRequest();
    const main = navigation && req.frame() === page.mainFrame();
    const allow =
      ++requests <= 240 &&
      req.method() === 'GET' &&
      publicUrl(req.url(), !navigation) &&
      (!navigation || (main && ++navigations <= 6)) &&
      req.resourceType() !== 'media';
    if (main && !allow) blocked = true;
    if (!allow && ['stylesheet', 'script', 'fetch', 'xhr', 'font'].includes(req.resourceType()))
      partial = true;
    (allow ? req.continue() : req.abort()).catch(() => {});
  });
  page.on('requestfailed', (req) => {
    if (['stylesheet', 'script', 'font'].includes(req.resourceType())) partial = true;
  });
  page.on('response', (response) => {
    if (
      response.status() >= 400 &&
      ['stylesheet', 'script', 'font'].includes(response.request().resourceType())
    )
      partial = true;
  });

  let response;
  try {
    response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 12000 });
  } catch {
    return { error: blocked ? 'redirect' : 'load' };
  }
  if (response?.headers()['cf-mitigated'] === 'challenge') return { error: 'challenge' };
  if (!response?.ok()) return { error: 'load' };
  if (!/^text\/html\b/i.test(response.headers()['content-type'] || '')) return { error: 'format' };
  // Allow client rendering, even on sites with long-lived network activity.
  await page.waitForNetworkIdle({ idleTime: 850, timeout: 3500 }).catch(() => {
    partial = true;
  });
  const finalUrl = publicUrl(page.url());
  if (blocked || !finalUrl) return { error: 'redirect' };

  const realm = page.mainFrame().isolatedRealm();
  const problem = await realm.evaluate(() => {
    if (
      /^(just a moment|access denied|attention required|verify you are human|security check)/i.test(
        document.title,
      )
    )
      return 'challenge';
    if (
      !document.body?.getClientRects().length ||
      (!document.body.innerText.trim() &&
        !document.body.querySelector('img,svg,canvas,input,button,a[href],[role],video'))
    )
      return 'empty';
    if (document.getElementsByTagName('*').length > 12000) return 'large';
  });
  if (problem) return { error: problem };
  await realm.evaluate(axeSource + '\n;void 0');
  const report = await realm.evaluate(async () => {
    const result = await window.axe.run(document, {
      iframes: false,
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
      resultTypes: ['violations', 'incomplete'],
    });
    function summarize(rules) {
      const order = ['critical', 'serious', 'moderate', 'minor', null];
      return rules
        .sort((a, b) => order.indexOf(a.impact) - order.indexOf(b.impact))
        .map((rule) => ({
          id: rule.id,
          title: rule.help,
          impact: rule.impact,
          criteria: rule.tags
            .filter((tag) => /^wcag\d{3,4}$/.test(tag))
            .map((tag) => tag.slice(4).replace(/^(\d)(\d)/, '$1.$2.')),
          count: rule.nodes.length,
          examples: rule.nodes.slice(0, 5).map((node) => ({
            selector: node.target.flat().join(' → ').slice(0, 350),
            reason: (node.failureSummary || rule.description).slice(0, 750),
          })),
        }));
    }
    return {
      engine: result.testEngine.version,
      passed: result.passes.length,
      violations: summarize(result.violations),
      review: summarize(result.incomplete),
    };
  });
  if (page.url() !== finalUrl || blocked) return { error: 'redirect' };
  return { ...report, url: finalUrl, viewport, partial, checkedAt: new Date().toISOString() };
}

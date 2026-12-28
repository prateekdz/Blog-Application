import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const repositoryRoot = path.resolve(scriptDirectory, '..');
const evidenceRoot = path.resolve(
  process.env.EVIDENCE_ROOT ?? path.join(repositoryRoot, 'execution-screenshots'),
);
const viewport = { width: 1440, height: 1000 };
const urls = {
  frontend: process.env.FRONTEND_URL ?? 'http://127.0.0.1:4300',
  backend: process.env.BACKEND_URL ?? 'http://127.0.0.1:4501',
  prometheus: process.env.PROMETHEUS_URL ?? 'http://127.0.0.1:9090',
  grafana: process.env.GRAFANA_URL ?? 'http://127.0.0.1:4301',
};
const captures = [];
const failures = [];

function pngDimensions(buffer) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  if (buffer.length < 24 || !buffer.subarray(0, 8).equals(signature)) {
    throw new Error('Playwright returned an invalid PNG image.');
  }
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

async function capture(context, label, relativePath, url, options = {}) {
  const outputPath = path.join(evidenceRoot, relativePath);
  const page = await context.newPage();
  await page.setViewportSize(viewport);

  try {
    const response = await page.goto(url, {
      waitUntil: options.waitUntil ?? 'networkidle',
      timeout: 45_000,
    });
    if (!response || response.status() < 200 || response.status() >= 400) {
      throw new Error(`Navigation returned ${response?.status() ?? 'no HTTP response'}.`);
    }

    await page.evaluate(async () => {
      await document.fonts.ready;
      const failedImages = await Promise.all(
        [...document.images].map(async (image) => {
          if (!image.complete) {
            await new Promise((resolve, reject) => {
              image.addEventListener('load', resolve, { once: true });
              image.addEventListener('error', reject, { once: true });
            });
          }
          return image.naturalWidth === 0 ? image.currentSrc || image.src : null;
        }),
      );
      const failures = failedImages.filter(Boolean);
      if (failures.length) {
        throw new Error(`Page contains failed images: ${failures.join(', ')}`);
      }
    });

    if (options.selector) {
      await page.locator(options.selector).first().waitFor({
        state: 'visible',
        timeout: 20_000,
      });
    }
    if (options.text) {
      await page.getByText(options.text, { exact: false }).first().waitFor({
        state: 'visible',
        timeout: 20_000,
      });
    }
    if (options.ready) {
      await options.ready(page);
    }

    const layout = await page.evaluate(() => ({
      width: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
      title: document.title,
    }));
    if (layout.width !== viewport.width) {
      throw new Error(`Unexpected viewport width ${layout.width}; expected ${viewport.width}.`);
    }
    if (layout.scrollWidth > layout.width + 1) {
      throw new Error(`Page has horizontal overflow (${layout.scrollWidth}px > ${layout.width}px).`);
    }

    await mkdir(path.dirname(outputPath), { recursive: true });
    const image = await page.screenshot({
      path: outputPath,
      fullPage: options.fullPage ?? false,
      animations: 'disabled',
      type: 'png',
    });
    const dimensions = pngDimensions(image);
    if (dimensions.width !== viewport.width || dimensions.height < viewport.height) {
      throw new Error(
        `Screenshot dimensions ${dimensions.width}x${dimensions.height} do not match the desktop viewport.`,
      );
    }
    captures.push({ label, path: relativePath, ...dimensions });
    console.log(`CAPTURED ${relativePath} (${dimensions.width}x${dimensions.height})`);
  } catch (error) {
    failures.push({ label, path: relativePath, message: error.message });
    console.error(`FAILED ${relativePath}: ${error.message}`);
  } finally {
    await page.close();
  }
}

async function getPosts() {
  const response = await fetch(`${urls.backend}/api/posts`, { signal: AbortSignal.timeout(15_000) });
  if (!response.ok) {
    throw new Error(`Posts API returned HTTP ${response.status}.`);
  }
  const payload = await response.json();
  const posts = Array.isArray(payload) ? payload : payload.data;
  if (!Array.isArray(posts) || posts.length === 0 || !posts[0].slug) {
    throw new Error('Posts API did not return at least one post with a slug.');
  }
  return posts;
}

async function verifyPrometheus() {
  const query = encodeURIComponent('up{job="backend"}');
  const response = await fetch(`${urls.prometheus}/api/v1/query?query=${query}`, {
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) {
    throw new Error(`Prometheus query returned HTTP ${response.status}.`);
  }
  const payload = await response.json();
  const targets = payload.data?.result ?? [];
  if (
    payload.status !== 'success' ||
    targets.length !== 2 ||
    targets.some((target) => target.value?.[1] !== '1')
  ) {
    throw new Error(`Expected two healthy backend targets; Prometheus returned ${targets.length} healthy sample(s).`);
  }
  console.log('VERIFIED Prometheus backend targets: 2/2 up');
}

async function capturePrometheusMetric(context, label, relativePath, expression) {
  try {
    const response = await fetch(
      `${urls.prometheus}/api/v1/query?query=${encodeURIComponent(expression)}`,
      { signal: AbortSignal.timeout(15_000) },
    );
    if (!response.ok) {
      throw new Error(`Prometheus returned HTTP ${response.status}.`);
    }
    const payload = await response.json();
    const seriesCount = payload.data?.result?.length ?? 0;
    if (payload.status !== 'success' || seriesCount === 0) {
      throw new Error('Prometheus returned no metric series for this query.');
    }

    const graphUrl = `${urls.prometheus}/graph?g0.expr=${encodeURIComponent(expression)}&g0.tab=1`;
    await capture(context, label, relativePath, graphUrl, {
      waitUntil: 'domcontentloaded',
      text: 'Graph',
      ready: async (page) => {
        await page.getByRole('button', { name: 'Execute' }).click();
        await page.getByText(`Result series: ${seriesCount}`, { exact: false }).waitFor({
          state: 'visible',
        });
        if ((await page.locator('table tbody tr').count()) !== seriesCount) {
          throw new Error(`Expected ${seriesCount} metric series in the Prometheus result table.`);
        }
        await page.getByText('Graph', { exact: true }).click();
        await page.locator('canvas').first().waitFor({ state: 'visible' });
      },
    });
    console.log(`VERIFIED ${label}: ${seriesCount} metric series`);
  } catch (error) {
    failures.push({ label, path: relativePath, message: error.message });
    console.error(`FAILED ${label}: ${error.message}`);
  }
}

async function verifyEndpoint(label, url, expectedText) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(15_000) });
    const body = await response.text();
    const matches = typeof expectedText === 'function' ? expectedText(body) : body.includes(expectedText);
    if (!response.ok || !matches) {
      throw new Error(`${label} returned HTTP ${response.status} or an unexpected response body.`);
    }
    console.log(`VERIFIED ${label}: HTTP ${response.status}`);
  } catch (error) {
    failures.push({ label, message: error.message });
    console.error(`FAILED ${label}: ${error.message}`);
  }
}

async function captureGrafanaDashboard(context) {
  const username = process.env.GRAFANA_USERNAME;
  const password = process.env.GRAFANA_PASSWORD;
  if (!username && !password) {
    console.log('SKIPPED Grafana dashboard: set GRAFANA_USERNAME and GRAFANA_PASSWORD after authorizing sign-in.');
    return;
  }
  if (!username || !password) {
    failures.push({
      label: 'Grafana dashboard',
      path: '11-monitoring/10-grafana-cluster-dashboard.png',
      message: 'Both GRAFANA_USERNAME and GRAFANA_PASSWORD are required.',
    });
    return;
  }

  try {
    const loginPage = await context.newPage();
    await loginPage.setViewportSize(viewport);
    const response = await loginPage.goto(`${urls.grafana}/login`, {
      waitUntil: 'commit',
      timeout: 30_000,
    });
    if (!response || response.status() >= 400) {
      throw new Error(`Grafana login page returned HTTP ${response?.status() ?? 'no response'}.`);
    }
    await loginPage.locator('input[name="user"]').waitFor({ state: 'visible', timeout: 20_000 });
    await loginPage.locator('input[name="user"]').fill(username);
    await loginPage.locator('input[name="password"]').fill(password);
    await loginPage.getByRole('button', { name: /log in/i }).click();
    await loginPage.waitForURL((url) => !url.pathname.endsWith('/login'), {
      timeout: 30_000,
      waitUntil: 'commit',
    });
    await loginPage.close();

    await capture(context, 'Grafana authenticated homepage', '11-monitoring/09-grafana-authenticated-homepage.png', urls.grafana, {
      waitUntil: 'commit',
      ready: async (page) => {
        await page.waitForTimeout(2_000);
        if (new URL(page.url()).pathname.endsWith('/login')) {
          throw new Error('Grafana redirected the authenticated homepage to the login page.');
        }
      },
    });

    const authorization = Buffer.from(`${username}:${password}`).toString('base64');
    const searchResponse = await fetch(`${urls.grafana}/api/search?type=dash-db`, {
      headers: { Authorization: `Basic ${authorization}` },
      signal: AbortSignal.timeout(15_000),
    });
    if (!searchResponse.ok) {
      throw new Error(`Grafana dashboard search returned HTTP ${searchResponse.status}.`);
    }
    const dashboards = await searchResponse.json();
    const dashboardCaptures = [
      {
        title: 'Kubernetes / Compute Resources / Cluster',
        filename: '11-monitoring/10-grafana-cluster-dashboard.png',
      },
      {
        title: 'Kubernetes / Compute Resources / Nodes Overview',
        filename: '11-monitoring/11-grafana-node-metrics.png',
      },
      {
        title: 'Kubernetes / Compute Resources / Namespace (Pods)',
        filename: '11-monitoring/12-grafana-namespace-pods.png',
      },
      {
        title: 'Kubernetes / Compute Resources / Pod',
        filename: '11-monitoring/13-grafana-pod-dashboard.png',
      },
    ];

    for (const requested of dashboardCaptures) {
      const dashboard = dashboards.find((item) => item.title === requested.title && item.url);
      if (!dashboard) {
        console.log(`SKIPPED Grafana dashboard: ${requested.title} was not provisioned.`);
        continue;
      }
      const dashboardUrl = new URL(dashboard.url, urls.grafana);
      dashboardUrl.searchParams.set('from', 'now-1h');
      dashboardUrl.searchParams.set('to', 'now');
      dashboardUrl.searchParams.set('timezone', 'browser');
      await capture(context, `Grafana dashboard: ${dashboard.title}`, requested.filename, dashboardUrl.toString(), {
        waitUntil: 'commit',
        text: dashboard.title,
        ready: async (page) => {
          await page.waitForTimeout(4_000);
        },
      });
    }

    await capture(
      context,
      'Grafana Prometheus data source',
      '11-monitoring/14-grafana-datasources.png',
      `${urls.grafana}/connections/datasources`,
      { waitUntil: 'commit', text: 'Prometheus' },
    );
    await capture(
      context,
      'Grafana alert rules',
      '11-monitoring/15-grafana-alerts.png',
      `${urls.grafana}/alerting/list`,
      { waitUntil: 'commit', text: 'Alert rules' },
    );
  } catch (error) {
    failures.push({
      label: 'Grafana dashboard',
      path: '11-monitoring/10-grafana-cluster-dashboard.png',
      message: error.message,
    });
    console.error(`FAILED Grafana dashboard: ${error.message}`);
  }
}

async function main() {
  console.log(`Capture started at ${new Date().toISOString()} using ${viewport.width}x${viewport.height}.`);
  const launchOptions = { headless: true };
  if (process.env.PLAYWRIGHT_CHANNEL) {
    launchOptions.channel = process.env.PLAYWRIGHT_CHANNEL;
  }
  const browser = await chromium.launch(launchOptions);
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 1,
    colorScheme: 'light',
  });

  try {
    let posts = [];
    try {
      posts = await getPosts();
    } catch (error) {
      failures.push({ label: 'Posts API', path: '02-application/02-blog-details-full-page.png', message: error.message });
      console.error(`FAILED posts lookup: ${error.message}`);
    }

    await capture(
      context,
      'EKS homepage',
      '02-application/01-homepage-desktop.png',
      urls.frontend,
      {
        fullPage: true,
        selector: '.hero',
        ready: async (page) => {
          await page.locator('.post-grid .post-card').first().waitFor({ state: 'visible' });
          await page.locator('.skeleton').waitFor({ state: 'detached' });
        },
      },
    );

    if (posts.length) {
      const slug = encodeURIComponent(posts[0].slug);
      await capture(
        context,
        'Blog detail',
        '02-application/02-blog-details-full-page.png',
        `${urls.frontend}/post/${slug}`,
        {
          fullPage: true,
          selector: 'article h1',
          ready: async (page) => {
            await page.locator('.article-body').waitFor({ state: 'visible' });
            await page.locator('.comments').waitFor({ state: 'visible' });
          },
        },
      );
    }

    await capture(context, 'Sign-in page', '02-application/03-sign-in-desktop.png', `${urls.frontend}/login`, {
      selector: '.form-shell form input[type="email"]',
      text: 'Sign in',
    });
    await capture(context, 'Registration page', '02-application/04-register-desktop.png', `${urls.frontend}/register`, {
      selector: '.form-shell form input[type="password"]',
      text: 'Join Marginal',
    });
    await capture(
      context,
      'Unauthenticated post gate',
      '02-application/05-new-post-auth-gate.png',
      `${urls.frontend}/new`,
      { text: 'Sign in to write an entry.' },
    );
    await capture(
      context,
      'Posts API',
      '02-application/06-posts-api-json.png',
      `${urls.backend}/api/posts`,
      {
        text: 'title',
        ready: async (page) => {
          await page.keyboard.press('Tab');
          await page.keyboard.press('Space');
        },
      },
    );
    await verifyEndpoint('Backend health', `${urls.backend}/healthz`, 'ok');
    await verifyEndpoint('Backend readiness', `${urls.backend}/readyz`, 'ready');
    await verifyEndpoint('Backend metrics', `${urls.backend}/metrics`, 'process_');
    await capture(
      context,
      'Backend health response',
      '02-application/07-backend-health.png',
      `${urls.backend}/healthz`,
      {
        waitUntil: 'domcontentloaded',
        text: 'ok',
        ready: async (page) => {
          await page.keyboard.press('Tab');
          await page.keyboard.press('Space');
        },
      },
    );
    await capture(
      context,
      'Backend readiness response',
      '02-application/08-backend-readiness.png',
      `${urls.backend}/readyz`,
      {
        waitUntil: 'domcontentloaded',
        text: 'ready',
        ready: async (page) => {
          await page.keyboard.press('Tab');
          await page.keyboard.press('Space');
        },
      },
    );
    await capture(
      context,
      'Backend metrics response',
      '02-application/09-backend-metrics.png',
      `${urls.backend}/metrics`,
      { waitUntil: 'domcontentloaded', text: 'process_' },
    );
    await verifyEndpoint(
      'Grafana API health',
      `${urls.grafana}/api/health`,
      (body) => {
        const health = JSON.parse(body);
        return health.database === 'ok' || health.status === 'ok';
      },
    );
    await capture(
      context,
      'Prometheus targets',
      '11-monitoring/01-prometheus-targets.png',
      `${urls.prometheus}/targets`,
      {
        fullPage: true,
        waitUntil: 'domcontentloaded',
        text: 'serviceMonitor/blogapp/backend',
        ready: async (page) => {
          await page.getByText('2 / 2 up', { exact: false }).first().waitFor({ state: 'visible' });
        },
      },
    );

    try {
      await verifyPrometheus();
      await capture(
        context,
        'Prometheus live up query',
        '11-monitoring/02-prometheus-up-query.png',
        `${urls.prometheus}/graph?g0.expr=${encodeURIComponent('up{job="backend"}')}&g0.tab=1`,
        {
          waitUntil: 'domcontentloaded',
          text: 'Graph',
          ready: async (page) => {
            await page.getByRole('button', { name: 'Execute' }).click();
            await page.getByText('Result series: 2', { exact: false }).waitFor({ state: 'visible' });
            if ((await page.locator('table tbody tr').count()) !== 2) {
              throw new Error('Prometheus query did not return exactly two backend targets.');
            }
            await page.getByText('Graph', { exact: true }).click();
            await page.locator('canvas').first().waitFor({ state: 'visible' });
          },
        },
      );
    } catch (error) {
      failures.push({
        label: 'Prometheus live query',
        path: '11-monitoring/02-prometheus-up-query.png',
        message: error.message,
      });
      console.error(`FAILED Prometheus live query: ${error.message}`);
    }
    await capturePrometheusMetric(
      context,
      'Prometheus application pod CPU',
      '11-monitoring/05-prometheus-pod-cpu.png',
      'sum by (pod) (rate(container_cpu_usage_seconds_total{namespace="blogapp",container!="",container!="POD"}[5m]))',
    );
    await capturePrometheusMetric(
      context,
      'Prometheus application pod memory',
      '11-monitoring/06-prometheus-pod-memory.png',
      'sum by (pod) (container_memory_working_set_bytes{namespace="blogapp",container!="",container!="POD"})',
    );

    await capture(
      context,
      'Grafana login',
      '11-monitoring/03-grafana-login.png',
      `${urls.grafana}/login`,
      { waitUntil: 'commit', selector: 'input[name="user"]' },
    );
    await captureGrafanaDashboard(context);

    console.log(`\nSummary: ${captures.length} captured, ${failures.length} failed.`);
    for (const failure of failures) {
      const location = failure.path ? ` (${failure.path})` : '';
      console.error(`- ${failure.label}${location}: ${failure.message}`);
    }
    if (failures.length) {
      process.exitCode = 1;
    }
  } finally {
    await context.close();
    await browser.close();
  }
}

main().catch((error) => {
  console.error(`Evidence capture could not start: ${error.message}`);
  process.exitCode = 1;
});

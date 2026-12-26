import { createHash } from 'node:crypto';
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const repositoryRoot = path.resolve(scriptDirectory, '..');
const evidenceRoot = path.resolve(
  process.env.EVIDENCE_ROOT ?? path.join(repositoryRoot, 'execution-screenshots'),
);
const supportedExtensions = new Set(['.png', '.jpg', '.jpeg', '.webp']);
const expectedViewport = { width: 1440, height: 1000 };
const dimensionOverrides = new Map([
  ['03-docker/02-compose-containers.png', { width: 1920, minHeight: 1000 }],
]);
const requiredScreenshots = [
  '01-repository/01-github-overview.png',
  '01-repository/02-local-readme.png',
  '02-application/01-homepage-desktop.png',
  '02-application/02-blog-details-full-page.png',
  '02-application/03-sign-in-desktop.png',
  '02-application/04-register-desktop.png',
  '02-application/05-new-post-auth-gate.png',
  '02-application/06-posts-api-json.png',
  '02-application/07-backend-health.png',
  '02-application/08-backend-readiness.png',
  '02-application/09-backend-metrics.png',
  '03-docker/01-backend-dockerfile.png',
  '03-docker/02-compose-containers.png',
  '03-docker/03-frontend-dockerfile.png',
  '04-database/01-init-sql.png',
  '05-aws-infrastructure/01-aws-cli-status.png',
  '06-terraform/01-terraform-outputs.png',
  '07-jenkins/01-pipeline-source.png',
  '08-sonarqube/01-project-settings.png',
  '09-trivy/01-backend-scan.png',
  '09-trivy/02-frontend-scan.png',
  '10-kubernetes/01-kustomization.png',
  '10-kubernetes/02-eks-workloads.png',
  '11-monitoring/01-prometheus-targets.png',
  '11-monitoring/02-prometheus-up-query.png',
  '11-monitoring/03-grafana-login.png',
  '11-monitoring/11-prometheus-pod-cpu.png',
  '11-monitoring/12-prometheus-pod-memory.png',
  '12-logging/01-backend-container-logs.png',
  '12-logging/02-grafana-diagnostic-summary.png',
  '13-security/01-network-policy.png',
];
const optionalScreenshots = ['11-monitoring/04-grafana-dashboard.png'];
const issues = [];
const warnings = [];
const images = [];

function dimensions(buffer, extension) {
  if (extension === '.png') {
    const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
    if (buffer.length < 24 || !buffer.subarray(0, 8).equals(signature)) {
      throw new Error('Invalid PNG signature or truncated header.');
    }
    if (buffer.lastIndexOf(Buffer.from('IEND')) < 0) {
      throw new Error('PNG is missing its IEND chunk.');
    }
    return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
  }

  if (extension === '.jpg' || extension === '.jpeg') {
    if (buffer[0] !== 0xff || buffer[1] !== 0xd8 || buffer.at(-2) !== 0xff || buffer.at(-1) !== 0xd9) {
      throw new Error('Invalid or truncated JPEG image.');
    }
    const startOfFrame = new Set([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf]);
    let offset = 2;
    while (offset + 8 < buffer.length) {
      if (buffer[offset] !== 0xff) {
        offset += 1;
        continue;
      }
      while (buffer[offset] === 0xff) offset += 1;
      const marker = buffer[offset++];
      if (marker === 0xd8 || marker === 0xd9 || (marker >= 0xd0 && marker <= 0xd7)) continue;
      if (offset + 2 > buffer.length) break;
      const length = buffer.readUInt16BE(offset);
      if (startOfFrame.has(marker) && offset + 7 < buffer.length) {
        return { width: buffer.readUInt16BE(offset + 5), height: buffer.readUInt16BE(offset + 3) };
      }
      offset += length;
    }
    throw new Error('JPEG dimensions could not be read.');
  }

  if (extension === '.webp') {
    if (buffer.toString('ascii', 0, 4) !== 'RIFF' || buffer.toString('ascii', 8, 12) !== 'WEBP') {
      throw new Error('Invalid WebP container.');
    }
    const chunk = buffer.toString('ascii', 12, 16);
    if (chunk === 'VP8X' && buffer.length >= 30) {
      return {
        width: 1 + buffer.readUIntLE(24, 3),
        height: 1 + buffer.readUIntLE(27, 3),
      };
    }
    throw new Error(`WebP ${chunk} dimensions are not supported by this validator.`);
  }

  throw new Error(`Unsupported image format: ${extension}`);
}

async function collectImages(directory, relativeDirectory = '') {
  const entries = await readdir(directory, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name === 'original-backup') continue;
    const absolutePath = path.join(directory, entry.name);
    const relativePath = path.join(relativeDirectory, entry.name);
    if (entry.isDirectory()) {
      await collectImages(absolutePath, relativePath);
    } else if (entry.isFile() && supportedExtensions.has(path.extname(entry.name).toLowerCase())) {
      images.push({ absolutePath, relativePath: relativePath.replaceAll(path.sep, '/') });
    }
  }
}

async function main() {
  try {
    await stat(evidenceRoot);
  } catch {
    console.error(`Evidence directory does not exist: ${evidenceRoot}`);
    process.exitCode = 1;
    return;
  }

  await collectImages(evidenceRoot);
  const hashes = new Map();
  const found = new Set(images.map((image) => image.relativePath));

  for (const expected of requiredScreenshots) {
    if (!found.has(expected)) {
      issues.push(`Missing required screenshot: ${expected}`);
    }
  }
  for (const expected of optionalScreenshots) {
    if (!found.has(expected)) {
      warnings.push(`Optional screenshot not captured: ${expected} (authenticated Grafana dashboard evidence is unavailable).`);
    }
  }

  for (const image of images) {
    const extension = path.extname(image.absolutePath).toLowerCase();
    const filename = path.basename(image.relativePath);
    const folder = path.posix.dirname(image.relativePath);
    if (
      !/^\d{2}-[a-z0-9]+(?:-[a-z0-9]+)*\.(?:png|jpe?g|webp)$/i.test(filename) ||
      !/^\d{2}-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(folder)
    ) {
      issues.push(`Incorrectly named or misplaced screenshot: ${image.relativePath}`);
    }

    try {
      const buffer = await readFile(image.absolutePath);
      const size = (await stat(image.absolutePath)).size;
      const { width, height } = dimensions(buffer, extension);
      const expectedSize = dimensionOverrides.get(image.relativePath) ?? {
        width: expectedViewport.width,
        minHeight: expectedViewport.height,
      };
      if (width !== expectedSize.width || height < expectedSize.minHeight) {
        issues.push(
          `${image.relativePath}: ${width}x${height}, expected ${expectedSize.width}px wide and at least ${expectedSize.minHeight}px tall.`,
        );
      }
      const aspectRatio = width / height;
      if (aspectRatio > 2.4 || aspectRatio < 0.32) {
        warnings.push(`${image.relativePath}: unusually wide/tall aspect ratio (${aspectRatio.toFixed(2)}); inspect page composition.`);
      }
      if (size < Math.max(2_048, width * height * 0.005)) {
        issues.push(`${image.relativePath}: suspiciously small image (${size} bytes); inspect for blank content.`);
      }
      const hash = createHash('sha256').update(buffer).digest('hex');
      if (hashes.has(hash)) {
        issues.push(`Duplicate image: ${image.relativePath} is byte-identical to ${hashes.get(hash)}.`);
      } else {
        hashes.set(hash, image.relativePath);
      }
      image.width = width;
      image.height = height;
      image.bytes = size;
      console.log(`INSPECTED ${image.relativePath} ${width}x${height} ${size} bytes`);
    } catch (error) {
      issues.push(`${image.relativePath}: ${error.message}`);
    }
  }

  console.log(`\nInspected ${images.length} screenshot(s); ${issues.length} issue(s), ${warnings.length} warning(s).`);
  for (const warning of warnings) console.warn(`WARNING ${warning}`);
  for (const issue of issues) console.error(`FAIL ${issue}`);
  if (issues.length) process.exitCode = 1;
}

main().catch((error) => {
  console.error(`Evidence validation failed: ${error.message}`);
  process.exitCode = 1;
});

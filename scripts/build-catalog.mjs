#!/usr/bin/env node
/**
 * Build catalog.json from every apps/<id>/app.json + apps/<id>/index.html.
 * Computes exact SHA-256 hash and UTF-8 byte size for integrity checks in Maya.
 *
 * Usage:
 *   node scripts/build-catalog.mjs
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const APPS_DIR = path.join(ROOT_DIR, 'apps');
const OUTPUT_FILE = path.join(ROOT_DIR, 'catalog.json');
const MAX_APP_BYTES = 200 * 1024; // 200 KB limit matching Maya
const APP_ID_RE = /^[a-z0-9][a-z0-9-]{0,63}$/;

function fail(message) {
  console.error(`[build-catalog] Error: ${message}`);
  process.exit(1);
}

if (!fs.existsSync(APPS_DIR) || !fs.statSync(APPS_DIR).isDirectory()) {
  fail(`Missing apps directory at ${APPS_DIR}`);
}

const entries = fs
  .readdirSync(APPS_DIR, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .sort((a, b) => a.name.localeCompare(b.name));

const apps = {};

for (const dirEntry of entries) {
  const folderName = dirEntry.name;
  const appDir = path.join(APPS_DIR, folderName);
  const metaPath = path.join(appDir, 'app.json');
  const htmlPath = path.join(appDir, 'index.html');

  if (!fs.existsSync(metaPath)) {
    console.warn(`[build-catalog] Skipping ${folderName}: missing app.json`);
    continue;
  }
  if (!fs.existsSync(htmlPath)) {
    fail(`${folderName}: missing index.html`);
  }

  let meta;
  try {
    meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
  } catch (err) {
    fail(`${folderName}: invalid JSON in app.json (${err.message})`);
  }

  const id = typeof meta.id === 'string' ? meta.id.trim() : '';
  const name = typeof meta.name === 'string' ? meta.name.trim() : '';
  const description = typeof meta.description === 'string' ? meta.description.trim() : '';
  const version = typeof meta.version === 'string' ? meta.version.trim() : '';
  const category = typeof meta.category === 'string' ? meta.category.trim() : 'General';
  const icon = typeof meta.icon === 'string' ? meta.icon.trim() : '✨';
  const permissions = Array.isArray(meta.permissions)
    ? meta.permissions.filter((p) => typeof p === 'string')
    : [];

  if (!APP_ID_RE.test(id)) {
    fail(`${folderName}: "id" must match ${APP_ID_RE} (got "${id}")`);
  }
  if (id !== folderName) {
    fail(`${folderName}: "id" ("${id}") must match folder name ("${folderName}")`);
  }
  if (!name) fail(`${folderName}: "name" is required`);
  if (!version) fail(`${folderName}: "version" is required`);
  if (apps[id]) fail(`Duplicate app id "${id}"`);

  const htmlBuffer = fs.readFileSync(htmlPath);
  const sizeBytes = htmlBuffer.byteLength;
  if (sizeBytes <= 0) {
    fail(`${folderName}: index.html is empty`);
  }
  if (sizeBytes > MAX_APP_BYTES) {
    fail(`${folderName}: index.html is ${sizeBytes} bytes, exceeding the ${MAX_APP_BYTES}-byte (200 KB) limit`);
  }

  const sha256 = crypto.createHash('sha256').update(htmlBuffer).digest('hex');

  apps[id] = {
    id,
    name,
    description,
    version,
    category,
    icon,
    file: `apps/${folderName}/index.html`,
    sha256,
    sizeBytes,
    permissions,
  };
}

const catalog = {
  manifestVersion: 1,
  updatedAt: new Date().toISOString(),
  apps,
};

fs.writeFileSync(OUTPUT_FILE, JSON.stringify(catalog, null, 2) + '\n', 'utf8');
console.log(
  `[build-catalog] Wrote ${OUTPUT_FILE} with ${Object.keys(apps).length} app(s).`
);

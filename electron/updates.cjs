// Adapted from DoTwo Teleprompter src/updates.js (5ea4a3c2); manual downloads only.
const https = require('node:https');
const os = require('node:os');
const RELEASES_URL = 'https://api.github.com/repos/dotwobot-dev/dotwo-compress/releases?per_page=30';
const variants = new Set(['modern-arm64', 'modern-x64', 'legacy-x64']);
function parseVersion(value) {
  if (typeof value !== 'string') return null;
  const m = /^v?(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-(beta|rc)\.(0|[1-9]\d*))?$/.exec(value);
  if (!m) return null;
  const parts = [Number(m[1]), Number(m[2]), Number(m[3]), m[4] === 'beta' ? -2 : m[4] === 'rc' ? -1 : 0, Number(m[5] || 0)];
  return parts.every(Number.isSafeInteger) ? parts : null;
}
function compareVersions(left, right) {
  const a = parseVersion(left), b = parseVersion(right);
  if (!a || !b) throw new Error('INVALID_VERSION');
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return Math.sign(a[i] - b[i]);
  return 0;
}
function currentVariant({ platform = process.platform, arch = process.arch, darwinMajor = Number(os.release().split('.')[0]), electronMajor = Number((process.versions.electron || '0').split('.')[0]) } = {}) {
  if (platform !== 'darwin' || !Number.isInteger(darwinMajor) || !Number.isInteger(electronMajor) || electronMajor < 1) return null;
  if (arch === 'arm64') return darwinMajor >= 21 && electronMajor > 26 ? 'modern-arm64' : null;
  if (arch !== 'x64' || darwinMajor < 17) return null;
  if (electronMajor <= 26) return 'legacy-x64';
  return darwinMajor >= 21 ? 'modern-x64' : null;
}
function isApprovedDownload(value) {
  if (typeof value !== 'string') return false;
  try {
    const u = new URL(value);
    if (u.protocol !== 'https:' || u.hostname !== 'github.com' || u.port || u.username || u.password || u.search || u.hash) return false;
    const m = /^\/dotwobot-dev\/dotwo-compress\/releases\/download\/(v[^/]+)\/DoTwo-Compress-([^/]+)-(modern-arm64|modern-x64|legacy-x64)\.dmg$/.exec(u.pathname);
    return !!m && !!parseVersion(m[1]) && m[1] === 'v' + m[2] && value === u.href;
  } catch { return false; }
}
function fetchReleases(get = https.get) {
  return new Promise((resolve, reject) => {
    const request = get(RELEASES_URL, { headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'DoTwo-Compress' }, timeout: 8000 }, response => {
      if (response.statusCode !== 200) { response.resume(); reject(new Error('RELEASE_HTTP_ERROR')); return; }
      let raw = '', bytes = 0;
      response.setEncoding('utf8');
      response.on('data', chunk => { bytes += Buffer.byteLength(chunk); if (bytes > 1024 * 1024) { request.destroy(new Error('RELEASE_BODY_LIMIT')); return; } raw += chunk; });
      response.on('end', () => { try { resolve(JSON.parse(raw)); } catch (e) { reject(e); } });
      response.on('error', reject);
    });
    request.on('timeout', () => request.destroy(new Error('RELEASE_TIMEOUT')));
    request.on('error', reject);
  });
}
async function checkForUpdate({ currentVersion, includePrerelease = false, releases = fetchReleases, variant = currentVariant() }) {
  if (!parseVersion(currentVersion)) return { status: 'error', currentVersion, message: 'Versión instalada no reconocida.' };
  if (!variants.has(variant)) return { status: 'unavailable', currentVersion, message: 'No hay variante compatible para este sistema/runtime.' };
  try {
    const list = await releases();
    if (!Array.isArray(list)) throw new Error('INVALID_RELEASE_LIST');
    const candidates = list.filter(item => {
      const p = parseVersion(item?.tag_name);
      return item && item.draft === false && typeof item.prerelease === 'boolean' && p &&
        item.tag_name.startsWith('v') && item.prerelease === (p[3] < 0) &&
        (includePrerelease === true || !item.prerelease) && compareVersions(item.tag_name, currentVersion) > 0;
    }).sort((a, b) => compareVersions(b.tag_name, a.tag_name));
    for (const release of candidates) {
      const version = release.tag_name.slice(1), filename = `DoTwo-Compress-${version}-${variant}.dmg`;
      const assets = Array.isArray(release.assets) ? release.assets : [];
      const asset = assets.find(a => a && a.name === filename && a.state === 'uploaded' && Number.isSafeInteger(a.size) && a.size > 0 &&
        isApprovedDownload(a.browser_download_url) && new URL(a.browser_download_url).pathname === `/dotwobot-dev/dotwo-compress/releases/download/${release.tag_name}/${filename}`);
      if (asset) return { status: 'available', currentVersion, version, variant, prerelease: release.prerelease, url: asset.browser_download_url };
    }
    return candidates.length ? { status: 'unavailable', currentVersion, message: 'Hay versiones nuevas sin DMG compatible publicado.' } : { status: 'current', currentVersion };
  } catch { return { status: 'error', currentVersion, message: 'No se pudo consultar GitHub. Inténtalo más tarde.' }; }
}
module.exports = { RELEASES_URL, parseVersion, compareVersions, currentVariant, isApprovedDownload, fetchReleases, checkForUpdate };

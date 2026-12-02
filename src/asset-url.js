const CDN_ROOT = 'https://cdn.jsdelivr.net/gh/eunye0ngpark/puyuan-villa@main/public';

// GitHub Pages serves the application bundle. Full-quality public assets use
// the CDN in production; local previews and offline mode use relative paths.
export function assetURL(path) {
  const relative = path.startsWith('./') ? path : `./${path}`;
  if (location.hostname !== 'eunye0ngpark.github.io') return relative;
  return `${CDN_ROOT}/${relative.slice(2)}?v=open-sea`;
}

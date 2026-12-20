'use strict';
// Allow normal HTTP(S) links and root-relative internal links, not scripts or protocol-relative URLs.
function safeLink(value, fallback = '') {
  if (typeof value !== 'string') return fallback;
  const s = value.trim();
  if (!s || /[\u0000-\u0020\u007f\\<>"'`]/.test(s)) return fallback;
  if (s === '#') return '#';
  if (/^\/(?!\/)/.test(s)) return s;
  try {
    const u = new URL(s);
    if (['https:', 'http:'].includes(u.protocol) && !u.username && !u.password) return u.href;
  } catch {}
  return fallback;
}
function safeImage(value) {
  const url = safeLink(value);
  return url === '#' ? '' : url;
}
function cssImage(value) {
  const url = safeImage(value);
  return url ? 'url("' + url.replace(/"/g, '%22') + '")' : 'none';
}
function redirectTarget(value) {
  // Only admin-defined absolute HTTP(S) destinations; no arbitrary query redirect.
  const url = safeLink(value);
  return /^https?:\/\//i.test(url) ? url : '';
}
function validSlug(value) {
  return typeof value === 'string' && /^[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?$/.test(value);
}
module.exports = {safeLink,safeImage,cssImage,redirectTarget,validSlug};

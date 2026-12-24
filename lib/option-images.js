// Photos tied to an option value, e.g. "Ramp Color: Lime Bricks" -> lime photo.
// Stored on each product as optionImages = { "<group name>": { "<value>": "<image url>" } }.

function imageForValues(p, values) {
  const map = p.optionImages || {};
  for (let i = 0; i < (p.groups || []).length; i++) {
    const g = p.groups[i];
    const img = map[g.name] && map[g.name][values[i]];
    if (img) return img;
  }
  return null;
}

// Photo for a chosen variant (falls back to the product's main photo).
function imageForVariant(p, v) {
  if (!v || !v.name) return p.images[0] || '';
  return imageForValues(p, v.name.split(' / ')) || p.images[0] || '';
}

// Drop entries for groups/values that no longer exist.
function cleanOptionImages(groups, map) {
  const out = {};
  for (const g of groups || []) {
    const src = (map || {})[g.name] || {};
    for (const v of g.values) {
      if (typeof src[v] === 'string' && src[v]) {
        out[g.name] = out[g.name] || {};
        out[g.name][v] = src[v];
      }
    }
  }
  return out;
}

module.exports = { imageForValues, imageForVariant, cleanOptionImages };

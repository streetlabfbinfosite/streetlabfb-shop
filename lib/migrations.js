// One-time updates to shop data. Each runs once; its id is saved in db.migrations.

const db = require('./db');

const COLORS = ['red', 'blue', 'lime', 'purple', 'black'];
const cap = (s) => s[0].toUpperCase() + s.slice(1);

const migrations = [
  {
    id: '2026-12-brick-colors',
    // Adds Lime, Purple and Black brick colors to the ramps and parks, and a photo for every color.
    run(data) {
      const plan = [
        { slug: 'sflb-full-park-v1', group: 'Color', label: (c) => `${cap(c)} brick` },
        { slug: '6-stair-with-rail', group: 'Ramp Color', label: (c) => `${cap(c)} Bricks` },
        { slug: 'large-halfpipe', group: 'Ramp Color', label: (c) => `${cap(c)} Bricks` },
        { slug: 'halfpipe', group: 'Ramp Color', label: (c) => `${cap(c)} Bricks` },
        { slug: 'quarter-flat', group: 'Ramp Color', label: (c) => `${cap(c)} Bricks` }
      ];
      for (const step of plan) {
        const p = data.products.find((x) => x.slug === step.slug);
        if (!p) continue;
        const g = (p.groups || []).find((x) => x.name.toLowerCase() === step.group.toLowerCase());
        if (!g) continue;
        p.optionImages = p.optionImages || {};
        const map = (p.optionImages[g.name] = p.optionImages[g.name] || {});
        for (const c of COLORS) {
          let value = g.values.find((v) => v.toLowerCase().includes(c));
          if (!value) { value = step.label(c); g.values.push(value); }
          if (!map[value]) map[value] = `/static/variants/${p.slug}-${c}.webp`;
        }
        p.variants = db.buildVariants(p.groups, p.price, p.variants || []);
        // main photo: the bright red version (only replaces the original Big Cartel photo)
        const red = `/static/variants/${p.slug}-red.webp`;
        if (!p.images.length) p.images = [red];
        else if (/^\/uploads\/|bigcartel\.com/.test(p.images[0])) p.images[0] = red;
      }
    }
  }
];

function runMigrations() {
  const data = db.get();
  data.migrations = data.migrations || [];
  let changed = false;
  for (const m of migrations) {
    if (data.migrations.includes(m.id)) continue;
    try {
      m.run(data);
      data.migrations.push(m.id);
      changed = true;
      console.log('Applied update:', m.id);
    } catch (e) {
      console.error('Update failed:', m.id, e.message);
    }
  }
  if (changed) db.saveNow();
}

module.exports = { runMigrations };

// One-time updates to shop data. Each runs once; its id is saved in db.migrations.

const db = require('./db');

const COLORS = ['red', 'lime', 'purple', 'black'];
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
  },
  {
    id: '2026-12-remove-blue-bricks',
    // Blue bricks are no longer offered on the ramps and parks.
    run(data) {
      const slugs = ['sflb-full-park-v1', '6-stair-with-rail', 'large-halfpipe', 'halfpipe', 'quarter-flat'];
      for (const slug of slugs) {
        const p = data.products.find((x) => x.slug === slug);
        if (!p) continue;
        let changed = false;
        for (const g of p.groups || []) {
          if (!/colou?r/i.test(g.name)) continue;
          const before = g.values.length;
          g.values = g.values.filter((v) => !/blue/i.test(v));
          if (g.values.length !== before) changed = true;
          if (p.optionImages && p.optionImages[g.name]) {
            for (const v of Object.keys(p.optionImages[g.name])) if (/blue/i.test(v)) delete p.optionImages[g.name][v];
          }
        }
        if (changed) p.variants = db.buildVariants(p.groups, p.price, p.variants || []);
      }
    }
  },
  {
    id: '2026-12-main-photo-black',
    // The main photo of each ramp and park is now the black-brick version.
    run(data) {
      const slugs = ['sflb-full-park-v1', '6-stair-with-rail', 'large-halfpipe', 'halfpipe', 'quarter-flat'];
      for (const slug of slugs) {
        const p = data.products.find((x) => x.slug === slug);
        if (!p) continue;
        const black = `/static/variants/${p.slug}-black.webp`;
        p.images = p.images || [];
        // only swap our own color photo or the original Big Cartel photo, never a photo you uploaded later
        if (!p.images.length) p.images = [black];
        else if (/^\/static\/variants\/|bigcartel\.com/.test(p.images[0])) p.images[0] = black;
      }
    }
  },
  {
    id: '2026-12-main-photo-black-all',
    // Owner asked for the black-brick photo as the main photo on every ramp and park,
    // including ones where an older color photo had been uploaded as the main photo.
    run(data) {
      const slugs = ['sflb-full-park-v1', '6-stair-with-rail', 'large-halfpipe', 'halfpipe', 'quarter-flat'];
      for (const slug of slugs) {
        const p = data.products.find((x) => x.slug === slug);
        if (!p) continue;
        const black = `/static/variants/${p.slug}-black.webp`;
        p.images = (p.images || []).filter((u) => u !== black);
        if (p.images.length) p.images[0] = black; else p.images = [black];
      }
    }
  },
  {
    id: '2026-12-main-photo-red',
    // Owner asked for the red-brick photo as the main photo on every ramp and park.
    run(data) {
      const slugs = ['sflb-full-park-v1', '6-stair-with-rail', 'large-halfpipe', 'halfpipe', 'quarter-flat'];
      for (const slug of slugs) {
        const p = data.products.find((x) => x.slug === slug);
        if (!p) continue;
        const red = `/static/variants/${p.slug}-red.webp`;
        p.images = (p.images || []).filter((u) => u !== red);
        if (p.images.length && /^\/static\/variants\//.test(p.images[0])) p.images[0] = red;
        else p.images.unshift(red);
      }
    }
  },
  {
    id: '2026-12-28-all-sold-out',
    // Owner asked to put everything on sold out. Hidden / coming-soon products stay as they are.
    // The previous status is kept in statusBeforeSoldOut so everything can be switched back later.
    run(data) {
      for (const p of data.products) {
        if (p.status === 'active') { p.statusBeforeSoldOut = 'active'; p.status = 'soldout'; }
      }
    }
  },
  {
    id: '2026-12-31-back-in-stock',
    // Owner asked to put everything back in stock: undo the Dec 28 sold-out switch.
    run(data) {
      for (const p of data.products) {
        if (p.statusBeforeSoldOut) {
          if (p.status === 'soldout') p.status = p.statusBeforeSoldOut;
          delete p.statusBeforeSoldOut;
        }
      }
    }
  },
  {
    id: '2026-12-31-all-sold-out-again',
    // Owner asked to put everything on sold out again (same as Dec 28; hidden / coming-soon untouched).
    run(data) {
      for (const p of data.products) {
        if (p.status === 'active') { p.statusBeforeSoldOut = 'active'; p.status = 'soldout'; }
      }
    }
  },
  {
    id: '2027-01-01-back-in-stock',
    // Owner asked to put everything back in stock again: undo the Dec 31 sold-out switch.
    run(data) {
      for (const p of data.products) {
        if (p.statusBeforeSoldOut) {
          if (p.status === 'soldout') p.status = p.statusBeforeSoldOut;
          delete p.statusBeforeSoldOut;
        }
      }
    }
  },
  {
    id: '2027-01-01-us-and-canada',
    // Owner: only the USA and Canada can buy right now. USA shipping $0, Canada $50 per order.
    run(data) {
      const sh = data.settings.shipping || (data.settings.shipping = {});
      sh.mode = 'free';
      sh.countries = ['US', 'CA'];
      sh.countryRates = Object.assign({}, sh.countryRates, { CA: 5000 });
      if (/FREE SHIPPING on every order/i.test(data.settings.announcement || '')) {
        data.settings.announcement = 'FREE SHIPPING in the USA! Canada ships for $50.';
      }
    }
  },
  {
    id: '2027-01-01-all-sold-out',
    // Owner asked to put everything on sold out (hidden / coming-soon untouched; previous status kept).
    run(data) {
      for (const p of data.products) {
        if (p.status === 'active') { p.statusBeforeSoldOut = 'active'; p.status = 'soldout'; }
      }
    }
  },
  {
    id: '2026-12-build-time-one-week',
    // Build time is now around one week on every product description that mentions it.
    run(data) {
      for (const p of data.products) {
        if (typeof p.description !== 'string') continue;
        p.description = p.description.replace(/Build time[^.<!]*\d[^.<!]*days?/gi, 'Build time around one week');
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

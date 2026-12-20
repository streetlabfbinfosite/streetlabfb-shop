// Starting data: every product from streetlabfb.shop, with its original description,
// options and photo. Photos are downloaded into /public/uploads on first start
// (see lib/images.js); until then they load from Big Cartel's image server.

const IMG = 'https://assets.bigcartel.com/product_images/';
const MOUNT = '<p>Recommended to have a dedicated spot, Use the &quot;Double sided mounting foam&quot; Provided with every order! Put the small strips on each corner of the section and setup on a flat surface!</p>';
const BUILT = '<p>Our ramps are constructed using thick durable plastic, has a good feel and build quality.</p>';
const BRICKS = { name: 'Ramp Color', values: ['Red Bricks', 'Blue Bricks'] };

const products = [
  {
    name: 'SFLB Full Park V1', slug: 'sflb-full-park-v1', price: 29900,
    image: IMG + '429403314/IMG_8821-Photoroom.png',
    groups: [{ name: 'Color', values: ['Red brick', 'Blue brick'] }],
    description:
      '<p><strong>SLFB Full Park V1! Comes in 12 sections,</strong></p>' +
      '<p>Quarter x2, Tall quarter X1, Stairs X1, Platform x2, Flat x4, Kicker x2</p>' +
      '<p><strong>Rail</strong> is 100% solid <strong>steel,</strong> sanded and painted black</p>' +
      '<p>Dimensions are <strong>60&quot; L X 20&quot; W</strong> Our ramps are constructed using thick durable plastic, has a good feel and build quality. Very solid.</p>' +
      MOUNT +
      '<p>Comes with a tiny bottle of &quot;grey&quot; caulk, to spread into the seams separating each section for a full one piece look. This is for the people that love perfect detail</p>' +
      '<p><strong>Build time 3-5 days. With 2 day FREE shipping!</strong></p>'
  },
  {
    name: '6 Stair With Handrail', slug: '6-stair-with-rail', price: 7500,
    image: IMG + '429633030/stairssitepic1.png',
    groups: [
      { name: 'Rail Color', values: ['Black', 'Raw'] },
      { name: 'Ramp Type', values: ['Standalone "flush"', 'Section Raised'] },
      BRICKS
    ],
    description:
      '<p><strong>SLFB 6 Stair W/ Rail Section! Comes in 3 sections,</strong></p>' +
      '<p><strong>OPTIONS:</strong> Standalone the stair set can be used alone, Section Raised, means it&#39;s raised 1/2&quot; off the ground to work with OTHER sections</p>' +
      '<p>Raised Flat X2, 6 Stair x1, Metal steel handrail x1</p>' +
      '<p>Dimensions are <strong>30&quot; L X 10&quot; W</strong> Our ramps are constructed using thick durable plastic, has a good feel and build quality.</p>' +
      '<p><strong>RAIL</strong> is made from <strong>100% steel,</strong> very strong, and sanded.</p>' +
      MOUNT +
      '<p><strong>Build time 1-2 days. With 2 day FREE shipping!</strong></p>'
  },
  {
    name: 'Large Halfpipe', slug: 'large-halfpipe', price: 15000,
    image: IMG + '429179289/IMG_8689-Photoroom+_1_.png',
    groups: [BRICKS],
    description:
      '<p><strong>SLFB Large Halfpipe! Comes in 6 sections,</strong></p>' +
      '<p>Quarter x3, Flat x2, Tall Quarter x1!</p>' +
      '<p>Dimensions are <strong>30&quot; L X 20&quot; W</strong> Our ramps are constructed using thick durable plastic, has a good feel and build quality.</p>' +
      MOUNT +
      '<p><strong>Build time 1-4 days. With 2 day FREE shipping!</strong></p>'
  },
  {
    name: 'Flat Kicker Section', slug: 'flat-kicker-section', price: 6500,
    image: IMG + '429179274/IMG_8651-Photoroom.png',
    groups: [BRICKS],
    description:
      '<p><strong>SLFB Flat Kicker Section! Comes in 4 sections,</strong></p>' +
      '<p>Flat piece x2, Kicker curb x1, Kicker curb x1</p>' +
      '<p>Dimensions are <strong>40&quot; L X 10&quot; W</strong> Our ramps are constructed using thick durable plastic, has a good feel and build quality.</p>' +
      MOUNT +
      '<p><strong>Build time 1-4 days. With 2 day FREE shipping!</strong></p>'
  },
  {
    name: 'Halfpipe', slug: 'halfpipe', price: 6500,
    image: IMG + '429179097/IMG_8635-Photoroom.png',
    groups: [BRICKS],
    description:
      '<p><strong>SLFB halfpipe! Comes in 3 sections</strong></p>' +
      '<p>Quarter x2, flat piece x1</p>' +
      '<p>Dimensions are <strong>30&quot; L X 10&quot; W</strong> Our ramps are constructed using thick durable plastic, has a good feel and build quality.</p>' +
      MOUNT +
      '<p><strong>Build time 1-4 days. With 2 day FREE shipping!</strong></p>'
  },
  {
    name: 'Tall Quarter Flat', slug: 'tall-quarter-flat', price: 5500,
    image: IMG + '429179241/IMG_8647-Photoroom+_1_.png',
    groups: [BRICKS],
    description:
      '<p><strong>SLFB Tall Quarter flat! Comes in 2 sections</strong></p>' +
      '<p>Tall Quarter x1, flat piece x1</p>' +
      '<p>Dimensions are <strong>20&quot; L X 10&quot; W</strong> Our ramps are constructed using thick durable plastic, has a good feel and build quality.</p>' +
      MOUNT +
      '<p><strong>Build time 1-4 days. With 2 day FREE shipping!</strong></p>'
  },
  {
    name: 'Quarter Kicker Section', slug: 'quarter-kicker-section', price: 7000,
    image: IMG + '429179178/IMG_8641-Photoroom.png',
    groups: [BRICKS],
    description:
      '<p><strong>SLFB Quarter kicker section! Comes in 3 sections</strong></p>' +
      '<p>Quarter x1, flat piece x1, kicker curb x1</p>' +
      '<p>Dimensions are <strong>30&quot; L X 10&quot; W</strong> Our ramps are constructed using thick durable plastic, has a good feel and build quality.</p>' +
      MOUNT +
      '<p><strong>Build time 1-4 days. With 2 day FREE shipping!</strong></p>'
  },
  {
    name: 'Quarter Flat', slug: 'quarter-flat', price: 4000,
    image: IMG + '429179166/IMG_8636-Photoroom.png',
    groups: [BRICKS],
    description:
      '<p><strong>SLFB Quarter flat! Comes in 2 sections</strong></p>' +
      '<p>Quarter x1, flat piece x1</p>' +
      '<p>Dimensions are <strong>20&quot; L X 10&quot; W</strong> Our ramps are constructed using thick durable plastic, has a good feel and build quality.</p>' +
      MOUNT +
      '<p><strong>Build time 1-4 days. With 2 day FREE shipping!</strong></p>'
  },
  {
    name: 'SLFB Park Barrier', slug: 'slfb-park-barrier', price: 1000,
    image: IMG + '429646836/IMG_8982-Photoroom.png',
    groups: [],
    description:
      '<p><strong>SLFB Park Barrier!</strong></p>' +
      '<p>Park Barrier x1</p>' +
      '<p>Dimensions are <strong>6.4&quot; L</strong> Our ramps are constructed using thick durable plastic, has a good feel and build quality.</p>' +
      MOUNT +
      '<p><strong>Build time 1-2 days. With 2 day FREE shipping!</strong></p>'
  },
  {
    name: 'DIY handrail', slug: 'diy-handrail', price: 2200,
    image: IMG + '429633615/IMG_8953-Photoroom.png',
    groups: [{ name: 'Rail Color', values: ['Black', 'Raw'] }],
    description:
      '<p><strong>SLFB DIY Handrail!</strong></p>' +
      '<p>Steel handrail x1</p>' +
      '<p>Dimensions are about <strong>11.85&quot; Long</strong></p>' +
      '<p><strong>RAIL</strong> is made from <strong>100% steel,</strong> very strong, and sanded.</p>' +
      '<p>Use with any spot you want DIY it into your own park or stairset have fun!</p>' +
      '<p><strong>2 day FREE shipping!</strong></p>'
  },
  {
    name: 'Park Table', slug: 'park-table', price: 15000,
    image: IMG + '7380f567-3fc9-474f-91bf-fd9a171af5bb/park-table.png',
    groups: [],
    description:
      '<p><strong>Official park table</strong></p>' +
      '<p>Dimensions are 60” x 23” perfect for the full SLFB park. Mount the park fully into place for a 100% dedicated spot.</p>' +
      '<p>Brand is <strong>VIVO</strong> it’s a self adjusting electronic table so you can get a perfect height!</p>' +
      '<p>Purchased and shipped via Amazon, for the exact price on there. Or purchase through Amazon yourself</p>' +
      '<p><a href="https://a.co/d/0h1ocs0w" rel="noopener noreferrer" target="_blank">White table top</a></p>' +
      '<p><a href="https://a.co/d/031y5Nmm" rel="noopener noreferrer" target="_blank">Black VIVO rising table</a></p>'
  }
];

const LOGO = 'https://assets.bigcartel.com/theme_images/165135570/ChatGPT+Image+Aug+7_+2026_+07_27_48+AM.png';

module.exports = { products, LOGO };
// Unused helper text kept for reference when writing new listings.
module.exports.snippets = { MOUNT, BUILT };

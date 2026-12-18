// Generates public/og.jpg (1200x630): reference glow, hero portrait and title. Run: node scripts/make-og.mjs
import sharp from 'sharp';

const W = 1200;
const H = 630;
const art = await sharp('src/assets/style.png')
  .resize(W, H, { fit: 'cover', position: 'centre' })
  .modulate({ brightness: 1.15 })
  .toBuffer();

const size = 420;
const portrait = await sharp('src/assets/me1.jpg')
  .resize(size, size, { fit: 'cover', position: 'top' })
  .composite([
    {
      input: Buffer.from(`<svg width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="28" ry="28"/></svg>`),
      blend: 'dest-in',
    },
  ])
  .png()
  .toBuffer();

const text = Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
  <style>
    .k{font:700 28px Arial,Helvetica,sans-serif;fill:#95DAEE;letter-spacing:1px}
    .t{font:700 52px Arial,Helvetica,sans-serif;fill:#F5FAFC}
    .s{font:400 28px Arial,Helvetica,sans-serif;fill:#C1D0D6}
  </style>
  <text x="72" y="190" class="k">SERGE</text>
  <text x="72" y="270" class="t">Workflow Automation</text>
  <text x="72" y="342" class="t">and Custom AI Agents</text>
  <text x="72" y="430" class="s">Start with one task. Book an</text>
  <text x="72" y="470" class="s">initial consultation.</text>
</svg>`);

await sharp(art)
  .composite([
    { input: portrait, left: W - size - 72, top: Math.round((H - size) / 2) },
    { input: text, left: 0, top: 0 },
  ])
  .jpeg({ quality: 86, mozjpeg: true })
  .toFile('public/og.jpg');
const meta = await sharp('public/og.jpg').metadata();
console.log(`public/og.jpg ${meta.width}x${meta.height}`);

// Run once: npm install && node generate.js
import sharp from "sharp";

const SIZES = [16, 48, 128];

const REFRESH_PATH =
  "M17.65 6.35C16.2 4.9 14.21 4 12 4c-4.42 0-7.99 3.58-7.99 " +
  "8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08c-.82 2.33-3.04 " +
  "4-5.65 4-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 " +
  "1.78L13 11h7V4l-2.35 2.35z";

function makeSVG(size) {
  const rx = Math.round(size * 0.21);
  const scale = (size * 0.66) / 24;
  const offset = (size - 24 * scale) / 2;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <defs>
    <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#6c63ff"/>
      <stop offset="100%" stop-color="#3d4fc8"/>
    </linearGradient>
    <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur in="SourceAlpha" stdDeviation="${size * 0.03}"/>
      <feOffset dx="0" dy="${size * 0.02}"/>
      <feComposite in2="SourceGraphic"/>
      <feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>
  <rect width="${size}" height="${size}" rx="${rx}" fill="url(#g)"/>
  <rect width="${size * 0.7}" height="${size * 0.5}" rx="${rx}" fill="white" opacity="0.07"/>
  <g transform="translate(${offset.toFixed(2)}, ${offset.toFixed(2)}) scale(${scale.toFixed(4)})"
     filter="url(#glow)">
    <path d="${REFRESH_PATH}" fill="rgba(255,255,255,0.96)"/>
  </g>
</svg>`;
}

for (const size of SIZES) {
  const svg = makeSVG(size);
  await sharp(Buffer.from(svg)).png().toFile(`icon${size}.png`);
  console.log(`Generated icon${size}.png (${size}×${size})`);
}

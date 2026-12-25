// Writes assets/banner.svg and assets/banner-dark.svg for the profile README.
// Run: node scripts/banner.mjs

import { writeFileSync } from "node:fs";

const THEMES = {
  light: { bg: "#fffdf8", line: "#e8e1d0", text: "#111111", muted: "#5b5648", tag: "#9a7400", shades: ["#f3ecd9", "#f6dc7a", "#f2c83a", "#d4a000"] },
  dark: { bg: "#0d1117", line: "#30363d", text: "#f0f3f6", muted: "#9da7b3", tag: "#ffd60a", shades: ["#1a2029", "#5c4c12", "#a8860c", "#ffd60a"] },
};

// A small contribution-style grid. Fixed seed so both themes get the same picture.
function grid(t) {
  let seed = 7;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  const cols = 22;
  const rows = 7;
  const size = 17;
  const gap = 5;
  const x0 = 1240 - cols * (size + gap);
  const y0 = 150 - (rows * (size + gap)) / 2;
  let out = "";
  for (let c = 0; c < cols; c++) {
    // Later weeks are busier, the way this year went.
    const weight = 0.15 + (c / cols) * 0.85;
    for (let r = 0; r < rows; r++) {
      const v = rnd() * weight;
      const level = v > 0.62 ? 3 : v > 0.42 ? 2 : v > 0.22 ? 1 : 0;
      out += `<rect x="${x0 + c * (size + gap)}" y="${y0 + r * (size + gap)}" width="${size}" height="${size}" rx="3" fill="${t.shades[level]}"/>`;
    }
  }
  return out;
}

function banner(t) {
  const font = "'Segoe UI', Ubuntu, 'Helvetica Neue', Arial, sans-serif";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="300" viewBox="0 0 1280 300" role="img" aria-label="edixbykv. Full Stack Developer. C# and .NET, React, Angular and Next.js, Node.js. Building apps for Indian users and businesses on kvai.in.">
<rect width="1280" height="300" fill="${t.bg}"/>
<rect x="0.5" y="0.5" width="1279" height="299" fill="none" stroke="${t.line}"/>
<g font-family="${font}">
<text x="64" y="86" font-size="20" font-weight="700" fill="${t.tag}" letter-spacing="3">EDIXBYKV</text>
<text x="62" y="152" font-size="58" font-weight="800" fill="${t.text}" letter-spacing="-1.5">Full Stack Developer</text>
<text x="64" y="196" font-size="22" fill="${t.muted}">C# and .NET. React, Angular and Next.js. Node.js.</text>
<text x="64" y="236" font-size="22" fill="${t.muted}">Building apps for Indian users and businesses on <tspan fill="${t.text}" font-weight="700">kvai.in</tspan>.</text>
</g>
${grid(t)}
</svg>
`;
}

writeFileSync(new URL("../assets/banner.svg", import.meta.url), banner(THEMES.light));
writeFileSync(new URL("../assets/banner-dark.svg", import.meta.url), banner(THEMES.dark));
console.log("banner written");

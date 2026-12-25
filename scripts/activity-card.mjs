// Builds the "Contributions In <year>" card for the profile README.
// Reads the public contribution calendar (private work is counted when the profile
// setting "Private contributions" is on) and writes a light and a dark SVG.
//
// Run: GITHUB_TOKEN=... node scripts/activity-card.mjs [outDir]

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const LOGIN = "edixbykv";
const OUT = process.argv[2] || "dist";
const TOKEN = process.env.GITHUB_TOKEN;
if (!TOKEN) throw new Error("GITHUB_TOKEN is not set");

// Dates are worked out in India time so the card agrees with the day it is here.
// CARD_NOW (an ISO date and time) is only for trying the card on another day.
const now = process.env.CARD_NOW ? new Date(process.env.CARD_NOW) : new Date();
const istNow = new Date(now.getTime() + 5.5 * 3600 * 1000);
const year = istNow.getUTCFullYear();
const today = istNow.toISOString().slice(0, 10);

const query = `query($login: String!, $from: DateTime!, $to: DateTime!, $lastFrom: DateTime!, $lastTo: DateTime!) {
  user(login: $login) {
    contributionsCollection(from: $from, to: $to) {
      contributionCalendar { totalContributions weeks { contributionDays { date contributionCount } } }
    }
    lastYear: contributionsCollection(from: $lastFrom, to: $lastTo) {
      contributionCalendar { totalContributions }
    }
  }
}`;

const res = await fetch("https://api.github.com/graphql", {
  method: "POST",
  headers: { Authorization: `bearer ${TOKEN}`, "Content-Type": "application/json", "User-Agent": "profile-card" },
  body: JSON.stringify({
    query,
    variables: {
      login: LOGIN,
      from: `${year}-01-01T00:00:00Z`,
      to: now.toISOString(),
      lastFrom: `${year - 1}-01-01T00:00:00Z`,
      lastTo: `${year - 1}-12-31T23:59:59Z`,
    },
  }),
});
const json = await res.json();
if (!res.ok || json.errors) throw new Error(`GitHub said: ${JSON.stringify(json.errors || json)}`);

const cal = json.data.user.contributionsCollection.contributionCalendar;
const days = cal.weeks
  .flatMap((w) => w.contributionDays)
  .filter((d) => d.date.startsWith(String(year)) && d.date <= today)
  .sort((a, b) => a.date.localeCompare(b.date));

const total = cal.totalContributions;
// Early in a new year the card would show a small number, so the year before stays on it
// until this year has passed it.
const lastTotal = json.data.user.lastYear.contributionCalendar.totalContributions;
const showLast = lastTotal > total;
const months = Array(12).fill(0);
for (const d of days) months[Number(d.date.slice(5, 7)) - 1] += d.contributionCount;

let longest = 0;
let run = 0;
for (const d of days) {
  run = d.contributionCount > 0 ? run + 1 : 0;
  longest = Math.max(longest, run);
}
// The current streak may end yesterday: today is not over yet.
let current = 0;
let i = days.length - 1;
if (i >= 0 && days[i].contributionCount === 0) i--;
for (; i >= 0 && days[i].contributionCount > 0; i--) current++;

const best = days.reduce((a, b) => (b.contributionCount > a.contributionCount ? b : a), { date: "", contributionCount: 0 });
const activeDays = days.filter((d) => d.contributionCount > 0).length;

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const num = (n) => n.toLocaleString("en-IN");
const nice = (iso) => `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]}`;
const dayWord = (n) => (n === 1 ? "Day" : "Days");

const THEMES = {
  light: { bg: "#ffffff", line: "#d0d7de", text: "#1f2328", muted: "#59636e", bar: "#d4a000", empty: "#eef1f4", accent: "#9a7400" },
  dark: { bg: "#0d1117", line: "#30363d", text: "#e6edf3", muted: "#8b949e", bar: "#ffd60a", empty: "#161b22", accent: "#ffd60a" },
};

function card(t) {
  const W = 840;
  const H = 250;
  const font = "'Segoe UI', Ubuntu, 'Helvetica Neue', Arial, sans-serif";

  // Month bars on the right.
  const chartX = 400;
  const chartW = 410;
  const baseY = 196;
  const maxH = 120;
  const slot = chartW / 12;
  const barW = slot - 10;
  const top = Math.max(...months, 1);
  const thisMonth = Number(today.slice(5, 7)) - 1;
  const bars = months
    .map((v, m) => {
      const x = chartX + m * slot + 5;
      const h = v > 0 ? Math.max(3, Math.round((v / top) * maxH)) : 3;
      const fill = v > 0 ? t.bar : t.empty;
      const future = m > thisMonth;
      const label = v > 0 ? `<text x="${x + barW / 2}" y="${baseY - h - 7}" text-anchor="middle" font-size="11" fill="${t.muted}">${num(v)}</text>` : "";
      return `<rect x="${x}" y="${baseY - h}" width="${barW}" height="${h}" fill="${fill}" opacity="${future ? 0.5 : 1}"/>${label}<text x="${x + barW / 2}" y="${baseY + 18}" text-anchor="middle" font-size="11" fill="${m === thisMonth ? t.text : t.muted}" font-weight="${m === thisMonth ? 700 : 400}">${MONTHS[m]}</text>`;
    })
    .join("");

  const stat = (x, label, value) =>
    `<text x="${x}" y="182" font-size="12" fill="${t.muted}">${label}</text><text x="${x}" y="206" font-size="20" font-weight="700" fill="${t.text}">${value}</text>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${num(total)} contributions in ${year}">
<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" fill="${t.bg}" stroke="${t.line}"/>
<g font-family="${font}">
<rect x="30" y="30" width="4" height="16" fill="${t.accent}"/>
<text x="42" y="43" font-size="14" font-weight="600" fill="${t.muted}">Contributions In ${year}</text>
<text x="28" y="112" font-size="58" font-weight="800" fill="${t.text}" letter-spacing="-1">${num(total)}</text>
<text x="32" y="140" font-size="13" fill="${t.muted}">on ${activeDays} active ${dayWord(activeDays).toLowerCase()} so far${showLast ? `, ${num(lastTotal)} in ${year - 1}` : ""}</text>
${stat(32, "Current Streak", `${current} ${dayWord(current)}`)}
${stat(152, "Longest Streak", `${longest} ${dayWord(longest)}`)}
${stat(272, "Best Day", best.contributionCount ? `${best.contributionCount}` : "0")}
${best.contributionCount ? `<text x="272" y="226" font-size="11" fill="${t.muted}">${nice(best.date)}</text>` : ""}
<line x1="372" y1="40" x2="372" y2="216" stroke="${t.line}"/>
${bars}
<text x="${W - 30}" y="43" text-anchor="end" font-size="11" fill="${t.muted}">Updated ${nice(today)} ${year}</text>
</g>
</svg>
`;
}

mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, "activity.svg"), card(THEMES.light));
writeFileSync(join(OUT, "activity-dark.svg"), card(THEMES.dark));
console.log(`last year ${lastTotal}, total ${total}, current ${current}, longest ${longest}, best ${best.contributionCount} on ${best.date}`);

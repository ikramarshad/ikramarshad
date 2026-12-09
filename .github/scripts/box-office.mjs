// Builds assets/box-office.svg: profile stats drawn as cinema ticket stubs.
// Runs in GitHub Actions (see .github/workflows/box-office.yml). No dependencies.
import { writeFileSync } from 'node:fs';

const login = process.env.PROFILE_LOGIN;
const token = process.env.GITHUB_TOKEN;

async function gql(query, variables) {
  const r = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: `bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  });
  const j = await r.json();
  if (j.errors) throw new Error(JSON.stringify(j.errors));
  return j.data;
}

const d = await gql(`query($login:String!){ user(login:$login){
  createdAt
  followers{ totalCount }
  repositories(first:100, ownerAffiliations:OWNER, privacy:PUBLIC, isFork:false){
    totalCount nodes{ stargazerCount }
  }
  contributionsCollection{ contributionCalendar{ totalContributions } }
}}`, { login });

const u = d.user;
const stars = u.repositories.nodes.reduce((s, n) => s + n.stargazerCount, 0);
const stats = [
  ['RELEASES', u.repositories.totalCount, 'public projects'],
  ['SCENES SHOT', u.contributionsCollection.contributionCalendar.totalContributions, 'contributions this year'],
  ['STARS', stars, 'from the audience'],
  ['FANS', u.followers.totalCount, 'followers'],
];
const since = new Date(u.createdAt).getFullYear();
const today = new Date().toISOString().slice(0, 10);

const W = 900, H = 150, gap = 14, tw = (W - gap * 3) / 4;
const tickets = stats.map(([label, value, note], i) => {
  const x = i * (tw + gap);
  const colors = ['#e5484d', '#3e63dd', '#8e4ec6', '#f76b15'];
  return `<g transform="translate(${x},10)"><g class="t" style="animation-delay:${i * 0.15}s">
  <path d="M0 8 a8 8 0 0 1 8 -8 H${tw - 8} a8 8 0 0 1 8 8 V52 a12 12 0 0 0 0 24 V122 a8 8 0 0 1 -8 8 H8 a8 8 0 0 1 -8 -8 V76 a12 12 0 0 0 0 -24 Z" fill="#fff8ec"/>
  <rect x="0" y="0" width="10" height="130" fill="${colors[i]}" clip-path="url(#c${i})"/>
  <clipPath id="c${i}"><path d="M0 8 a8 8 0 0 1 8 -8 H10 V130 H8 a8 8 0 0 1 -8 -8 Z"/></clipPath>
  <text x="24" y="28" font-size="11" letter-spacing="2.5" fill="#6b5f55" font-family="'Segoe UI',Helvetica,Arial,sans-serif">${label}</text>
  <text x="24" y="78" font-size="40" fill="#141414" font-family="Impact,'Arial Black','Helvetica Neue',sans-serif">${value.toLocaleString('en-US')}</text>
  <text x="24" y="100" font-size="12" fill="#6b5f55" font-family="'Segoe UI',Helvetica,Arial,sans-serif">${note}</text>
  <line x1="24" y1="110" x2="${tw - 20}" y2="110" stroke="#d9cbb3" stroke-dasharray="4 4"/>
  <text x="24" y="123" font-size="9" letter-spacing="1" fill="#a2958a" font-family="Consolas,monospace">ADMIT ONE · No. ${String(i + 1).padStart(3, '0')}</text>
</g></g>`;
}).join('\n');

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H + 20}" viewBox="0 0 ${W} ${H + 20}" role="img" aria-label="${stats.map(s => `${s[1]} ${s[2]}`).join(', ')}">
<style>.t{opacity:0;animation:in .6s ease-out forwards}@keyframes in{from{opacity:0;transform:translateY(14px)}to{opacity:1}}</style>
${tickets}
<text x="${W}" y="${H + 16}" text-anchor="end" font-size="10" fill="#7d8590" font-family="Consolas,monospace">box office since ${since} · updated ${today}</text>
</svg>`;
writeFileSync('assets/box-office.svg', svg);
console.log('box-office.svg written', stats);

// Thử hiệu ứng nhìn xuyên cơ thể (não + mạch máu) + phụ đề. Chạy: node hieu-ung-xuyen-thau.js
const { chromium } = require('playwright');
const { spawn } = require('child_process');

const FPS = 30, GIAY = 8;
const kep = (v) => Math.max(0, Math.min(1, v));
const muot = (t, a, b) => { const x = kep((t - a) / (b - a)); return x * x * (3 - 2 * x); };
const pha = (a, b, k) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');

const VIEN = '#8fd0ff', THAN = '#14315c';
const net = (d, mau, w, them = '') => `<path d="${d}" fill="none" stroke="${mau}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${them}/>`;
const chamMau = (d, t, w) => net(d, '#ffc2b8', w, `stroke-dasharray="0 46" stroke-dashoffset="${-t * 110}"`);

function nguoi(t, nao, chan) {
  const bung = 'M0 -20 L5 -380', cang = 'M0 -385 L8 -200 L0 -25 L0 0 L5 180 L0 385';
  const chanD = 'M0 0 L8 200 L0 400 L62 405';
  const mauDau = pha('#5e1f2e', '#f0453f', nao);
  const coChan = (inner) => `<g transform="rotate(${-28 * chan})">${inner}</g>`;
  // viền sáng trước, phần thân sau, để các khối liền nhau
  const hinh = (mau, them) =>
      `<path d="M-95 -545 C-190 -520 -175 -390 -125 -335 C-130 -420 -90 -445 -60 -455 z" fill="${mau}" stroke="${mau}" stroke-width="${them}"/>`
    + `<circle cx="0" cy="-520" r="${95 + them / 2}" fill="${mau}"/>`
    + `<path d="M85 -530 q50 25 2 45 z" fill="${mau}" stroke="${mau}" stroke-width="${them}" stroke-linejoin="round"/>`
    + net('M0 -450 L0 -380', mau, 60 + them) + net('M5 -360 L0 -20', mau, 150 + them)
    + coChan(net(chanD, mau, 80 + them));
  let g = hinh(VIEN, 14) + hinh(THAN, 0);
  for (let i = 0; i < 6; i++) g += net(`M-48 ${-345 + i * 32} q45 -6 100 20`, '#5f86b8', 6);
  g += net('M-35 -350 L-45 -40', '#5f86b8', 12);
  // mạch máu: thân và chân
  g += coChan(net('M0 385 L5 180 L0 0', '#f0453f', 30) + chamMau('M0 385 L5 180 L0 0', t, 11));
  g += net(bung, '#f0453f', 30) + chamMau(bung, t, 11);
  g += net('M5 -380 L-5 -440 L0 -505', mauDau, 22) + (nao > 0.05 ? `<g opacity="${nao}">${chamMau('M5 -380 L-5 -440 L0 -505', t, 9)}</g>` : '');
  // tim đập
  const nhip = 1 + 0.12 * Math.max(0, Math.sin(t * 8));
  g += `<g transform="translate(12 -285) scale(${nhip})"><path d="M0 28 C-55 -8 -28 -50 0 -20 C28 -50 55 -8 0 28 z" fill="#f0453f" stroke="#ffb3aa" stroke-width="5"/></g>`;
  // não
  const mauNao = pha('#8f97a8', '#f29aa0', nao);
  g += `<g transform="translate(-4 -543)"><path d="M-60 0 C-75 -35 -35 -55 -12 -42 C10 -62 48 -45 48 -28 C78 -18 68 28 40 28 C28 48 -10 40 -18 32 C-45 45 -68 25 -60 0 z" fill="${mauNao}" stroke="#7a3b4a" stroke-width="6"/>${net('M-38 -12 q22 -18 30 6 t34 -8 M-30 20 q18 -14 34 -2 M14 -36 q-8 20 16 26', '#7a3b4a', 5)}</g>`;
  // tay
  g += net('M-12 -365 L-35 -190 L-5 -40', VIEN, 52, 'opacity=".45"') + net('M-12 -365 L-35 -190 L-5 -40', '#2a4d80', 40, 'opacity=".7"');
  return g;
}

function nen() {
  let g = '<rect width="1080" height="1920" fill="#f3e9d2"/>';
  for (let x = 0; x <= 1080; x += 72) g += net(`M${x} 0 V1270`, '#e6d8ba', 3);
  for (let y = 0; y <= 1270; y += 72) g += net(`M0 ${y} H1080`, '#e6d8ba', 3);
  g += '<rect x="680" y="160" width="330" height="390" rx="18" fill="#bfe6f2" stroke="#fff" stroke-width="22"/>'
    + '<circle cx="770" cy="520" r="90" fill="#67b56b"/><circle cx="910" cy="490" r="120" fill="#4f9e5c"/>'
    + net('M845 160 V550', '#fff', 16) + '<rect x="0" y="1270" width="1080" height="650" fill="#c2673a"/>';
  for (let h = 0; h < 6; h++) for (let c = 0; c < 8; c++) if ((h + c) % 2) g += `<rect x="${c * 135}" y="${1270 + h * 120}" width="135" height="120" fill="#b05a31"/>`;
  return g;
}

const PHU_DE = [[0, 'Khi bị ngất,'], [1.1, 'máu lên não'], [2.1, 'bị thiếu.'], [3.0, 'Hãy đặt'], [3.8, 'nằm ngửa,'], [4.7, 'nâng cao chân'], [6.0, 'để máu'], [6.8, 'về não.']];

function khung(t) {
  const nga = muot(t, 2.6, 3.9), chan = muot(t, 4.5, 5.6);
  const nao = t < 2.6 ? 1 - muot(t, 0.5, 2.2) : muot(t, 5.3, 7.0);
  const lac = t < 2.6 ? Math.sin(t * 5) * 4 * muot(t, 0.6, 2.4) : 0;
  const x = 540 + 80 * nga, y = 880 + 350 * nga, goc = -90 * nga + lac, s = 0.95 - 0.1 * nga;
  const [bd, chu] = PHU_DE.filter((p) => p[0] <= t).pop();
  const no = 0.8 + 0.2 * muot(t, bd, bd + 0.15);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920">${nen()}`
    + `<g transform="translate(${x} ${y}) rotate(${goc}) scale(${s})">${nguoi(t, nao, chan)}</g>`
    + `<g transform="translate(540 1590) scale(${no})"><text text-anchor="middle" font-family="Inter, DejaVu Sans" font-weight="900" font-size="112" fill="#fff" stroke="#111" stroke-width="20" stroke-linejoin="round" paint-order="stroke">${chu}</text></g></svg>`;
}

(async () => {
  const br = await chromium.launch();
  const p = await br.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.setContent('<style>body{margin:0}svg{display:block}</style>');
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-movflags', '+faststart', 'thu-hieu-ung-ngat.mp4'], { stdio: ['pipe', 'inherit', 'inherit'] });
  const XEM = { 15: 'a', 180: 'b' };
  const fs = require('fs');
  for (let i = 0; i < FPS * GIAY; i++) {
    await p.evaluate((s) => { document.body.innerHTML = s; }, khung(i / FPS));
    const anh = await p.screenshot();
    if (XEM[i] && process.argv[2]) fs.writeFileSync(`${process.argv[2]}/${XEM[i]}.png`, anh);
    if (!ff.stdin.write(anh)) await new Promise((r) => ff.stdin.once('drain', r));
  }
  ff.stdin.end();
  await new Promise((r) => ff.on('close', r));
  await br.close();
})();

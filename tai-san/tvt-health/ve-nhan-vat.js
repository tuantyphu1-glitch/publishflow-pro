// Vẽ ảnh mẫu nhân vật TVT Health (SVG -> PNG). Chạy: node ve-nhan-vat.js
const fs = require('fs');
const { chromium } = require('playwright');

const NET = '#22303c', DA = '#f6c9a0', HONG = '#ee8f86';
const duong = (d, mau, w) => `<path d="${d}" fill="none" stroke="${NET}" stroke-width="${w + 14}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${mau}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const khoi = (d, mau) => `<path d="${d}" fill="${mau}" stroke="${NET}" stroke-width="7" stroke-linejoin="round"/>`;
const tron = (x, y, r, mau) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${mau}" stroke="${NET}" stroke-width="7"/>`;
const net = (d, w = 8) => `<path d="${d}" fill="none" stroke="${NET}" stroke-width="${w}" stroke-linecap="round"/>`;

function mat(cx, cam) {
  const mo = (x) => `<ellipse cx="${x}" cy="8" rx="13" ry="18" fill="${NET}"/><circle cx="${x + 4}" cy="1" r="5" fill="#fff"/>`;
  if (cam === 'vui') return net('M-70 12 q22 -28 44 0') + net('M26 12 q22 -28 44 0')
    + khoi('M-38 52 q38 66 76 0 z', '#7c2d3a') + net('M-62 -38 q20 -12 40 -4', 9) + net('M22 -42 q20 -8 40 4', 9);
  if (cam === 'ngacnhien') return mo(-48) + mo(48) + `<ellipse cx="0" cy="72" rx="20" ry="27" fill="#7c2d3a" stroke="${NET}" stroke-width="7"/>`
    + net('M-70 -48 q22 -20 44 -4', 9) + net('M26 -52 q22 -16 44 4', 9);
  if (cam === 'lolang') return mo(-48) + mo(48) + net('M-30 76 q15 -18 30 -6 t30 -4') + net('M-70 -30 L-28 -46', 9) + net('M28 -46 L70 -30', 9)
    + khoi('M100 -50 q22 32 0 42 q-22 -10 0 -42 z', '#8fd3f4');
  return mo(-48) + mo(48) + net('M-32 56 q32 30 64 0') + net('M-70 -34 q22 -16 44 -4', 9) + net('M26 -38 q22 -12 44 4', 9);
}

function dau(gioi, cam) {
  const toc = '#2b2230';
  const sau = gioi === 'nu'
    ? khoi('M105 -95 C230 -90 215 60 175 130 C170 70 130 40 110 10 z', toc)
      + khoi('M-163 30 C-200 -230 200 -230 163 30 C170 90 140 130 105 140 L-105 140 C-140 130 -170 90 -163 30 z', toc)
    : '';
  const tai = tron(-146, 15, 26, DA) + tron(146, 15, 26, DA);
  const truoc = gioi === 'nu'
    ? khoi('M-150 -5 C-175 -190 160 -200 152 -5 C120 -40 105 -70 95 -100 C40 -45 -60 -35 -105 -55 C-120 -35 -135 -20 -150 -5 z', toc)
      + `<rect x="96" y="-128" width="46" height="26" rx="12" fill="#ff6f61" stroke="${NET}" stroke-width="6" transform="rotate(35 119 -115)"/>`
    : khoi('M-148 -5 C-185 -150 -80 -200 10 -178 C60 -210 130 -170 125 -140 C165 -120 160 -50 148 -5 C128 -50 120 -75 105 -90 C40 -70 -20 -90 -50 -118 C-70 -80 -110 -65 -130 -60 z', toc);
  const kinh = gioi === 'nam'
    ? `<g fill="none" stroke="#3b6ea8" stroke-width="7"><rect x="-84" y="-22" width="72" height="62" rx="24"/><rect x="12" y="-22" width="72" height="62" rx="24"/><path d="M-12 -2 q12 -10 24 0"/></g>` : '';
  const ma = `<ellipse cx="-92" cy="55" rx="24" ry="14" fill="${HONG}" opacity=".75"/><ellipse cx="92" cy="55" rx="24" ry="14" fill="${HONG}" opacity=".75"/>`;
  const mi = gioi === 'nu' ? net('M-62 -2 l-17 -9', 6) + net('M62 -2 l17 -9', 6) : '';
  return sau + tai + tron(0, 0, 150, DA) + ma + mat(0, cam) + mi + kinh + truoc;
}

const ban = (x, y) => tron(x, y, 27, DA);
const giay = (x, mau) => khoi(`M${x - 48} 0 C${x - 52} -55 ${x + 52} -55 ${x + 48} 0 z`, mau);

function nam() {
  return duong('M-42 -440 L-50 -240 L-55 -40', '#3d4b66', 50) + duong('M42 -440 L50 -240 L55 -40', '#3d4b66', 50)
    + giay(-62, '#7a4a32') + giay(62, '#7a4a32')
    + duong('M0 -770 L0 -715', DA, 34)
    + khoi('M-82 -730 Q0 -758 82 -730 L70 -550 L104 -330 Q0 -310 -104 -330 L-70 -550 z', '#ffffff')
    + khoi('M-40 -742 L40 -742 L11 -520 L-11 -520 z', '#1fa59a')
    + net('M0 -520 L0 -318', 6) + net('M-76 -430 h40', 6) + net('M36 -430 h40', 6)
    + net('M-40 -740 C-56 -660 -46 -615 -30 -612', 9) + net('M40 -740 C58 -680 55 -655 48 -630', 9)
    + tron(-28, -603, 16, '#b9c6cf') + tron(47, -616, 9, '#b9c6cf')
    + duong('M-76 -705 L-122 -575 L-130 -440', '#ffffff', 36) + ban(-131, -418)
    + duong('M76 -705 L145 -605 L165 -720', '#ffffff', 36)
    + duong('M167 -745 L169 -800', DA, 15) + ban(166, -743);
}

function nu() {
  return duong('M-36 -440 L-44 -240 L-50 -40', '#35507a', 42) + duong('M36 -440 L44 -240 L50 -40', '#35507a', 42)
    + giay(-57, '#ffffff') + giay(57, '#ffffff')
    + duong('M0 -770 L0 -715', DA, 30)
    + khoi('M-70 -728 Q0 -756 70 -728 L50 -560 L80 -405 Q0 -385 -80 -405 L-50 -560 z', '#ff7f6e')
    + net('M-30 -740 Q0 -705 30 -740', 8)
    + `<path d="M0 -620 C-42 -648 -22 -684 0 -658 C22 -684 42 -648 0 -620 z" fill="#fff"/>`
    + duong('M-66 -704 L-125 -590 L-70 -515', '#ff7f6e', 30)
    + duong('M66 -704 L128 -600 L162 -680', '#ff7f6e', 30)
    // táo
    + `<g transform="translate(35 -265)">`
    + khoi('M140 -490 C175 -508 195 -470 176 -442 C164 -423 154 -437 143 -435 C132 -437 122 -423 110 -442 C92 -470 110 -508 140 -490 z', '#e5484d')
    + net('M143 -490 q0 -15 8 -23', 7) + khoi('M150 -501 q18 -16 32 -3 q-16 15 -32 3 z', '#5cb85c') + `</g>`
    + ban(170, -690) + ban(-66, -512);
}

const nhanVat = (gioi, x, y, s = 1, cam = 'thuong') =>
  `<g transform="translate(${x} ${y}) scale(${s})">${gioi === 'nam' ? nam() : nu()}<g transform="translate(0 -838) scale(.54)">${dau(gioi, cam)}</g></g>`;
const chu = (x, y, t, size, mau = NET, w = 800) => `<text x="${x}" y="${y}" font-family="Inter, DejaVu Sans" font-size="${size}" font-weight="${w}" fill="${mau}" text-anchor="middle">${t}</text>`;

function bang() {
  const cot = (gioi, x, nen, ten, vai) => {
    let g = `<rect x="${x}" y="130" width="910" height="920" rx="36" fill="${nen}"/>`
      + `<ellipse cx="${x + 300}" cy="925" rx="210" ry="24" fill="#000" opacity=".12"/>`
      + nhanVat(gioi, x + 300, 930, 0.83)
      + chu(x + 300, 985, ten, 46) + chu(x + 300, 1025, vai, 28, '#4a5b6b', 500);
    [['vui', 'Vui'], ['ngacnhien', 'Ngạc nhiên'], ['lolang', 'Lo lắng']].forEach(([c, t], i) => {
      const cy = 320 + i * 270;
      g += `<circle cx="${x + 735}" cy="${cy}" r="115" fill="#fff" opacity=".8"/>`
        + `<g transform="translate(${x + 735} ${cy + 8}) scale(.52)">${dau(gioi, c)}</g>` + chu(x + 735, cy + 145, t, 26);
    });
    return g;
  };
  return `<rect width="1920" height="1080" fill="#f7f4ec"/>`
    + chu(960, 85, 'TVT HEALTH · NHÂN VẬT MẪU', 52, '#14807a')
    + cot('nam', 35, '#d8efec', 'Bác sĩ Minh', 'Giải thích kiến thức sức khoẻ')
    + cot('nu', 975, '#ffe6df', 'Chị An', 'Hỏi thay người xem');
}

const svg = (w, h, than) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${than}</svg>`;
const tep = {
  'bang-nhan-vat': [1920, 1080, bang()],
  'bac-si-minh': [600, 1000, nhanVat('nam', 300, 970)],
  'chi-an': [600, 1000, nhanVat('nu', 300, 970)],
};

(async () => {
  const br = await chromium.launch();
  const p = await br.newPage();
  for (const [ten, [w, h, than]] of Object.entries(tep)) {
    const s = svg(w, h, than);
    fs.writeFileSync(`${ten}.svg`, s);
    await p.setViewportSize({ width: w, height: h });
    await p.setContent(`<style>body{margin:0}svg{display:block}</style>${s}`);
    await p.screenshot({ path: `${ten}.png`, omitBackground: true });
  }
  await br.close();
})();

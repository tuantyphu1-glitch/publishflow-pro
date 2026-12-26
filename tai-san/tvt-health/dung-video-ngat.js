// Video sơ cứu ngất xỉu. Chạy: node dung-video-ngat.js <thư mục tạm có c00.mp3...> [xem]
const fs = require('fs');
const { spawn, execFileSync } = require('child_process');
const { chromium } = require('playwright');

const TAM = process.argv[2], XEM = process.argv.includes('xem'), FPS = 30;
const goc = fs.readFileSync(`${__dirname}/ve-nhan-vat.js`, 'utf8');
const VE = new Function(goc.slice(goc.indexOf('const NET'), goc.indexOf('const chu =')) + 'return { nhanVat };')();
const CANH = JSON.parse(fs.readFileSync(`${__dirname}/loi-ngat.json`, 'utf8'));
const NGOAI = process.argv.includes('giong-ngoai');
const tepAm = (i) => ['wav', 'mp3'].map((d) => `${TAM}/c${String(i).padStart(2, '0')}.${d}`).find((f) => fs.existsSync(f));
let tong = 0;
CANH.forEach((c, i) => {
  const d = +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', tepAm(i)]);
  if (NGOAI) {
    const chu = c.cau.split(' '), dai = chu.join('').length;
    let qua = 0;
    c.tu = chu.map((w) => { const moc = d * qua / dai; qua += w.length; return [moc, w.replace(/[,.?!:]/g, '')]; });
  }
  c.bd = tong; c.dai = d + (i === 3 || i === 9 ? 0.9 : 0.25); tong += c.dai;
});

const kep = (v) => Math.max(0, Math.min(1, v));
const muot = (t, a, b) => { const x = kep((t - a) / (b - a)); return x * x * (3 - 2 * x); };
const tron = (a, b, k) => a + (b - a) * k;
const pha = (a, b, k) => '#' + [1, 3, 5].map((i) => Math.round(tron(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), k)).toString(16).padStart(2, '0')).join('');
const NET = '#22303c', DA = '#f6c9a0', SAN = 1270, S = 0.95;
const net = (d, mau, w, them = '') => `<path d="${d}" fill="none" stroke="${mau}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${them}/>`;
const doan = (ds) => 'M' + ds.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' L');
const di = (p, goc, dai) => [p[0] + Math.sin(goc * Math.PI / 180) * dai, p[1] + Math.cos(goc * Math.PI / 180) * dai];

// Tư thế: góc tuyệt đối của từng đốt (0 = chỉ xuống, 90 = sang phải, 180 = lên)
const DUNG = { x: 540, y: SAN - 480, than: 180, dui: 0, cang: 0, tay: 6, cangtay: 14 };
const CHOANG = { x: 540, y: SAN - 470, than: 171, dui: 6, cang: -4, tay: 45, cangtay: 172 };
const KHUY = { x: 520, y: SAN - 310, than: 160, dui: 62, cang: -38, tay: 30, cangtay: 70 };
const NGOI_XUONG = { x: 530, y: SAN - 80, than: 215, dui: 112, cang: 45, tay: 30, cangtay: 80 };
const NAM = { x: 560, y: SAN - 60, than: 270, dui: 90, cang: 90, tay: 82, cangtay: 90 };
const KE = { ...NAM, dui: 112, cang: 108 };
const NGOI = { x: 500, y: SAN - 60, than: 178, dui: 90, cang: 90, tay: 20, cangtay: 60 };
const noi = (a, b, k) => Object.fromEntries(Object.keys(a).map((n) => [n, tron(a[n], b[n], k)]));

function khop(p) {
  const hong = [0, 0], co = di(hong, p.than, 285), vai = di(hong, p.than, 255), dau = di(co, p.than, 98);
  const goi = di(hong, p.dui, 235), chan = di(goi, p.cang, 235), mui = di(chan, p.cang + 90, 62);
  const khuyu = di(vai, p.tay, 165), tay = di(khuyu, p.cangtay, 155);
  return { hong, co, vai, dau, goi, chan, mui, khuyu, tay };
}
const chanXa = (p) => khop({ ...p, dui: p.dui - 5, cang: p.cang - 7 });
const dat = (p, trong) => `<g transform="translate(${p.x} ${p.y}) scale(${S})">${trong}</g>`;

function xuyen(p, t, nao) {
  const k = khop(p), xa = chanXa(p);
  const khoi = (mau, them) => net(doan([xa.hong, xa.goi, xa.chan, xa.mui]), mau, 52 + them)
    + net(doan([k.hong, k.goi, k.chan, k.mui]), mau, 62 + them) + net(doan([k.hong, k.co]), mau, 118 + them)
    + net(doan([k.co, k.dau]), mau, 42 + them)
    + `<circle cx="${k.dau[0]}" cy="${k.dau[1]}" r="${78 + them / 2}" fill="${mau}"/>`;
  const mach = (ds, mau, w, ro = 1) => net(doan(ds), mau, w) + `<g opacity="${ro}">${net(doan(ds), '#ffd0c8', w * 0.4, `stroke-dasharray="0 40" stroke-dashoffset="${-t * 100}"`)}</g>`;
  let g = khoi('#8fd0ff', 14) + khoi('#14315c', 0);
  g += `<g transform="rotate(${180 - p.than})">` + [0, 1, 2, 3, 4].map((i) => net(`M-40 ${-235 + i * 30} q40 -4 82 18`, '#5f86b8', 6)).join('') + net('M-30 -250 L-36 -20', '#5f86b8', 11) + '</g>';
  g += mach([k.chan, k.goi, k.hong], '#f0453f', 24) + mach([k.hong, k.co], '#f0453f', 26)
    + mach([k.co, k.dau], pha('#5e1f2e', '#f0453f', nao), 18, nao);
  const tim = di(k.hong, p.than, 195), nhip = 1 + 0.14 * Math.max(0, Math.sin(t * 8));
  g += `<g transform="translate(${tim}) rotate(${180 - p.than}) scale(${nhip})"><path d="M0 26 C-50 -8 -26 -46 0 -18 C26 -46 50 -8 0 26 z" fill="#f0453f" stroke="#ffb3aa" stroke-width="5"/></g>`;
  g += `<g transform="translate(${k.dau}) rotate(${180 - p.than}) scale(.85)"><path d="M-60 0 C-75 -35 -35 -55 -12 -42 C10 -62 48 -45 48 -28 C78 -18 68 28 40 28 C28 48 -10 40 -18 32 C-45 45 -68 25 -60 0 z" fill="${pha('#8f97a8', '#f79ca4', nao)}" stroke="#7a3b4a" stroke-width="7"/>${net('M-38 -12 q22 -18 30 6 t34 -8 M-30 20 q18 -14 34 -2 M14 -36 q-8 20 16 26', '#7a3b4a', 6)}</g>`;
  g += net(doan([k.vai, k.khuyu, k.tay]), '#8fd0ff', 44, 'opacity=".5"') + net(doan([k.vai, k.khuyu, k.tay]), '#2a4d80', 32, 'opacity=".75"');
  return dat(p, g);
}

function mac(p, mat = 'nham', tho = 0) {
  const k = khop(p), xa = chanXa(p);
  const ong = (ds, mau, w) => net(doan(ds), NET, w + 13) + net(doan(ds), mau, w);
  const giay = (j) => ong([j.chan, j.mui], '#7a4a32', 34);
  let g = ong([xa.hong, xa.goi, xa.chan], '#2f3d55', 44) + giay(xa)
    + ong([k.hong, k.goi, k.chan], '#44557a', 48) + giay(k)
    + ong([k.hong, di(k.hong, p.than, 235)], '#4caf7d', 96 + tho) + ong([k.co, k.dau], DA, 30);
  const mt = mat === 'nham' ? net('M22 -4 q14 12 28 0', NET, 7) : '<ellipse cx="34" cy="-6" rx="8" ry="12" fill="#22303c"/>';
  const mieng = mat === 'cuoi' ? net('M24 36 q20 18 40 -2', NET, 7) : net('M32 40 h26', NET, 7);
  g += `<g transform="translate(${k.dau}) rotate(${180 - p.than})"><circle r="76" fill="${DA}" stroke="${NET}" stroke-width="7"/><path d="M70 2 q30 16 0 24" fill="${DA}" stroke="${NET}" stroke-width="7" stroke-linejoin="round"/>`
    + `<path d="M62 -46 C30 -40 0 -52 -8 -8 C-12 10 -30 30 -52 52 C-100 10 -90 -88 -5 -88 C40 -90 62 -70 62 -46 z" fill="#2b2230" stroke="${NET}" stroke-width="7" stroke-linejoin="round"/>`
    + `<circle cx="-14" cy="6" r="14" fill="${DA}" stroke="${NET}" stroke-width="6"/>${mt}${mieng}<circle cx="26" cy="20" r="11" fill="#ee8f86" opacity=".6"/></g>`;
  g += ong([k.vai, k.khuyu], '#4caf7d', 34) + ong([k.khuyu, k.tay], DA, 24) + `<circle cx="${k.tay[0]}" cy="${k.tay[1]}" r="21" fill="${DA}" stroke="${NET}" stroke-width="6"/>`;
  return dat(p, g);
}

function nen() {
  let g = '<rect width="1080" height="1920" fill="#f3e9d2"/>';
  for (let x = 0; x <= 1080; x += 72) g += net(`M${x} 0 V${SAN}`, '#e6d8ba', 3);
  for (let y = 0; y <= SAN; y += 72) g += net(`M0 ${y} H1080`, '#e6d8ba', 3);
  g += '<rect x="700" y="250" width="300" height="340" rx="18" fill="#bfe6f2" stroke="#fff" stroke-width="22"/><circle cx="785" cy="540" r="70" fill="#67b56b"/><circle cx="905" cy="515" r="95" fill="#4f9e5c"/>'
    + net('M850 250 V590', '#fff', 16) + `<rect x="0" y="${SAN}" width="1080" height="${1920 - SAN}" fill="#c2673a"/>`;
  for (let h = 0; h < 6; h++) for (let c = 0; c < 8; c++) if ((h + c) % 2) g += `<rect x="${c * 135}" y="${SAN + h * 120}" width="135" height="120" fill="#b05a31"/>`;
  return g;
}
const viet = (x, y, t, co, mau = '#fff', vien = '#111') => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Inter, DejaVu Sans" font-weight="900" font-size="${co}" fill="${mau}" stroke="${vien}" stroke-width="${co * 0.18}" stroke-linejoin="round" paint-order="stroke">${t}</text>`;
const bat = (x, y, k, trong) => `<g transform="translate(${x} ${y}) scale(${k < 1 ? muot(k, 0, 1) * (1 + 0.15 * Math.sin(k * Math.PI)) : 1})">${trong}</g>`;
const dauX = (x, y, k) => bat(x, y, k, net('M-90 -90 L90 90 M90 -90 L-90 90', '#fff', 62) + net('M-90 -90 L90 90 M90 -90 L-90 90', '#e5484d', 38));
const goi115 = (t, k) => bat(540, 640, k, `<g transform="rotate(${Math.sin(t * 18) * 3})"><rect x="-250" y="-150" width="500" height="300" rx="60" fill="#e5484d" stroke="#fff" stroke-width="16"/>${viet(0, -55, 'GỌI CẤP CỨU', 54)}${viet(0, 110, '115', 170)}</g>`);
const bs = (x, k) => bat(x, SAN - 120, k, VE.nhanVat('nam', 0, 0, 0.66));
const an = (x, k, cam) => bat(x, SAN - 120, k, VE.nhanVat('nu', 0, 0, 0.66, cam));

const GHE = `<rect x="850" y="${SAN - 125}" width="200" height="125" rx="24" fill="#8d6bb5" stroke="${NET}" stroke-width="8"/>`;
function hinh(i, u, t, c) {
  const vao = u / 0.45;
  switch (i) {
    case 0: return an(330, vao, 'lolang') + bat(660, 600, (u - 0.5) / 0.4, viet(0, 0, '?', 300, '#ffd23f')) + mac(NAM);
    case 1: { const k = muot(u, 0.1, 0.9) * (1 - 0.55 * muot(u, 1.3, c.dai)); return mac(noi(NAM, NGOI, k)) + dauX(540, 500, (u - 0.8) / 0.35); }
    case 2: { const k = muot(u, 0.2, c.dai - 0.3), lac = Math.sin(u * 5) * 3; const p = noi(DUNG, CHOANG, k); p.than += lac * k;
      const z = 1 + 0.2 * muot(u, 0.6, c.dai); return `<g transform="translate(540 1000) scale(${z}) translate(-540 -1000)">${xuyen(p, t, 1 - k)}</g>`; }
    case 3: { const m = [[0, CHOANG], [0.6, KHUY], [1.25, NGOI_XUONG], [1.9, NAM]];
      let p = NAM; for (let j = 0; j < 3; j++) if (u >= m[j][0] && u < m[j + 1][0]) { p = noi(m[j][1], m[j + 1][1], muot(u, m[j][0], m[j + 1][0])); break; }
      return xuyen(p, t, 0); }
    case 4: return bs(250, vao) + mac(NAM) + [0, 1, 2].map((j) => net(`M${600 + j * 20} ${660 + j * 70} q70 -40 140 0 t140 0`, '#5bb8d6', 14, `stroke-dasharray="60 50" stroke-dashoffset="${-t * 120}"`)).join('');
    case 5: return bs(250, 1) + mac(NAM) + bat(700, 700, (u - 0.3) / 0.4, '<rect x="-270" y="-95" width="540" height="190" rx="40" fill="#fff" stroke="#14807a" stroke-width="10"/>' + viet(0, -12, 'Mang thai:', 54, '#14807a', '#fff') + viet(0, 62, 'nằm nghiêng', 62, '#14807a', '#fff'));
    case 6: return bs(250, 1) + mac(NAM, 'nham', 14 * Math.max(0, Math.sin(u * 4))) + [0, 1, 2].map((j) => { const f = (u * 0.8 + j / 3) % 1; return `<circle cx="${190 + f * 90}" cy="${SAN - 160 - f * 220}" r="${14 + f * 26}" fill="#bfe6f2" stroke="#3a93b8" stroke-width="7" opacity="${1 - f}"/>`; }).join('') + bat(720, 760, (u - 0.4) / 0.4, viet(0, 0, 'Còn thở?', 100, '#ffd23f'));
    case 7: return mac(NAM) + goi115(t, (u - 0.7) / 0.4) + bat(540, 900, (u - 2.0) / 0.4, viet(0, 0, '+ ÉP TIM', 90, '#e5484d', '#fff'));
    case 8: { const k = muot(u, 2.2, 3.4);       return bs(250, 1) + GHE + mac(noi(NAM, KE, k)) + bat(930, SAN - 250, (u - 3.4) / 0.4, net('M0 -10 V105 M-22 12 L0 -12 L22 12 M-22 83 L0 107 L22 83', NET, 12) + viet(-20, -55, '30 cm', 76, '#ffd23f')); }
    case 9: return GHE + xuyen(KE, t, muot(u, 0.1, c.dai - 0.4)) + [0, 1, 2].map((j) => { const f = (u * 0.9 + j / 3) % 1; return net(`M${820 - f * 480} 870 l-40 30 40 30`, '#e5484d', 22, `opacity="${Math.sin(f * Math.PI)}"`); }).join('');
    case 10: return GHE + mac(KE) + `<g transform="translate(300 650)"><path d="M-70 -110 H70 L52 110 H-52 z" fill="#dff3fb" stroke="${NET}" stroke-width="10"/><path d="M-58 -20 H58 L48 98 H-48 z" fill="#5bb8d6"/></g>` + dauX(300, 650, (u - 0.4) / 0.35)
      + `<g transform="translate(760 650)"><path d="M-120 20 H120 C110 110 -110 110 -120 20 z" fill="#ffb04a" stroke="${NET}" stroke-width="10"/>${net('M-50 -20 q-25 -30 0 -60 M30 -20 q-25 -30 0 -60', '#999', 12)}</g>` + dauX(760, 650, (u - 1.4) / 0.35);
    case 11: return mac(NAM) + goi115(t, (u - 2.2) / 0.4) + bat(540, 420, vao, viet(0, 0, 'Quá 1 phút', 110, '#ffd23f'));
    default: { const k = muot(u, 0.3, c.dai - 0.2); return an(810, vao, 'vui') + mac(noi(NAM, NGOI, k), u < 0.5 ? 'nham' : 'cuoi'); }
  }
}

// Phụ đề: mỗi cụm tối đa 3 chữ, ngắt theo dấu câu; "một một năm" viết thành 115
CANH.forEach((c) => {
  let tu = [];
  c.tu.forEach(([moc, chu], j) => tu.push([moc, chu]));
  for (let j = 0; j + 2 < tu.length; j++) if (tu.slice(j, j + 3).map((x) => x[1]).join(' ') === 'một một năm') tu.splice(j, 3, [tu[j][0], '115']);
  let vt = 0; const cum = []; let cur = null;
  for (const [moc, chu] of tu) {
    if (!cur) cur = { moc, chu: [] };
    cur.chu.push(chu);
    const o = c.cau.replace('một một năm', '115').indexOf(chu, vt); vt = o + chu.length;
    const het = /^[,.?!]/.test(c.cau.replace('một một năm', '115').slice(vt));
    if (cur.chu.length === 3 || het) { cum.push(cur); cur = null; }
  }
  if (cur) cum.push(cur);
  c.cum = cum;
});

function khung(t) {
  const i = CANH.findLastIndex((c) => c.bd <= t), c = CANH[i], u = t - c.bd;
  const pd = c.cum.filter((x) => x.moc <= u).pop() || c.cum[0];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920">${nen()}${hinh(i, u, t, c)}`
    + `<g transform="translate(540 1500) scale(${0.86 + 0.14 * muot(u, pd.moc, pd.moc + 0.12)})">${viet(0, 0, pd.chu.join(' '), 100)}</g></svg>`;
}

(async () => {
  const br = await chromium.launch();
  const p = await br.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.setContent('<style>body{margin:0}svg{display:block}</style>');
  const ve = async (t) => { await p.evaluate((s) => { document.body.innerHTML = s; }, khung(t)); return p.screenshot({ type: 'jpeg', quality: 92 }); };
  if (XEM) {
    for (let i = 0; i < CANH.length; i++) fs.writeFileSync(`${TAM}/x${String(i).padStart(2, '0')}.jpg`, await ve(CANH[i].bd + CANH[i].dai * (i === 3 ? 0.4 : 0.93)));
    await br.close(); return;
  }
  const am = CANH.flatMap((c, i) => ['-i', tepAm(i)]);
  const loc = CANH.map((c, i) => `[${i + 1}:a]adelay=${Math.round(c.bd * 1000)}:all=1[a${i}]`).join(';') + ';' + CANH.map((c, i) => `[a${i}]`).join('') + `amix=inputs=${CANH.length}:normalize=0,loudnorm=I=-16:TP=-1.5,aresample=48000[a]`;
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-', ...am, '-filter_complex', loc, '-map', '0:v', '-map', '[a]', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '21', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', `${__dirname}/video-ngat-xiu.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let f = 0; f < Math.ceil(tong * FPS); f++) if (!ff.stdin.write(await ve(f / FPS))) await new Promise((r) => ff.stdin.once('drain', r));
  ff.stdin.end();
  await new Promise((r) => ff.on('close', r));
  await br.close();
  console.log('xong', tong.toFixed(1), 's');
})();

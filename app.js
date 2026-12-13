import * as L from './logic.js';
import * as C from './charts.js';
import * as Cloud from './cloud.js';

// ================= Data (hanya di perangkat ini) =================
const KEY = 'rencana-keuangan.v1';
let state = load();
function load() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(KEY)); } catch {}
  s = s || {};
  return {
    input: { ...L.DEFAULT_INPUT, ...(s.input || {}) },
    rules: s.rules || L.DEFAULT_RULES.map((r) => ({ ...r })),
    txs: (s.txs || []).map((t) => (Cloud.isUuid(t.id) ? t : { ...t, id: Cloud.uuid() })),
    lastAkun: s.lastAkun || 'livin',
  };
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); }
  catch { toast('Gagal menyimpan: memori browser penuh'); }
}

// Perubahan data: simpan lokal + kirim ke server
function upsertTx(rows) { save(); Cloud.antre({ op: 'ups', rows: rows.map((t) => ({ ...t })) }); }
function hapusTx(ids) { save(); Cloud.antre({ op: 'del', ids }); }
function simpanSetelan() { save(); Cloud.antre({ op: 'set', input: state.input, rules: state.rules }); }

// ================= Bantuan =================
function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k === 'value') el.value = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(Infinity)) if (c != null && c !== false) el.append(c instanceof Node ? c : String(c));
  return el;
}
const fill = (root, ...kids) => root.replaceChildren(...kids.flat(Infinity).filter((c) => c != null && c !== false));
function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2600);
}
function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const HARI = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
const tgl = (s, th = false) => { const [y, m, d] = s.split('-').map(Number); return `${d} ${BLN[m - 1]}${th ? ' ' + y : ''}`; };
const hariPanjang = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' }); };
const rp = L.rupiah;
const sk = C.singkat;
const uid = Cloud.uuid;
const bulanKe = (ym, n) => { let [y, m] = ym.split('-').map(Number); m += n; while (m > 12) { m -= 12; y++; } while (m < 1) { m += 12; y--; } return `${y}-${String(m).padStart(2, '0')}`; };
const akhirBulan = (ym) => L.addDays(bulanKe(ym, 1) + '-01', -1);
const reduce = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

// Angka yang menghitung naik
function countUp(el, to, fmt = (n) => Math.round(n).toLocaleString('id-ID'), ms = 900) {
  if (!animate || reduce()) { el.textContent = fmt(to); return el; }
  const t0 = performance.now();
  const step = (t) => {
    const k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3);
    el.textContent = fmt(to * e);
    if (k < 1) requestAnimationFrame(step);
  };
  el.textContent = fmt(0); requestAnimationFrame(step);
  return el;
}
const num = (to, fmt) => countUp(h('span'), to, fmt);

// ================= Ikon & warna =================
const P = {
  dp: 'M3 13l2-5a2 2 0 0 1 1.9-1.3h10.2A2 2 0 0 1 19 8l2 5v5h-3v-2H6v2H3zM7.5 13.5h.01M16.5 13.5h.01',
  cicilan: 'M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6',
  kuliah: 'M2 9l10-5 10 5-10 5zM6 11v5c3 2 9 2 12 0v-5',
  mobil: 'M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.5-2.5z',
  kost: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  parkir: 'M4 4h16v16H4zM10 16V8h3a2.5 2.5 0 0 1 0 5h-3',
  bensin: 'M4 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M3 21h12M4 10h10M14 8l3 3v6a1.5 1.5 0 0 0 3 0V8l-3-3',
  transport: 'M5 4h14v12H5zM5 11h14M7 16v3M17 16v3M8 13.5h.01M16 13.5h.01',
  harian: 'M3 12h18a9 9 0 0 1-18 0zM8 8c0-2 2-2 2-4M13 8c0-2 2-2 2-4',
  darurat: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM9 12l2 2 4-4',
  utang: 'M12 3l10 18H2zM12 10v5M12 18h.01',
  gaji: 'M3 7h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 7l12-4 2 4M16 13.5h2',
  grab: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 15v6M3.5 10.5L12 12l8.5-1.5M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  site: 'M4 8h16v11H4zM9 8V5h6v3M4 13h16',
  thr: 'M4 10h16v10H4zM3 7h18v3H3zM12 7v13M12 7c-2-4-6-3-5 0M12 7c2-4 6-3 5 0',
  pinjaman: 'M3 6h18v12H3zM12 9v6M9 12l3 3 3-3',
  lain: 'M6 12h.01M12 12h.01M18 12h.01',
  transfer: 'M4 8h14l-3-3M20 16H6l3 3',
  plus: 'M12 5v14M5 12h14', import: 'M12 4v11m0 0l-4-4m4 4l4-4M5 20h14', list: 'M4 6h16M4 12h16M4 18h10',
  lock: 'M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3', next: 'M9 6l6 6-6 6', prev: 'M15 6l-6 6 6 6', file: 'M7 3h7l5 5v13H7zM14 3v5h5',
};
function ico(name) {
  const g = C.s('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' });
  g.append(C.s('path', { d: P[name] || P.lain }));
  return g;
}
const WARNA = {
  dp: '#ffb400', cicilan: '#253058', kuliah: '#8455c9', mobil: '#c8693a', kost: '#14998f', parkir: '#5b6378', bensin: '#e0603a',
  transport: '#2f80ed', harian: '#f2683c', darurat: '#16a067', utang: '#e0435a',
  gaji: '#16a067', grab: '#0fa958', site: '#2f80ed', thr: '#8455c9', pinjaman: '#e0435a', lain: '#6a7085', transfer: '#9aa1b8',
};
const PENDEK = { dp: 'DP', cicilan: 'Cicilan', kuliah: 'Kuliah', mobil: 'Mobil', kost: 'Kost', parkir: 'Parkir', bensin: 'Bensin', transport: 'Transport',
  harian: 'Makan', darurat: 'Darurat', utang: 'Pinjol', gaji: 'Gaji', grab: 'Grab', site: 'Site', thr: 'THR', pinjaman: 'Pinjaman', lain: 'Lainnya', transfer: 'Pindah' };
const URUT_KELUAR = ['harian', 'transport', 'bensin', 'parkir', 'kost', 'kuliah', 'mobil', 'cicilan', 'utang', 'dp', 'darurat'];
const namaKat = (id) => (L.KANTONG.find((k) => k.id === id) || {}).nama || PENDEK[id] || id;
const AKUN = [{ id: 'livin', nama: "Livin'", warna: '#253058' }, ...L.KANTONG.map((k) => ({ id: 'jago:' + k.id, nama: 'Jago ' + k.nama, warna: WARNA[k.id] }))];
const namaAkun = (id) => (AKUN.find((a) => a.id === id) || { nama: id }).nama;

function rapikan(ket) {
  const pola = [
    [/^Pembayaran QR ke\s+/i, 'QRIS'], [/^Transfer BI Fast\s+(Dari|Ke)\s+/i, 'Transfer'], [/^Transfer antar Mandiri\s+/i, 'Transfer'],
    [/^Transfer (dari|ke)\s+(BANK\s+)?/i, 'Transfer'], [/^(Dari|Ke)\s+(BANK\s+)?/i, 'Transfer'], [/^Pembayaran\s+/i, 'Bayar'],
    [/^Transaksi e-Commerce\s+(VAP-)?/i, 'Online'], [/^Penarikan tunai( tanpa kartu)?\s*(Di ATM|di ATM)?\s*/i, 'Tarik tunai'],
  ];
  for (const [re, jenis] of pola) if (re.test(ket)) {
    const nama = ket.replace(re, '').replace(/\s+(GoPay Bank Transfer|Transfer Fee).*$/i, '').trim();
    return { nama: nama ? nama.toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase()) : jenis, jenis };
  }
  return { nama: ket, jenis: '' };
}

function akunAktif() {
  const plan = L.alokasi(state.input, today());
  return AKUN.filter((a) => a.id === 'livin' || plan[a.id.slice(5)] > 0 || a.id === state.lastAkun);
}

// ================= Panel bawah =================
const scrim = document.getElementById('scrim'), sheet = document.getElementById('sheet'), sheetIn = document.getElementById('sheet-in');
let onKey = null;
function openSheet(build) {
  sheetIn.replaceChildren(); build(sheetIn);
  scrim.hidden = false; sheet.hidden = false; sheet.scrollTop = 0;
  requestAnimationFrame(() => { scrim.classList.add('show'); sheet.classList.add('show'); });
}
function closeSheet() {
  onKey = null;
  scrim.classList.remove('show'); sheet.classList.remove('show');
  setTimeout(() => { if (!sheet.classList.contains('show')) { scrim.hidden = true; sheet.hidden = true; } }, 350);
}
scrim.addEventListener('click', closeSheet);
document.addEventListener('keydown', (e) => {
  if (sheet.hidden) return;
  if (e.key === 'Escape') return closeSheet();
  if (onKey && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement)) onKey(e);
});
// Geser ke bawah untuk menutup
let dragY = null;
sheet.addEventListener('touchstart', (e) => { if (sheet.scrollTop <= 0) dragY = e.touches[0].clientY; }, { passive: true });
sheet.addEventListener('touchmove', (e) => {
  if (dragY == null) return;
  const dy = e.touches[0].clientY - dragY;
  if (dy > 0) { sheet.style.transition = 'none'; sheet.style.transform = `translateY(${dy}px)`; }
}, { passive: true });
sheet.addEventListener('touchend', (e) => {
  if (dragY == null) return;
  const dy = e.changedTouches[0].clientY - dragY; dragY = null;
  sheet.style.transition = ''; sheet.style.transform = '';
  if (dy > 110) closeSheet();
});

// ================= Navigasi =================
let tab = 'beranda', animate = true;
const view = document.getElementById('view');
document.querySelectorAll('.nav button[data-tab]').forEach((b) => b.addEventListener('click', () => go(b.dataset.tab)));
document.getElementById('fab').addEventListener('click', () => catat());
function go(t) { tab = t; animate = true; scrollTo({ top: 0 }); render(); }
function render() {
  document.querySelectorAll('.nav button[data-tab]').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
  view.classList.toggle('enter', animate);
  ({ beranda, riwayat, impor, atur })[tab](view);
  animate = false;
}
// Bagian beranimasi: kelas "a" + urutan
const A = (el, i) => { el.classList.add('a'); el.style.setProperty('--i', i); return el; };

// ================= Hitungan bersama =================
function hitung() {
  const t = today(), i = state.input;
  const p = L.periodOf(t, i.tanggalGajian);
  const s = L.summarize(state.txs, i, p);
  const nabung = L.fase(i, t) === 'nabung';
  const isiDP = (from, to) => state.txs.filter((x) => x.akun === 'jago:dp' && (!from || x.tanggal >= from) && (!to || x.tanggal <= to)).reduce((a, x) => a + x.jumlah, 0);
  const saldoDP = i.uangAwal + isiDP();
  const targetDP = L.targetTabungan(i);
  return { t, i, p, s, nabung, isiDP, saldoDP, targetDP };
}

// ================= Beranda =================
let pilihHari = null;
function beranda(root) {
  const { t, i, p, s, nabung, isiDP, saldoDP, targetDP } = hitung();
  const persen = Math.min(100, (saldoDP / targetDP) * 100);
  const [y, m, d] = t.split('-').map(Number);

  // Kartu utama
  const hero = nabung
    ? h('button', { class: 'hero press', onclick: () => detailTabungan() },
        h('div', { class: 'row' },
          h('div', {}, h('div', { class: 'lbl' }, 'Tabungan DP'),
            h('div', { class: 'big' }, h('small', {}, 'Rp'), num(saldoDP))),
          C.ring(persen)),
        h('div', { class: 'meta' },
          h('span', {}, 'kurang ', h('b', {}, sk(Math.max(0, targetDP - saldoDP)))),
          h('span', {}, 'kredit ', BLN[Number(i.mulaiKredit.slice(5, 7)) - 1] + ' ' + i.mulaiKredit.slice(2, 4))))
    : (() => {
        const rencana = s.kantong.reduce((a, k) => a + k.target, 0), pakai = s.kantong.reduce((a, k) => a + k.pakai, 0);
        return h('div', { class: 'hero' },
          h('div', { class: 'row' },
            h('div', {}, h('div', { class: 'lbl' }, 'Sisa bulan ini'), h('div', { class: 'big' }, h('small', {}, 'Rp'), num(rencana - pakai))),
            C.ring(rencana ? (pakai / rencana) * 100 : 0)),
          h('div', { class: 'meta' }, h('span', {}, 'kepakai ', h('b', {}, sk(pakai)))));
      })();

  // Kantong
  const dpRow = s.kantong.find((k) => k.id === 'dp');
  if (dpRow) dpRow.pakai = isiDP(p.start, p.end);
  const kantong = s.kantong.filter((k) => k.target > 0 || k.pakai > 0);
  const pockets = kantong.map((k, idx) => {
    const isDP = k.id === 'dp';
    const nilai = isDP ? k.pakai : k.target > 0 ? k.sisa : -k.pakai;
    const pr = k.target > 0 ? (isDP ? k.pakai / k.target : 1 - Math.max(0, k.sisa) / k.target) * 100 : 100;
    const el = h('button', { class: 'pocket press p' + (k.id === 'dp' ? ' dark-text' : ''), style: { background: WARNA[k.id] || '#6a7085', '--i': idx },
      onclick: () => detailKantong(k.id) },
      h('div', { class: 'top' }, h('div', { class: 'ico' }, ico(k.id)), C.ring(pr, 'mini', 13, false)),
      h('div', { class: 'nm' }, k.nama),
      h('div', { class: 'amt' }, num(nilai, sk)),
      h('div', { class: 'of' }, isDP ? `masuk dari ${sk(k.target)}` : k.target > 0 ? `sisa dari ${sk(k.target)}` : 'di luar rencana'),
      k.dikunci ? h('div', { class: 'lock' }, ico('lock')) : null);
    return el;
  });

  // Minggu ini
  const harianIds = new Set(L.KANTONG.filter((k) => k.mingguan && s.plan[k.id] > 0).map((k) => k.id));
  const senin = L.addDays(t, -((new Date(y, m - 1, d).getDay() + 6) % 7));
  const minggu = HARI.map((nm, k) => {
    const tg = L.addDays(senin, k);
    const txs = state.txs.filter((x) => x.tanggal === tg && x.kat !== 'transfer');
    return { nm, tg, txs, jajan: -txs.filter((x) => x.jumlah < 0 && harianIds.has(x.kat)).reduce((a, x) => a + x.jumlah, 0) };
  });
  const jatahMinggu = [...harianIds].reduce((a, id) => a + s.plan[id], 0) / 4.345;
  const jatahHari = jatahMinggu / 7;
  const totalMinggu = minggu.reduce((a, x) => a + x.jajan, 0);
  const maxBar = Math.max(jatahHari * 1.4, ...minggu.map((x) => x.jajan)) || 1;
  if (!pilihHari || pilihHari < senin || pilihHari > L.addDays(senin, 6)) pilihHari = t;
  const sel = minggu.find((x) => x.tg === pilihHari) || minggu[0];

  const weekCard = h('div', { class: 'card' },
    h('div', { class: 'week-top' },
      h('div', {}, h('div', { class: 'v' + (totalMinggu > jatahMinggu ? ' neg' : '') }, num(Math.max(0, jatahMinggu - totalMinggu), (n) => sk(n))),
        h('div', { class: 's', style: { textAlign: 'left' } }, totalMinggu > jatahMinggu ? 'lewat jatah minggu ini' : 'sisa jajan minggu ini')),
      h('div', { class: 's' }, 'kepakai ', h('b', {}, sk(totalMinggu)), h('br'), 'jatah ', sk(jatahMinggu))),
    h('div', { class: 'bars' },
      h('div', { class: 'limit', style: { bottom: (24 + 108 * (jatahHari / maxBar)) + 'px' } }),
      minggu.map((x, k) => h('button', {
        class: 'bar' + (x.jajan > 0 ? ' has' : '') + (x.jajan > jatahHari ? ' over' : '') + (x.tg === pilihHari ? ' sel' : ''),
        style: { '--i': k }, 'aria-label': `${x.nm} ${rp(x.jajan)}`, onclick: () => { pilihHari = x.tg; render(); } },
        h('div', { class: 'col', style: { height: `calc((100% - 24px) * ${Math.max(0.04, x.jajan / maxBar)})` } }),
        h('div', { class: 'd' }, x.tg === t ? 'Ini' : x.nm)))),
    h('div', { class: 'daylist' },
      h('div', { class: 'day', style: { paddingTop: '8px' } }, hariPanjang(sel.tg), h('span', {}, (() => { const n = sel.txs.reduce((a, x) => a + x.jumlah, 0); return n ? (n > 0 ? '+' : '−') + sk(Math.abs(n)) : ''; })())),
      sel.txs.length ? sel.txs.map(barisTx) : h('div', { class: 'empty', style: { padding: '14px' } }, sel.tg > t ? 'Belum terjadi' : 'Tidak ada transaksi')));

  // Jadwal
  const agenda = L.upcoming(t, i).map((u) => {
    const [, mm, dd] = u.tanggal.split('-').map(Number);
    return h('div', { class: 'ag' },
      h('div', { class: 'dt' }, h('b', {}, dd), h('span', {}, BLN[mm - 1])),
      h('div', {}, h('div', { class: 'w' }, u.apa.replace(/\s*\(.*\)$/, '')),
        h('div', { class: 'n' + (u.hari <= 3 ? ' soon' : '') }, u.hari === 0 ? 'hari ini' : u.hari + ' hari lagi', u.jumlah ? ' · ' + sk(u.jumlah) : '')));
  });

  fill(root, h('div', { class: 'wrap' },
    A(h('div', { class: 'head' }, h('h1', {}, BULAN[m - 1]), h('span', { class: 'chip' + (nabung ? ' sun' : '') }, nabung ? 'Fase nabung' : 'Fase kredit')), 0),
    A(hero, 1),
    A(h('div', { class: 'quick' },
      [['plus', 'Catat', () => catat()], ['dp', 'Setor DP', () => catat({ arah: 'masuk', kat: 'transfer', akun: 'jago:dp', ket: 'Setor Tabungan DP' })],
        ['import', 'Impor', () => go('impor')], ['list', 'Riwayat', () => go('riwayat')]].map(([ic, nm, fn]) =>
        h('button', { class: 'press', onclick: fn }, h('div', { class: 'ic' }, ico(ic)), nm))), 2),
    A(h('div', { class: 'sec' }, h('h2', {}, 'Kantong'), h('span', { class: 'link' }, `${tgl(p.start)} – ${tgl(p.end)}`)), 3),
    h('div', { class: 'pockets' }, pockets),
    A(h('div', { class: 'sec' }, h('h2', {}, 'Minggu ini')), 4),
    A(weekCard, 5),
    A(h('div', { class: 'sec' }, h('h2', {}, 'Jadwal')), 6),
    A(h('div', { class: 'agenda' }, agenda), 7),
    !state.txs.length ? A(h('button', { class: 'drop press', style: { marginTop: '22px' }, onclick: () => go('impor') },
      h('div', { class: 'ic' }, ico('import')), h('b', {}, 'Impor mutasi pertama'), h('span', {}, "E-statement Livin' atau Jago")), 8) : null,
  ));
}

function barisTx(t) {
  const r = rapikan(t.ket);
  const warna = t.jumlah > 0 && t.kat !== 'transfer' ? WARNA[t.kat] || WARNA.lain : WARNA[t.kat] || WARNA.lain;
  return h('button', { class: 'tx press' + (t.cek ? ' cek' : ''), onclick: () => detailTx(t) },
    h('div', { class: 'ic', style: { background: warna } }, ico(t.kat)),
    h('div', {}, h('div', { class: 't1' }, r.nama), h('div', { class: 't2' }, [PENDEK[t.kat] || namaKat(t.kat), t.akun.startsWith('jago:') ? 'Jago' : "Livin'"].join(' · '))),
    h('div', { class: 'amt' + (t.jumlah > 0 ? ' pos' : '') }, (t.jumlah > 0 ? '+' : '−') + sk(Math.abs(t.jumlah)).replace(' ', ' ')));
}

// ================= Panel: tabungan, kantong, transaksi =================
function detailTabungan() {
  const { t, i, isiDP, saldoDP, targetDP } = hitung();
  const awal = i.mulaiNabung.slice(0, 7), akhir = i.mulaiKredit.slice(0, 7), kini = t.slice(0, 7);
  const pts = [];
  for (let ym = awal, k = 0; ym <= akhir && k < 36; ym = bulanKe(ym, 1), k++) {
    const [yy, mm] = ym.split('-').map(Number);
    pts.push({ ym, label: BLN[mm - 1] + (mm === 1 || k === 0 ? " '" + String(yy).slice(2) : ''), rencana: i.uangAwal + k * i.setoranDP,
      nyata: ym <= kini ? i.uangAwal + isiDP(null, akhirBulan(ym)) : null, setor: ym <= kini ? isiDP(ym + '-01', akhirBulan(ym)) : null });
  }
  openSheet((el) => fill(el,
    h('h3', {}, 'Tabungan DP'), h('div', { class: 'sub' }, `Target ${rp(targetDP)} · DP + biaya awal + dana darurat`),
    h('div', { class: 'sheet-big' }, rp(saldoDP)),
    h('div', { class: 'sheet-track' }, h('i', { style: { width: Math.min(100, (saldoDP / targetDP) * 100) + '%', background: 'var(--sun)' } })),
    h('div', { style: { marginTop: '16px' } }, C.tabunganChart(pts, targetDP)),
    h('div', { class: 'plan-list' }, pts.slice(1).map((x, k) => {
      const done = x.setor != null && x.setor >= i.setoranDP;
      return h('div', { class: 'pl' + (done ? ' done' : '') },
        h('span', {}, x.label.replace(/ '.*/, '') + ' ' + x.ym.slice(2, 4)),
        h('div', { class: 'trk' }, h('i', { style: { width: Math.min(100, ((x.setor || 0) / i.setoranDP) * 100) + '%', animationDelay: k * 60 + 'ms' } })),
        h('span', {}, x.setor != null ? sk(x.setor) + ' / ' + sk(i.setoranDP) : sk(i.setoranDP)));
    })),
    h('button', { class: 'cta sun', onclick: () => catat({ arah: 'masuk', kat: 'transfer', akun: 'jago:dp', ket: 'Setor Tabungan DP' }) }, 'Setor sekarang')));
}

function detailKantong(id) {
  const { p, s, isiDP } = hitung();
  const k = s.kantong.find((x) => x.id === id);
  const isDP = id === 'dp';
  const list = state.txs.filter((x) => x.tanggal >= p.start && x.tanggal <= p.end && (isDP ? x.akun === 'jago:dp' : x.kat === id))
    .sort((a, b) => (a.tanggal < b.tanggal ? 1 : -1));
  const pakai = isDP ? isiDP(p.start, p.end) : k.pakai;
  openSheet((el) => fill(el,
    h('div', { style: { display: 'flex', gap: '12px', alignItems: 'center' } },
      h('div', { class: 'bigico', style: { background: WARNA[id] } }, ico(id)),
      h('div', {}, h('h3', {}, k.nama), h('div', { class: 'sub' }, `${tgl(p.start)} – ${tgl(p.end)}`))),
    h('div', { class: 'sheet-big' }, isDP ? rp(pakai) : k.target > 0 ? rp(k.sisa) : rp(-pakai)),
    h('div', { class: 'sub' }, isDP ? `masuk bulan ini dari ${rp(k.target)}` : k.target > 0 ? `sisa dari ${rp(k.target)} · kepakai ${rp(pakai)}` : 'tidak ada di rencana'),
    k.target > 0 ? h('div', { class: 'sheet-track' }, h('i', { style: { width: Math.min(100, (pakai / k.target) * 100) + '%', background: pakai > k.target && !isDP ? 'var(--red)' : WARNA[id] } })) : null,
    h('div', { style: { marginTop: '10px' } }, list.length ? list.map(barisTx) : h('div', { class: 'empty' }, 'Belum ada transaksi')),
    h('button', { class: 'cta', onclick: () => catat(isDP ? { arah: 'masuk', kat: 'transfer', akun: 'jago:dp', ket: 'Setor Tabungan DP' } : { kat: id }) },
      isDP ? 'Setor' : 'Catat pengeluaran')));
}

function detailTx(t) {
  const r = rapikan(t.ket);
  const pilihan = t.jumlah < 0 ? [...URUT_KELUAR, 'transfer'] : [...L.SUMBER_MASUK.map((k) => k.id), 'transfer'];
  openSheet((el) => fill(el,
    h('h3', {}, r.nama), h('div', { class: 'sub' }, hariPanjang(t.tanggal), ' · ', namaAkun(t.akun)),
    h('div', { class: 'sheet-big', style: { color: t.jumlah > 0 ? 'var(--green)' : 'var(--ink)' } }, (t.jumlah > 0 ? '+' : '−') + rp(Math.abs(t.jumlah)).replace('-', '')),
    h('div', { class: 'sub', style: { marginBottom: '14px', fontWeight: 500 } }, t.ket),
    h('div', { class: 'cats' }, pilihan.map((id) => h('button', { class: 'cat' + (t.kat === id ? ' on' : ''), onclick: () => {
      t.kat = id; delete t.cek; upsertTx([t]); closeSheet(); render(); toast('Kategori: ' + namaKat(id));
    } }, h('div', { class: 'ic', style: t.kat === id ? { background: WARNA[id] } : {} }, ico(id)), PENDEK[id] || namaKat(id)))),
    t.cek ? h('button', { class: 'ghost', onclick: () => { t.jumlah = -t.jumlah; delete t.cek; t.kat = L.categorize(t, state.rules, t.akun); upsertTx([t]); closeSheet(); render(); } }, 'Balik masuk/keluar') : null,
    h('button', { class: 'ghost red', onclick: () => {
      state.txs = state.txs.filter((x) => x !== t); hapusTx([t.id]); closeSheet(); render(); toast('Dihapus');
    } }, 'Hapus')));
}

// ================= Catat (keypad) =================
function catat(pre = {}) {
  let arah = pre.arah || 'keluar', kat = pre.kat || (arah === 'masuk' ? 'grab' : 'harian'), angka = '';
  const akunSel = h('select', { 'aria-label': 'Akun' }, akunAktif().concat(pre.akun && !akunAktif().some((a) => a.id === pre.akun) ? AKUN.filter((a) => a.id === pre.akun) : []).map((a) => h('option', { value: a.id, selected: a.id === (pre.akun || state.lastAkun) }, a.nama)));
  const tglIn = h('input', { type: 'date', value: today(), 'aria-label': 'Tanggal' });
  const ketIn = h('input', { placeholder: 'Catatan (opsional)', value: pre.ket || '', 'aria-label': 'Catatan', class: 'note' });
  const amountEl = h('div', { class: 'amount' });
  const toggle = h('div', { class: 'toggle' });
  const cats = h('div', { class: 'cats' });
  const cta = h('button', { class: 'cta sun', onclick: simpan }, 'Simpan');

  function draw() {
    const n = Number(angka || 0);
    amountEl.className = 'amount' + (arah === 'masuk' ? ' masuk' : '');
    fill(amountEl, h('small', {}, arah === 'masuk' ? '+Rp' : 'Rp'), n.toLocaleString('id-ID'));
    fill(toggle, h('div', { class: 'knob', style: { transform: arah === 'masuk' ? 'translateX(100%)' : 'none' } }),
      ['keluar', 'masuk'].map((a) => h('button', { class: arah === a ? 'on' : '', onclick: () => { arah = a; kat = a === 'masuk' ? 'grab' : 'harian'; draw(); } }, a === 'keluar' ? 'Keluar' : 'Masuk')));
    const ids = arah === 'keluar' ? URUT_KELUAR : [...L.SUMBER_MASUK.map((k) => k.id), 'transfer'];
    fill(cats, ids.map((id) => h('button', { class: 'cat' + (kat === id ? ' on' : ''), onclick: () => { kat = id; draw(); } },
      h('div', { class: 'ic', style: kat === id ? { background: WARNA[id] } : {} }, ico(id)), PENDEK[id])));
    cta.disabled = !n;
  }
  const tekan = (k) => {
    if (k === '⌫') angka = angka.slice(0, -1);
    else if (angka.length < 11) angka = (angka + k).replace(/^0+/, '');
    draw();
  };
  function simpan() {
    const n = Number(angka || 0);
    if (!n) return;
    const baru = { id: uid(), tanggal: tglIn.value || today(), ket: ketIn.value.trim() || namaKat(kat),
      jumlah: (arah === 'masuk' ? 1 : -1) * n, kat, akun: akunSel.value, manual: true };
    state.txs.push(baru); state.lastAkun = akunSel.value; upsertTx([baru]); closeSheet(); animate = true; render();
    toast(`${arah === 'masuk' ? '+' : '−'}${rp(n).replace('-', '')} tercatat`);
  }
  onKey = (e) => {
    if (/^[0-9]$/.test(e.key)) tekan(e.key);
    else if (e.key === 'Backspace') tekan('⌫');
    else if (e.key === 'Enter') simpan();
  };
  draw();
  openSheet((el) => fill(el, toggle, amountEl, cats,
    h('div', { class: 'meta-row' }, tglIn, akunSel, ketIn),
    h('div', { class: 'keys' }, ['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0', '⌫'].map((k) =>
      h('button', { onclick: () => tekan(k), 'aria-label': k === '⌫' ? 'Hapus angka' : k }, k))),
    cta));
}

// ================= Riwayat =================
let rView = today().slice(0, 7), rFilter = 'semua', rCari = '';
function riwayat(root) {
  const kini = today().slice(0, 7);
  const start = rView + '-01', end = akhirBulan(rView);
  const semua = state.txs.filter((t) => t.tanggal >= start && t.tanggal <= end);
  const masuk = semua.filter((t) => t.jumlah > 0 && t.kat !== 'transfer').reduce((a, t) => a + t.jumlah, 0);
  const keluar = -semua.filter((t) => t.jumlah < 0 && t.kat !== 'transfer').reduce((a, t) => a + t.jumlah, 0);
  const months = [];
  for (let k = 5; k >= 0; k--) {
    const ym = bulanKe(kini, -k), tx = state.txs.filter((x) => x.tanggal.startsWith(ym) && x.kat !== 'transfer');
    months.push({ key: ym, label: BLN[Number(ym.slice(5)) - 1],
      masuk: tx.filter((x) => x.jumlah > 0).reduce((a, x) => a + x.jumlah, 0), keluar: -tx.filter((x) => x.jumlah < 0).reduce((a, x) => a + x.jumlah, 0) });
  }
  // Pengeluaran per kategori bulan ini
  const perKat = {};
  semua.filter((t) => t.jumlah < 0 && t.kat !== 'transfer').forEach((t) => { perKat[t.kat] = (perKat[t.kat] || 0) - t.jumlah; });
  const katList = Object.entries(perKat).sort((a, b) => b[1] - a[1]);
  const maxKat = katList.length ? katList[0][1] : 1;

  const listBox = h('div');
  function drawList() {
    let list = semua;
    if (rFilter === 'keluar') list = list.filter((t) => t.jumlah < 0 && t.kat !== 'transfer');
    else if (rFilter === 'masuk') list = list.filter((t) => t.jumlah > 0 && t.kat !== 'transfer');
    else if (rFilter !== 'semua') list = list.filter((t) => t.kat === rFilter);
    if (rCari) { const q = rCari.toLowerCase(); list = list.filter((t) => t.ket.toLowerCase().includes(q)); }
    list = [...list].sort((a, b) => (a.tanggal < b.tanggal ? 1 : a.tanggal > b.tanggal ? -1 : 0));
    const groups = [];
    for (const t of list.slice(0, 400)) {
      if (!groups.length || groups.at(-1).tg !== t.tanggal) groups.push({ tg: t.tanggal, items: [], tot: 0 });
      groups.at(-1).items.push(t); if (t.kat !== 'transfer') groups.at(-1).tot += t.jumlah;
    }
    fill(listBox, list.length ? groups.map((g) => [
      h('div', { class: 'day' }, hariPanjang(g.tg), h('span', {}, g.tot ? (g.tot > 0 ? '+' : '−') + sk(Math.abs(g.tot)) : '')),
      g.items.map(barisTx)]) : h('div', { class: 'empty' }, 'Tidak ada transaksi'));
  }
  drawList();
  const filters = h('div', { class: 'filters' });
  function drawFilters() {
    fill(filters, [['semua', 'Semua'], ['keluar', 'Keluar'], ['masuk', 'Masuk'], ...katList.slice(0, 5).map(([id]) => [id, PENDEK[id] || id])].map(([id, nm]) =>
      h('button', { class: rFilter === id ? 'on' : '', onclick: () => { rFilter = id; drawFilters(); drawList(); } }, nm)));
  }
  drawFilters();

  fill(root, h('div', { class: 'wrap' },
    A(h('div', { class: 'head' }, h('h1', {}, 'Riwayat')), 0),
    A(h('div', { class: 'month' },
      h('button', { class: 'press', 'aria-label': 'Bulan sebelumnya', onclick: () => { rView = bulanKe(rView, -1); rFilter = 'semua'; animate = true; render(); } }, ico('prev')),
      h('b', {}, BULAN[Number(rView.slice(5)) - 1] + ' ' + rView.slice(0, 4)),
      h('button', { class: 'press', 'aria-label': 'Bulan berikutnya', disabled: rView >= kini, onclick: () => { rView = bulanKe(rView, 1); rFilter = 'semua'; animate = true; render(); } }, ico('next'))), 1),
    A(h('div', { class: 'sum2' },
      h('div', { class: 'card' }, h('div', { class: 'k' }, 'Masuk'), h('div', { class: 'v', style: { color: 'var(--green)' } }, num(masuk, sk))),
      h('div', { class: 'card' }, h('div', { class: 'k' }, 'Keluar'), h('div', { class: 'v', style: { color: 'var(--red)' } }, num(keluar, sk)))), 2),
    A(h('div', { class: 'card', style: { marginTop: '12px' } },
      C.arusKas(months, rView, (ym) => { rView = ym; rFilter = 'semua'; render(); }),
      h('div', { class: 'legend2' }, h('span', {}, 'Masuk'), h('span', { class: 'o' }, 'Keluar'))), 3),
    katList.length ? A(h('div', { class: 'card catbars', style: { marginTop: '12px' } }, katList.slice(0, 6).map(([id, v], k) =>
      h('button', { class: 'cb press', style: { width: '100%', textAlign: 'left' }, onclick: () => { rFilter = rFilter === id ? 'semua' : id; drawFilters(); drawList(); } },
        h('div', { class: 'ic', style: { background: WARNA[id] || WARNA.lain } }, ico(id)),
        h('div', {}, h('div', { class: 'nm' }, namaKat(id)), h('div', { class: 'trk' }, h('i', { style: { width: (v / maxKat) * 100 + '%', background: WARNA[id] || WARNA.lain, animationDelay: k * 70 + 'ms' } }))),
        h('div', { class: 'v' }, sk(v))))), 4) : null,
    A(h('input', { class: 'search', type: 'search', placeholder: 'Cari transaksi', value: rCari, oninput: (e) => { rCari = e.target.value; drawList(); } }), 5),
    A(filters, 6),
    A(h('div', { class: 'card', style: { marginTop: '12px', paddingTop: '4px' } }, listBox), 7)));
}

// ================= Impor =================
let iAkun = null, iFile = null, iHasil = null, iBaca = false;
function impor(root) {
  if (!iAkun) iAkun = state.lastAkun;
  const fileIn = h('input', { type: 'file', accept: '.pdf,.csv,.txt,application/pdf,text/csv', hidden: true, onchange: (e) => pilih(e.target.files[0]) });
  const pw = h('input', { class: 'field', type: 'password', placeholder: 'Kata sandi PDF', autocomplete: 'off' });
  function pilih(f) {
    if (!f) return;
    iFile = f; iHasil = null; render();
    if (!/\.pdf$/i.test(f.name)) baca();
  }
  async function baca(teks) {
    const sandi = document.querySelector('#pw')?.value;
    iBaca = true; render();
    try {
      let txs;
      const y = new Date().getFullYear();
      if (teks != null) txs = fromText(teks, y);
      else if (/\.pdf$/i.test(iFile.name)) txs = L.parseStatement(await pdfText(iFile, sandi), y);
      else txs = fromText(await iFile.text(), y);
      if (!txs.length) { toast('Tidak ada transaksi terbaca'); return; }
      const tagged = txs.map((t) => ({ ...t, akun: iAkun }));
      const baru = new Set(L.mergeTransactions(state.txs, tagged));
      iHasil = { dup: tagged.length - baru.size, items: tagged.filter((t) => baru.has(t)).map((t) => ({ ...t, id: uid(), kat: L.categorize(t, state.rules, iAkun) })) };
    } catch (e) {
      toast(e && e.name === 'PasswordException' ? 'Kata sandi PDF salah' : 'Gagal membaca file');
    } finally { iBaca = false; render(); }
  }
  pw.id = 'pw';

  const drop = h('label', { class: 'drop press' },
    fileIn, h('div', { class: 'ic' }, ico(iFile ? 'file' : 'import')),
    h('b', {}, iFile ? iFile.name : 'Pilih e-statement'), h('span', {}, iFile ? 'Ketuk untuk ganti' : 'PDF atau CSV · bisa juga diseret ke sini'));
  drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('over'); });
  drop.addEventListener('dragleave', () => drop.classList.remove('over'));
  drop.addEventListener('drop', (e) => { e.preventDefault(); drop.classList.remove('over'); pilih(e.dataTransfer.files[0]); });

  let hasil = null;
  if (iHasil) {
    const it = iHasil.items;
    const masuk = it.filter((t) => t.jumlah > 0 && t.kat !== 'transfer').reduce((a, t) => a + t.jumlah, 0);
    const keluar = -it.filter((t) => t.jumlah < 0 && t.kat !== 'transfer').reduce((a, t) => a + t.jumlah, 0);
    const perKat = {};
    it.filter((t) => t.jumlah < 0 && t.kat !== 'transfer').forEach((t) => { perKat[t.kat] = (perKat[t.kat] || 0) - t.jumlah; });
    const kl = Object.entries(perKat).sort((a, b) => b[1] - a[1]);
    hasil = [
      A(h('div', { class: 'sec' }, h('h2', {}, `${it.length} transaksi baru`), iHasil.dup ? h('span', { class: 'link' }, `${iHasil.dup} sudah ada`) : null), 0),
      A(h('div', { class: 'sum2', style: { marginTop: 0 } },
        h('div', { class: 'card' }, h('div', { class: 'k' }, 'Masuk'), h('div', { class: 'v', style: { color: 'var(--green)' } }, num(masuk, sk))),
        h('div', { class: 'card' }, h('div', { class: 'k' }, 'Keluar'), h('div', { class: 'v', style: { color: 'var(--red)' } }, num(keluar, sk)))), 1),
      kl.length ? A(h('div', { class: 'card catbars', style: { marginTop: '12px' } }, kl.slice(0, 6).map(([id, v], k) =>
        h('div', { class: 'cb' }, h('div', { class: 'ic', style: { background: WARNA[id] || WARNA.lain } }, ico(id)),
          h('div', {}, h('div', { class: 'nm' }, namaKat(id)), h('div', { class: 'trk' }, h('i', { style: { width: (v / kl[0][1]) * 100 + '%', background: WARNA[id] || WARNA.lain, animationDelay: k * 70 + 'ms' } }))),
          h('div', { class: 'v' }, sk(v))))), 2) : null,
      A(h('button', { class: 'cta sun', disabled: !it.length, onclick: () => {
        state.txs.push(...it); upsertTx(it); toast(`${it.length} transaksi masuk`); iHasil = null; iFile = null; go('beranda');
      } }, `Simpan ${it.length} transaksi`), 3),
      A(h('button', { class: 'ghost', onclick: () => { iHasil = null; iFile = null; render(); } }, 'Batal'), 4),
    ];
  }

  fill(root, h('div', { class: 'wrap' },
    A(h('div', { class: 'head' }, h('h1', {}, 'Impor')), 0),
    A(h('div', { class: 'accs' }, akunAktif().map((a) => h('button', { class: 'acc press' + (iAkun === a.id ? ' on' : ''), onclick: () => {
      iAkun = a.id; state.lastAkun = a.id; save(); if (iHasil) iHasil.items.forEach((t) => { t.akun = a.id; t.kat = L.categorize(t, state.rules, a.id); }); render();
    } }, h('i', { style: { background: a.warna } }), a.nama))), 1),
    A(h('div', { style: { marginTop: '10px' } }, drop), 2),
    iFile && /\.pdf$/i.test(iFile.name) && !iHasil ? A(h('div', {}, pw, h('button', { class: 'cta', disabled: iBaca, onclick: () => baca() },
      iBaca ? h('span', { class: 'spin' }) : 'Baca')), 3) : null,
    !iFile && !iHasil ? A(h('button', { class: 'ghost', style: { marginTop: '12px' }, onclick: () => tempel(baca) }, 'Tempel teks mutasi'), 3) : null,
    hasil));
}
function tempel(baca) {
  const ta = h('textarea', { class: 'field', placeholder: 'Tempel teks mutasi di sini' });
  openSheet((el) => fill(el, h('h3', {}, 'Tempel teks'), ta,
    h('button', { class: 'cta', onclick: () => { const v = ta.value; closeSheet(); if (v.trim()) baca(v); } }, 'Baca')));
  setTimeout(() => ta.focus(), 350);
}
function fromText(text, y) {
  const rows = L.parseCSV(text);
  const m = L.guessMapping(rows);
  const viaCsv = m ? L.rowsToTransactions(rows, m, y) : [];
  return viaCsv.length ? viaCsv : L.parseStatement(text, y);
}
async function pdfText(fl, password) {
  const lib = window.pdfjsLib;
  if (!lib) throw new Error('Pembaca PDF belum termuat');
  lib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  const doc = await lib.getDocument({ data: new Uint8Array(await fl.arrayBuffer()), password: password || undefined }).promise;
  const pages = [];
  for (let i = 1; i <= doc.numPages; i++) pages.push((await (await doc.getPage(i)).getTextContent()).items);
  return L.pdfLines(pages);
}

// ================= Atur =================
const GRUP = [
  ['Gaji', [['gaji', 'Gaji per bulan'], ['tanggalGajian', 'Tanggal gajian', 'hari'], ['thr', 'THR + gaji ke-13']]],
  ['Tabungan DP', [['uangAwal', 'Uang awal'], ['setoranDP', 'Setoran per bulan'], ['transport', 'Transport'], ['mulaiKredit', 'Mulai kredit', 'date']]],
  ['Biaya hidup', [['kost', 'Kost'], ['makan', 'Makan'], ['pulsa', 'Pulsa & lain-lain'], ['kuliahSemester', 'Kuliah per semester']]],
  ['Kredit mobil', [['hargaMobil', 'Harga mobil'], ['dp', 'DP'], ['bungaFlat', 'Bunga flat / tahun', 'persen'], ['tenor', 'Tenor', 'bulan'],
    ['tanggalCicilan', 'Jatuh tempo', 'hari'], ['adminLeasing', 'Admin leasing'], ['inspeksi', 'Inspeksi'], ['servisAwal', 'Servis awal'], ['targetDaruratX', 'Dana darurat', 'kali']]],
  ['Biaya mobil', [['parkir', 'Parkir'], ['kmBulan', 'Km per bulan', 'km'], ['kmPerLiter', 'Km per liter', 'km'], ['hargaBensin', 'Bensin / liter'],
    ['pajak', 'Pajak tahunan'], ['bulanPajak', 'Bulan pajak', 'bln'], ['servis', 'Servis / tahun'], ['cadanganMobil', 'Cadangan / bulan']]],
];
function tampil(v, jenis) {
  if (jenis === 'date') return tgl(v, true);
  if (jenis === 'persen') return (v * 100).toLocaleString('id-ID', { maximumFractionDigits: 2 }) + '%';
  if (jenis === 'hari') return 'tgl ' + v;
  if (jenis === 'bulan') return v + ' bln';
  if (jenis === 'kali') return v + '× cicilan';
  if (jenis === 'km') return v.toLocaleString('id-ID');
  if (jenis === 'bln') return BULAN[v - 1] || v;
  return rp(v);
}
function ubah(k, label, jenis) {
  const isDate = jenis === 'date';
  const awal = isDate ? state.input[k] : jenis === 'persen' ? String(state.input[k] * 100).replace('.', ',') : Number(state.input[k]).toLocaleString('id-ID');
  const inp = h('input', { class: 'bigin', type: isDate ? 'date' : 'text', inputmode: isDate ? null : 'decimal', value: awal });
  const simpan = () => {
    let v;
    if (isDate) { if (!inp.value) return; v = inp.value; }
    else { v = L.parseAmount(inp.value); if (v == null || v < 0) return toast('Angka tidak valid'); if (jenis === 'persen') v /= 100; }
    state.input[k] = v; simpanSetelan(); closeSheet(); render(); toast(label + ' diperbarui');
  };
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') simpan(); });
  openSheet((el) => fill(el, h('h3', {}, label), inp, h('button', { class: 'cta', onclick: simpan }, 'Simpan')));
  setTimeout(() => { inp.focus(); if (!isDate) inp.select(); }, 350);
}
function aturan() {
  const box = h('div');
  const draw = () => fill(box, state.rules.map((r, idx) => h('div', { class: 'rule' },
    h('input', { value: r.kata, 'aria-label': 'Kata kunci', onchange: (e) => { r.kata = e.target.value.trim(); simpanSetelan(); } }),
    h('select', { 'aria-label': 'Kategori', onchange: (e) => { r.ke = e.target.value; simpanSetelan(); } },
      [...L.KANTONG.map((k) => k.id), ...L.SUMBER_MASUK.map((k) => k.id), 'transfer'].map((id) => h('option', { value: id, selected: r.ke === id }, namaKat(id)))),
    h('button', { 'aria-label': 'Hapus aturan', onclick: () => { state.rules.splice(idx, 1); simpanSetelan(); draw(); } }, '×'))));
  draw();
  openSheet((el) => fill(el, h('h3', {}, 'Aturan kategori'), h('div', { class: 'sub' }, 'Kata di keterangan mutasi → kategori'), box,
    h('button', { class: 'ghost', onclick: () => { state.rules.push({ kata: '', ke: 'harian' }); simpanSetelan(); draw(); } }, '+ Tambah'),
    h('button', { class: 'cta', onclick: () => {
      const ubahan = []; state.txs.forEach((x) => { if (x.manual) return; const k = L.categorize(x, state.rules, x.akun); if (k !== x.kat) { x.kat = k; ubahan.push(x); } }); if (ubahan.length) upsertTx(ubahan); closeSheet(); render(); toast(ubahan.length + ' transaksi diperbarui');
    } }, 'Terapkan ke semua transaksi')));
}
function atur(root) {
  const t = today(), plan = L.alokasi(state.input, t);
  const keJago = L.KANTONG.filter((k) => !k.mingguan && plan[k.id] > 0);
  const total = keJago.reduce((a, k) => a + plan[k.id], 0);
  const item = (l, r, fn, dot) => h('button', { class: 'item press', onclick: fn },
    h('span', { class: 'l' }, dot ? h('i', { class: 'dot', style: { background: dot } }) : null, l), h('span', { class: 'r' }, r, fn ? ico('next') : null));
  let n = 0;
  fill(root, h('div', { class: 'wrap' },
    A(h('div', { class: 'head' }, h('h1', {}, 'Atur')), n++),
    emailAkun ? A(h('div', { class: 'list', style: { marginBottom: '6px' } },
      item(emailAkun, Cloud.menunggu() ? Cloud.menunggu() + ' belum terkirim' : 'tersinkron', null, Cloud.menunggu() ? 'var(--sun)' : 'var(--green)'),
      item('Keluar', '', keluar)), n++) : null,
    A(h('div', { class: 'sec', style: { marginTop: '4px' } }, h('h2', {}, 'Tiap gajian'), h('span', { class: 'link' }, 'transfer terjadwal')), n++),
    A(h('div', { class: 'list' },
      item(`Livin' → Jago · tgl ${state.input.tanggalGajian}`, rp(total)),
      keJago.map((k) => item(k.nama, rp(plan[k.id]), null, WARNA[k.id])),
      item("Tetap di Livin'", rp(state.input.gaji - total), null, '#253058')), n++),
    GRUP.map(([judul, fields]) => [
      A(h('div', { class: 'sec' }, h('h2', {}, judul)), n++),
      A(h('div', { class: 'list' }, fields.map(([k, l, j]) => item(l, tampil(state.input[k], j), () => ubah(k, l, j)))), n++)]),
    A(h('div', { class: 'sec' }, h('h2', {}, 'Lainnya')), n++),
    A(h('div', { class: 'list' },
      item('Aturan kategori', state.rules.length + ' aturan', aturan),
      item('Unduh cadangan', '', () => {
        const a = h('a', { href: URL.createObjectURL(new Blob([JSON.stringify(state)], { type: 'application/json' })), download: `rencana-keuangan-${today()}.json` });
        document.body.append(a); a.click(); a.remove();
      }),
      h('label', { class: 'item press', style: { cursor: 'pointer' } }, h('span', { class: 'l' }, 'Pulihkan cadangan'), h('span', { class: 'r' }, ico('next')),
        h('input', { type: 'file', accept: '.json', hidden: true, onchange: async (e) => {
          try {
            const d = JSON.parse(await e.target.files[0].text());
            if (!d || !Array.isArray(d.txs)) throw new Error();
            localStorage.setItem(KEY, JSON.stringify(d)); state = load(); Cloud.antre({ op: 'delall' }); upsertTx(state.txs); simpanSetelan(); render(); toast('Data dipulihkan');
          } catch { toast('File cadangan tidak valid'); }
        } })),
      item('Hapus semua transaksi', state.txs.length + '', () => openSheet((el) => fill(el,
        h('h3', {}, `Hapus ${state.txs.length} transaksi?`), h('div', { class: 'sub' }, 'Angka rencana tetap. Unduh cadangan dulu kalau perlu.'),
        h('button', { class: 'cta', style: { background: 'var(--red)', color: '#fff' }, onclick: () => { state.txs = []; save(); Cloud.antre({ op: 'delall' }); closeSheet(); render(); toast('Transaksi dihapus'); } }, 'Hapus'),
        h('button', { class: 'ghost', onclick: closeSheet }, 'Batal'))))), n++)));
}

// ================= Akun & sinkron =================
const nav = document.querySelector('.nav');
let emailAkun = null;

function layarMasuk(pesan) {
  nav.hidden = true;
  const email = h('input', { class: 'field', type: 'email', placeholder: 'Email', autocomplete: 'email', id: 'login-email' });
  const pass = h('input', { class: 'field', type: 'password', placeholder: 'Kata sandi (min. 6 huruf)', autocomplete: 'current-password', id: 'login-pass' });
  const info = h('p', { class: 'login-info' }, pesan || '');
  const tombol = (label, cls, fn) => h('button', { class: cls, onclick: async (e) => {
    const b = e.currentTarget; if (b.disabled) return;
    if (!email.value.includes('@') || pass.value.length < 6) { info.textContent = 'Isi email dan kata sandi minimal 6 huruf.'; return; }
    b.disabled = true; const teks = b.textContent; b.replaceChildren(h('span', { class: 'spin' }));
    try { await fn(); } finally { b.disabled = false; b.textContent = teks; }
  } }, label);
  const terjemah = (m) => /Invalid login/i.test(m) ? 'Email atau kata sandi salah.' : /not confirmed/i.test(m) ? 'Email belum dikonfirmasi. Buka link di email dulu.'
    : /already registered/i.test(m) ? 'Email sudah terdaftar. Tinggal masuk.' : /rate limit/i.test(m) ? 'Terlalu sering mencoba. Tunggu sebentar.' : m;
  fill(view, h('div', { class: 'login wrap' },
    h('div', { class: 'login-logo a', style: { '--i': 0 } }, ico('dp')),
    h('h1', { class: 'a', style: { '--i': 1 } }, 'Rencana keuangan'),
    h('p', { class: 'login-sub a', style: { '--i': 2 } }, 'Masuk supaya data tersimpan online dan sama di semua perangkat.'),
    h('div', { class: 'a', style: { '--i': 3 } }, email, pass),
    h('div', { class: 'a', style: { '--i': 4 } },
      tombol('Masuk', 'cta sun', async () => {
        const { error } = await Cloud.sb.auth.signInWithPassword({ email: email.value.trim(), password: pass.value });
        if (error) info.textContent = terjemah(error.message); else mulai();
      }),
      tombol('Buat akun baru', 'ghost', async () => {
        const { data, error } = await Cloud.sb.auth.signUp({ email: email.value.trim(), password: pass.value, options: { emailRedirectTo: location.origin + location.pathname } });
        if (error) info.textContent = terjemah(error.message);
        else if (data.session) mulai();
        else info.textContent = 'Cek email Anda dan buka link konfirmasinya, lalu kembali ke sini dan tekan Masuk.';
      })),
    info));
  view.classList.add('enter');
}

async function sinkron() {
  await Cloud.flush();
  const r = await Cloud.tarik();
  if (!r) return false;
  if (!r.pengaturan) Cloud.antre({ op: 'set', input: state.input, rules: state.rules });
  else {
    state.input = { ...L.DEFAULT_INPUT, ...(r.pengaturan.input || {}) };
    if (Array.isArray(r.pengaturan.rules) && r.pengaturan.rules.length) state.rules = r.pengaturan.rules;
  }
  if (!r.txs.length && state.txs.length) Cloud.antre({ op: 'ups', rows: state.txs });
  else if (Cloud.menunggu() === 0) state.txs = r.txs;
  save();
  return true;
}

async function mulai() {
  const { data: { session } } = await Cloud.sb.auth.getSession();
  if (!session) return layarMasuk();
  emailAkun = session.user.email;
  nav.hidden = false; animate = true; render();
  if (await sinkron()) render();
}

async function keluar() {
  await Cloud.flush();
  if (Cloud.menunggu()) { toast('Masih ada perubahan yang belum terkirim. Sambungkan internet dulu.'); return; }
  await Cloud.sb.auth.signOut();
  localStorage.removeItem(KEY); state = load(); emailAkun = null; closeSheet(); layarMasuk('Anda sudah keluar.');
}

document.addEventListener('visibilitychange', async () => {
  if (document.visibilityState === 'visible' && emailAkun && sheet.hidden && await sinkron()) render();
});
window.addEventListener('online', () => Cloud.flush());

if (Cloud.sb) mulai(); else render();
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});

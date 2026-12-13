// Perhitungan rencana dan pembaca mutasi bank. Tanpa DOM, supaya bisa diuji di Node.

// Angka contoh untuk akun baru. Angka asli pengguna disimpan di akunnya (tabel pengaturan),
// bukan di kode, karena kode ini ikut di-hosting publik. Ubah lewat menu Atur.
export const DEFAULT_INPUT = {
  hargaMobil: 100000000,
  dp: 25000000,
  bungaFlat: 0.08,
  tenor: 48,
  gaji: 6000000,
  thr: 6000000,
  kuliahSemester: 0,
  kost: 1000000,
  parkir: 300000,
  makan: 1500000,
  pulsa: 300000,
  kmBulan: 600,
  kmPerLiter: 10,
  hargaBensin: 12500,
  pajak: 2500000,
  servis: 2000000,
  cadanganMobil: 200000,
  targetDaruratX: 3,
  tanggalGajian: 25,
  tanggalCicilan: 5,
  bulanPajak: 1, // 1-12
  // Fase nabung: sebelum mulaiKredit tidak ada biaya mobil.
  mulaiNabung: '2027-01-01',
  mulaiKredit: '2027-12-01',
  uangAwal: 0,
  setoranDP: 1500000,
  transport: 0,
  adminLeasing: 2000000,
  inspeksi: 500000,
  servisAwal: 2000000,
};

// Sama dengan sheet "Tabungan DP" B4: biaya awal + dana darurat (x cicilan).
export function targetTabungan(i) {
  return i.dp + i.adminLeasing + i.inspeksi + i.servisAwal + i.targetDaruratX * cicilan(i);
}

export const KANTONG = [
  { id: 'dp', nama: 'Tabungan DP', dikunci: true },
  { id: 'cicilan', nama: 'Cicilan Adira', dikunci: true },
  { id: 'kuliah', nama: 'Tabungan kuliah', dikunci: true },
  { id: 'mobil', nama: 'Dana mobil', dikunci: true },
  { id: 'kost', nama: 'Kost', dikunci: true },
  { id: 'parkir', nama: 'Parkir', dikunci: true },
  { id: 'bensin', nama: 'Bensin', dikunci: false, mingguan: true },
  { id: 'transport', nama: 'Transport (ojol, KRL)', dikunci: false, mingguan: true },
  { id: 'harian', nama: 'Makan & harian', dikunci: false, mingguan: true },
  { id: 'darurat', nama: 'Dana darurat', dikunci: true },
  // Tidak ada di rencana (target 0): bayar SPinjam, SPayLater, Kredivo, dll.
  { id: 'utang', nama: 'Bayar pinjol / paylater', dikunci: false },
];

export const SUMBER_MASUK = [
  { id: 'gaji', nama: 'Gaji' },
  { id: 'grab', nama: 'Grab' },
  { id: 'site', nama: 'Uang site' },
  { id: 'thr', nama: 'THR / gaji ke-13' },
  { id: 'pinjaman', nama: 'Pencairan pinjol / paylater' },
  { id: 'lain', nama: 'Lainnya' },
];

export function cicilan(i) {
  const pokok = i.hargaMobil - i.dp;
  return (pokok + (pokok * i.bungaFlat * i.tenor) / 12) / i.tenor;
}

export function fase(i, tanggal) {
  return tanggal && tanggal < i.mulaiKredit ? 'nabung' : 'kredit';
}

// Fase kredit: sama persis dengan sheet "Alokasi gaji".
// Fase nabung: tanpa biaya mobil; Tabungan DP sesuai sheet "Tabungan DP".
export function alokasi(i, tanggal = null) {
  if (fase(i, tanggal) === 'nabung') {
    const n = {
      dp: i.setoranDP,
      kuliah: Math.max(0, 2 * i.kuliahSemester - i.thr) / 12,
      kost: i.kost,
      transport: i.transport,
      harian: i.makan + i.pulsa,
    };
    n.darurat = i.gaji - Object.values(n).reduce((s, v) => s + v, 0);
    return n;
  }
  const a = {
    cicilan: cicilan(i),
    kuliah: Math.max(0, 2 * i.kuliahSemester - i.thr) / 12,
    mobil: (i.pajak + i.servis) / 12 + i.cadanganMobil,
    kost: i.kost,
    parkir: i.parkir,
    bensin: (i.kmBulan / i.kmPerLiter) * i.hargaBensin,
    harian: i.makan + i.pulsa,
  };
  a.darurat = i.gaji - Object.values(a).reduce((s, v) => s + v, 0);
  return a;
}

// ---------- Mutasi bank ----------

// "1.234.567,89", "1,234,567.89", "Rp 50.000", "-50000", "50,000.00 CR", "(50.000)"
export function parseAmount(raw) {
  if (raw == null) return null;
  let s = String(raw).trim();
  if (!s) return null;
  let sign = 1;
  if (/\b(DB|D|DEBIT)\s*$/i.test(s)) { sign = -1; s = s.replace(/\b(DB|D|DEBIT)\s*$/i, ''); }
  else if (/\b(CR|K|C|KREDIT|CREDIT)\s*$/i.test(s)) { s = s.replace(/\b(CR|K|C|KREDIT|CREDIT)\s*$/i, ''); }
  if (/^\(.*\)$/.test(s.trim())) { sign = -sign; s = s.trim().slice(1, -1); }
  s = s.replace(/rp\.?/i, '').replace(/\s/g, '');
  if (s.startsWith('-')) { sign = -sign; s = s.slice(1); }
  if (s.startsWith('+')) s = s.slice(1);
  if (!/^[\d.,]+$/.test(s)) return null;
  const lastDot = s.lastIndexOf('.');
  const lastComma = s.lastIndexOf(',');
  let dec = '';
  if (lastDot >= 0 && lastComma >= 0) dec = lastDot > lastComma ? '.' : ',';
  else if (lastComma >= 0) dec = /,\d{1,2}$/.test(s) && (s.match(/,/g) || []).length === 1 ? ',' : '';
  else if (lastDot >= 0) dec = /\.\d{1,2}$/.test(s) && (s.match(/\./g) || []).length === 1 ? '.' : '';
  let intPart = s, frac = '';
  if (dec) { const k = s.lastIndexOf(dec); intPart = s.slice(0, k); frac = s.slice(k + 1); }
  intPart = intPart.replace(/[.,]/g, '');
  const n = Number(intPart + (frac ? '.' + frac : ''));
  return Number.isFinite(n) ? sign * n : null;
}

// "25/12/2026", "25-12-26", "2026-12-25", "25/12" (tahun dari fallbackYear). Hasil "YYYY-MM-DD".
export function parseDate(raw, fallbackYear) {
  if (raw == null) return null;
  const s = String(raw).trim();
  let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (m) return fmt(+m[1], +m[2], +m[3]);
  m = s.match(/^(\d{1,2})[-/.](\d{1,2})(?:[-/.](\d{2,4}))?/);
  if (m) {
    let y = m[3] ? +m[3] : fallbackYear;
    if (!y) return null;
    if (y < 100) y += 2000;
    return fmt(y, +m[2], +m[1]);
  }
  const bulan = { jan: 1, feb: 2, mar: 3, apr: 4, mei: 5, may: 5, jun: 6, jul: 7, agu: 8, aug: 8, ags: 8, sep: 9, okt: 10, oct: 10, nov: 11, des: 12, dec: 12 };
  m = s.match(/^(\d{1,2})\s+([a-z]{3})[a-z]*\s+(\d{4})/i);
  if (m && bulan[m[2].toLowerCase()]) return fmt(+m[3], bulan[m[2].toLowerCase()], +m[1]);
  return null;
  function fmt(y, mo, d) {
    if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
    return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  }
}

export function detectDelimiter(text) {
  const lines = text.split(/\r?\n/).filter((l) => l.trim()).slice(0, 20);
  let best = ',', bestScore = -1;
  for (const d of [',', ';', '\t', '|']) {
    const counts = lines.map((l) => splitLine(l, d).length);
    const common = mode(counts);
    const score = common > 1 ? counts.filter((c) => c === common).length * common : 0;
    if (score > bestScore) { best = d; bestScore = score; }
  }
  return best;
}

function mode(arr) {
  const m = new Map();
  for (const v of arr) m.set(v, (m.get(v) || 0) + 1);
  let best = 0, bc = -1;
  for (const [v, c] of m) if (c > bc || (c === bc && v > best)) { best = v; bc = c; }
  return best;
}

export function splitLine(line, d) {
  const out = [];
  let cur = '', q = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (q) {
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') q = false;
      else cur += ch;
    } else if (ch === '"') q = true;
    else if (ch === d) { out.push(cur.trim()); cur = ''; }
    else cur += ch;
  }
  out.push(cur.trim());
  return out;
}

export function parseCSV(text) {
  const d = detectDelimiter(text);
  return text.split(/\r?\n/).filter((l) => l.trim()).map((l) => splitLine(l, d));
}

const HEAD = {
  tanggal: /^(tgl|tanggal|date|tanggal transaksi|posting date|trx date)/i,
  ket: /(keterangan|deskripsi|description|uraian|remark|narasi|detail)/i,
  debit: /^(debit|debet|db|mutasi debet|pengeluaran|keluar)\b/i,
  kredit: /^(kredit|credit|cr|mutasi kredit|pemasukan|masuk)\b/i,
  jumlah: /^(jumlah|nominal|amount|mutasi|nilai)\b/i,
  saldo: /^(saldo|balance)/i,
};

// Cari baris judul kolom dan tebak kolomnya. Kembalikan {headerRow, map} atau null.
export function guessMapping(rows) {
  for (let r = 0; r < Math.min(rows.length, 30); r++) {
    const map = {};
    rows[r].forEach((cell, c) => {
      for (const [k, re] of Object.entries(HEAD)) {
        if (map[k] == null && re.test(cell.trim())) { map[k] = c; break; }
      }
    });
    if (map.tanggal != null && map.ket != null && (map.jumlah != null || map.debit != null || map.kredit != null)) {
      return { headerRow: r, map };
    }
  }
  return null;
}

// Ubah baris CSV jadi transaksi {tanggal, ket, jumlah} (jumlah negatif = keluar).
export function rowsToTransactions(rows, { headerRow, map }, fallbackYear) {
  const out = [];
  for (let r = headerRow + 1; r < rows.length; r++) {
    const row = rows[r];
    const tanggal = parseDate(row[map.tanggal], fallbackYear);
    if (!tanggal) continue; // baris saldo awal, total, catatan kaki
    let jumlah = null;
    if (map.jumlah != null) jumlah = parseAmount(row[map.jumlah]);
    else {
      const db = map.debit != null ? parseAmount(row[map.debit]) : null;
      const cr = map.kredit != null ? parseAmount(row[map.kredit]) : null;
      if (db) jumlah = -Math.abs(db);
      else if (cr) jumlah = Math.abs(cr);
    }
    if (!jumlah) continue;
    out.push({ tanggal, ket: (row[map.ket] || '').replace(/\s+/g, ' ').trim(), jumlah });
  }
  return out;
}

// Teks PDF/teks tempelan dari e-statement: tiap baris yang diawali tanggal adalah satu
// transaksi; baris tanpa tanggal di bawahnya adalah sambungan keterangan.
// Tanda (+/-) diambil dari penanda CR/DB atau +/-, kalau tidak ada dari selisih saldo.
const DATE_START = /^(\d{1,2}[-/.]\d{1,2}(?:[-/.]\d{2,4})?|\d{4}-\d{2}-\d{2}|\d{1,2}\s+[A-Za-z]{3}[a-z]*\s+\d{4})\b/;
const AMOUNT = /([-+]?\s?(?:Rp\.?\s?)?\d{1,3}(?:[.,]\d{3})+(?:[.,]\d{2})?|[-+]?\d+[.,]\d{2})(\s?(?:CR|DB|D|K)\b)?/gi;

export function parseStatementText(text, fallbackYear) {
  const lines = text.split(/\r?\n/).map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
  const raw = [];
  let saldoAwal = null;
  for (const line of lines) {
    const dm = line.match(DATE_START);
    if (!dm) {
      if (/saldo awal|opening balance|beginning balance/i.test(line)) {
        const am = [...line.matchAll(AMOUNT)];
        if (am.length) saldoAwal = parseAmount(am[am.length - 1][0]);
      } else if (raw.length && !/saldo akhir|closing balance|total|halaman|page/i.test(line)) {
        raw[raw.length - 1].ket += ' ' + line;
      }
      continue;
    }
    const tanggal = parseDate(dm[1], fallbackYear);
    if (!tanggal) continue;
    let rest = line.slice(dm[0].length).replace(/^\s*\d{1,2}:\d{2}(:\d{2})?/, '').trim();
    if (/saldo awal|opening balance/i.test(rest)) {
      const am = [...rest.matchAll(AMOUNT)];
      if (am.length) saldoAwal = parseAmount(am[am.length - 1][0]);
      continue;
    }
    const am = [...rest.matchAll(AMOUNT)];
    if (!am.length) continue;
    const firstAmt = am.length >= 2 ? am[am.length - 2] : am[am.length - 1];
    const ket = rest.slice(0, firstAmt.index).trim();
    const tok = am.length >= 2 ? am[am.length - 2][0] : am[am.length - 1][0];
    const saldo = am.length >= 2 ? parseAmount(am[am.length - 1][0]) : null;
    const val = parseAmount(tok);
    if (val == null) continue;
    let sign = null;
    if (/(DB|D)\s*$/i.test(tok) || /^\s*-/.test(tok)) sign = -1;
    else if (/(CR|K)\s*$/i.test(tok) || /^\s*\+/.test(tok)) sign = 1;
    raw.push({ tanggal, ket, nilai: Math.abs(val), sign, saldo });
  }
  let prev = saldoAwal;
  const out = [];
  for (const r of raw) {
    let sign = r.sign, cek = false;
    if (sign == null && prev != null && r.saldo != null) {
      const d = Math.round(r.saldo - prev);
      if (Math.abs(Math.abs(d) - Math.round(r.nilai)) <= 1) sign = d >= 0 ? 1 : -1;
    }
    if (sign == null) { sign = -1; cek = true; }
    if (r.saldo != null) prev = r.saldo;
    else if (prev != null) prev += sign * r.nilai;
    out.push({ tanggal: r.tanggal, ket: r.ket.trim(), jumlah: sign * r.nilai, ...(cek ? { cek: true } : {}) });
  }
  return out;
}

// E-statement yang satu transaksinya berupa blok baris dipisah baris kosong
// (mis. Livin' Mandiri): tanggal, keterangan dan jam di baris berbeda, lalu satu baris
// berakhiran "nominal saldo". Teks harus punya baris kosong antar blok (lihat pdfLines).
const ANCHOR = /^\s*(?:\d{1,5}\s+)?(.*?)\s*([+-]\s?\d{1,3}(?:[.,]\d{3})*[.,]\d{2}(?:\s?(?:CR|DB))?|\d{1,3}(?:[.,]\d{3})*[.,]\d{2}\s?(?:CR|DB))\s+(-?\d{1,3}(?:[.,]\d{3})*[.,]\d{2})\s*$/i;
const DATE_ANY = /\b(\d{1,2}\s+[A-Za-z]{3}[a-z]*\s+\d{4}|\d{1,2}[/-]\d{1,2}[/-]\d{4}|\d{4}-\d{2}-\d{2})\b/;
const TIME = /\b\d{1,2}:\d{2}(?::\d{2})?(?:\s?(?:WIB|WITA|WIT))?\b/g;

export function parseStatementBlocks(text, fallbackYear) {
  const out = [];
  for (const block of text.split(/\n\s*\n/)) {
    const lines = block.split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
    const ai = lines.findIndex((l) => ANCHOR.test(l));
    if (ai < 0) continue;
    const dl = lines.find((l) => DATE_ANY.test(l));
    if (!dl) continue;
    const tanggal = parseDate(dl.match(DATE_ANY)[1], fallbackYear);
    if (!tanggal) continue;
    const a = lines[ai].match(ANCHOR);
    const jumlah = parseAmount(a[2]);
    if (!jumlah) continue;
    const parts = lines.map((l, i) => (i === ai ? a[1] : l))
      .map((l) => l.replace(DATE_ANY, '').replace(TIME, '').replace(/\b\d{8,}\b/g, '').replace(/\s+/g, ' ').trim())
      .filter(Boolean);
    out.push({ tanggal, ket: parts.join(' '), jumlah });
  }
  return out;
}

// Ubah isi teks PDF (pdf.js getTextContent per halaman) jadi baris, dengan baris
// kosong di jarak antar baris yang lebih lebar dari biasanya dan di antara halaman.
export function pdfLines(pages) {
  const out = [];
  for (const items of pages) {
    const rows = [];
    for (const it of items) {
      if (!it.str || !it.str.trim()) continue;
      const y = it.transform[5], x = it.transform[4];
      let r = rows.find((l) => Math.abs(l.y - y) < 3);
      if (!r) rows.push((r = { y, parts: [] }));
      r.parts.push({ x, s: it.str });
    }
    rows.sort((a, b) => b.y - a.y);
    const gaps = rows.slice(1).map((r, i) => rows[i].y - r.y).sort((a, b) => a - b);
    const typical = gaps.length ? gaps[Math.floor(gaps.length / 4)] : 0;
    rows.forEach((r, i) => {
      if (i && r.y < rows[i - 1].y - typical * 3) out.push('');
      out.push(r.parts.sort((a, b) => a.x - b.x).map((p) => p.s).join(' '));
    });
    out.push('');
  }
  return out.join('\n');
}

// Pilih pembaca yang menghasilkan transaksi paling banyak.
export function parseStatement(text, fallbackYear) {
  const a = parseStatementBlocks(text, fallbackYear);
  const b = parseStatementText(text, fallbackYear);
  return a.length >= b.length ? a : b;
}

// Aturan bawaan: kata kunci di keterangan → kantong (keluar) atau sumber (masuk).
// "transfer" = uang pindah antar rekening/kantong sendiri, tidak dihitung belanja.
export const DEFAULT_RULES = [
  { kata: 'JAGO', ke: 'transfer' },
  { kata: 'KANTONG', ke: 'transfer' },
  { kata: 'PINDAH DANA', ke: 'transfer' },
  { kata: 'ADIRA', ke: 'cicilan' },
  { kata: 'SPBU', ke: 'bensin' },
  { kata: 'PERTAMINA', ke: 'bensin' },
  { kata: 'SHELL', ke: 'bensin' },
  { kata: 'PARKIR', ke: 'parkir' },
  { kata: 'SAMSAT', ke: 'mobil' },
  { kata: 'BENGKEL', ke: 'mobil' },
  { kata: 'KOST', ke: 'kost' },
  { kata: 'SPINJAM', ke: 'utang' },
  { kata: 'SPAYLATER', ke: 'utang' },
  { kata: 'KREDIVO', ke: 'utang' },
  { kata: 'FINACCEL', ke: 'utang' },
  { kata: 'FINACCEL', ke: 'pinjaman' },
  { kata: 'SPINJAM', ke: 'pinjaman' },
  { kata: 'GAJI', ke: 'gaji' },
  { kata: 'PAYROLL', ke: 'gaji' },
  { kata: 'THR', ke: 'thr' },
  { kata: 'GRAB', ke: 'grab' },
];

// Akun: "livin" (rekening gaji) atau "jago:<kantong>" (satu Kantong Jago).
// Di Kantong Jago, uang keluar default ke kantong itu, uang masuk default "transfer"
// (isinya datang dari Livin' atau kantong lain).
export function categorize(t, rules, akun = 'livin') {
  const ket = t.ket.toUpperCase();
  const masuk = t.jumlah > 0;
  for (const r of rules) {
    if (!r.kata || !ket.includes(r.kata.toUpperCase())) continue;
    if (r.ke === 'transfer') return 'transfer';
    const isSumber = SUMBER_MASUK.some((s) => s.id === r.ke);
    if (isSumber === masuk) return r.ke;
  }
  if (akun.startsWith('jago:')) return masuk ? 'transfer' : akun.slice(5);
  return masuk ? 'lain' : 'harian';
}

export function namaKategori(id) {
  if (id === 'transfer') return 'Pindah uang (bukan belanja)';
  const k = KANTONG.find((x) => x.id === id) || SUMBER_MASUK.find((x) => x.id === id);
  return k ? k.nama : id;
}

export function txKey(t) {
  return `${t.akun || ""}|${t.tanggal}|${Math.round(t.jumlah)}|${t.ket.toUpperCase()}`;
}

// Gabungkan transaksi impor ke yang sudah ada, lewati duplikat. Transaksi kembar
// di file yang sama (mis. dua kali parkir Rp 5.000) tetap dihitung dua.
export function mergeTransactions(existing, incoming) {
  const have = new Map();
  for (const t of existing) have.set(txKey(t), (have.get(txKey(t)) || 0) + 1);
  const seen = new Map();
  const added = [];
  for (const t of incoming) {
    const k = txKey(t);
    const n = (seen.get(k) || 0) + 1;
    seen.set(k, n);
    if (n > (have.get(k) || 0)) added.push(t);
  }
  return added;
}

// ---------- Periode & ringkasan ----------

// Periode gaji: dari tanggal gajian bulan ini sampai sehari sebelum gajian berikutnya.
export function periodOf(dateStr, payday) {
  const [y, m, d] = dateStr.split('-').map(Number);
  let sy = y, sm = m;
  if (d < payday) { sm -= 1; if (sm < 1) { sm = 12; sy -= 1; } }
  const start = ymd(sy, sm, Math.min(payday, daysIn(sy, sm)));
  let ey = sy, em = sm + 1;
  if (em > 12) { em = 1; ey += 1; }
  const next = ymd(ey, em, Math.min(payday, daysIn(ey, em)));
  return { start, end: addDays(next, -1) };
}

export function summarize(txs, input, period) {
  const plan = alokasi(input, period.start);
  const inP = txs.filter((t) => t.tanggal >= period.start && t.tanggal <= period.end);
  const keluar = {}, masuk = {};
  for (const t of inP) {
    if (t.kat === 'transfer') continue;
    if (t.jumlah < 0) keluar[t.kat] = (keluar[t.kat] || 0) - t.jumlah;
    else masuk[t.kat] = (masuk[t.kat] || 0) + t.jumlah;
  }
  const kantong = KANTONG.map((k) => {
    const target = plan[k.id] || 0;
    const pakai = keluar[k.id] || 0;
    return { ...k, target, pakai, sisa: target - pakai, persen: target > 0 ? pakai / target : 0 };
  });
  const tambahan = (masuk.grab || 0) + (masuk.site || 0);
  return { kantong, masuk, keluar, tambahan, plan };
}

export function upcoming(todayStr, input) {
  const [y, m, d] = todayStr.split('-').map(Number);
  const next = (day) => {
    let yy = y, mm = m;
    if (d > day) { mm += 1; if (mm > 12) { mm = 1; yy += 1; } }
    return ymd(yy, mm, Math.min(day, daysIn(yy, mm)));
  };
  const pajakY = m > input.bulanPajak ? y + 1 : y;
  const kredit = fase(input, todayStr) === 'kredit';
  const items = [
    kredit
      ? { apa: 'Cicilan Adira', tanggal: next(input.tanggalCicilan), jumlah: cicilan(input) }
      : { apa: 'Target mulai kredit (DP + dana darurat siap)', tanggal: input.mulaiKredit, jumlah: null },
    { apa: 'Gajian (cek transfer terjadwal jalan)', tanggal: next(input.tanggalGajian), jumlah: null },
    kredit ? { apa: 'Pajak tahunan (PKB)', tanggal: ymd(pajakY, input.bulanPajak, 1), jumlah: input.pajak } : null,
  ];
  return items.filter(Boolean)
    .map((it) => ({ ...it, hari: diffDays(todayStr, it.tanggal) }))
    .sort((a, b) => a.hari - b.hari);
}

function daysIn(y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); }
function ymd(y, m, d) { return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`; }
export function addDays(s, n) {
  const [y, m, d] = s.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return ymd(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
}
function diffDays(a, b) {
  const p = (s) => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); };
  return Math.round((p(b) - p(a)) / 86400000);
}

export function rupiah(n) {
  const r = Math.round(n);
  return (r < 0 ? '-Rp ' : 'Rp ') + Math.abs(r).toLocaleString('id-ID');
}

// Sinkron ke Supabase. Data juga disimpan di perangkat (cache), jadi aplikasi tetap jalan offline;
// perubahan masuk antrian dan dikirim begitu online.
const URL_ = 'https://pfwseumhzmkvzfmltzmr.supabase.co';
// Kunci publik (anon). Aman ditaruh di aplikasi: akses data dijaga aturan RLS per akun.
const ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBmd3NldW1oem1rdnpmbWx0em1yIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcxNzY0NzQsImV4cCI6MjExMjc1MjQ3NH0.D00tr1VQoviW7HoibbUWS-VSOWJmbOIsTt82rCjep8Y';
const QKEY = 'rencana-keuangan.antrian';

export const sb = window.supabase ? window.supabase.createClient(URL_, ANON, { auth: { persistSession: true, autoRefreshToken: true } }) : null;

export const uuid = () => (crypto.randomUUID ? crypto.randomUUID()
  : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => { const r = (Math.random() * 16) | 0; return (c === 'x' ? r : (r & 3) | 8).toString(16); }));
export const isUuid = (s) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s || '');

const toRow = (t) => ({ id: t.id, tanggal: t.tanggal, ket: t.ket || '', jumlah: t.jumlah, kat: t.kat, akun: t.akun || 'livin', manual: !!t.manual, cek: !!t.cek });
const fromRow = (r) => ({ id: r.id, tanggal: r.tanggal, ket: r.ket, jumlah: Number(r.jumlah), kat: r.kat, akun: r.akun, ...(r.manual ? { manual: true } : {}), ...(r.cek ? { cek: true } : {}) });

let antrian = [];
try { antrian = JSON.parse(localStorage.getItem(QKEY)) || []; } catch {}
const simpanAntrian = () => { try { localStorage.setItem(QKEY, JSON.stringify(antrian)); } catch {} };
export const menunggu = () => antrian.length;

export function antre(op) { antrian.push(op); simpanAntrian(); flush(); }

let jalan = false;
export async function flush() {
  if (!sb || jalan || !navigator.onLine) return;
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return;
  jalan = true;
  try {
    while (antrian.length) {
      const op = antrian[0];
      let error = null;
      if (op.op === 'ups') {
        for (let i = 0; i < op.rows.length && !error; i += 500) ({ error } = await sb.from('transaksi').upsert(op.rows.slice(i, i + 500).map(toRow)));
      } else if (op.op === 'del') {
        ({ error } = await sb.from('transaksi').delete().in('id', op.ids));
      } else if (op.op === 'delall') {
        ({ error } = await sb.from('transaksi').delete().eq('user_id', session.user.id));
      } else if (op.op === 'set') {
        ({ error } = await sb.from('pengaturan').upsert({ user_id: session.user.id, input: op.input, rules: op.rules }));
      }
      if (error) { console.warn('Sinkron gagal', error.message); break; }
      antrian.shift(); simpanAntrian();
    }
  } finally { jalan = false; }
}

// Ambil semua data dari server. Kembalikan null kalau gagal (offline).
export async function tarik() {
  if (!sb || !navigator.onLine) return null;
  const { data: set, error: e1 } = await sb.from('pengaturan').select('input, rules').maybeSingle();
  if (e1) return null;
  const txs = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await sb.from('transaksi').select('id,tanggal,ket,jumlah,kat,akun,manual,cek').order('tanggal', { ascending: false }).order('id').range(from, from + 999);
    if (error) return null;
    txs.push(...data.map(fromRow));
    if (data.length < 1000) break;
  }
  return { pengaturan: set, txs };
}

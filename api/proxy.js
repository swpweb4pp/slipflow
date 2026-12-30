export default async function handler(req, res) {
  const GAS = 'https://script.google.com/macros/s/AKfycbxsZqFn6FNs2JJUNApA681_aCIrJnAKvy3Tny-VTchyRgI-_UpmGU_mG2ZroAB58AM/exec';

  let tujuan = GAS;
  let opsi = { redirect: 'follow' };

  if (req.method === 'GET') {
    const qs = new URLSearchParams(req.query).toString();
    tujuan = qs ? GAS + '?' + qs : GAS;
  } else if (req.method === 'POST') {
    const isi = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
    opsi = {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: isi,
      redirect: 'follow'
    };
  } else {
    return res.status(405).json({ ok: false, error: 'Metode tidak diizinkan' });
  }

  const jawaban = await fetch(tujuan, opsi);
  const teks = await jawaban.text();
  res.setHeader('Content-Type', 'application/json');
  res.status(200).send(teks);
}

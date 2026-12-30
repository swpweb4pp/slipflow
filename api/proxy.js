export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Gunakan POST' });
  }
  const isi = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
  const jawaban = await fetch('https://script.google.com/macros/s/AKfycbxsZqFn6FNs2JJUNApA681_aCIrJnAKvy3Tny-VTchyRgI-_UpmGU_mG2ZroAB58AM/exec', {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: isi,
    redirect: 'follow'
  });
  const teks = await jawaban.text();
  res.setHeader('Content-Type', 'application/json');
  res.status(200).send(teks);
}

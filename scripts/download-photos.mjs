import { mkdir, writeFile } from 'node:fs/promises'
import sharp from 'sharp'
const photos = {
  'editorial': '1515886657613-9f3515b0c78f',
  'white-shirt': '1596755094514-f87e34085b2c',
  'shirts': '1602810318383-e386cc2a3ccf',
  'blue-shirt': '1603252109303-2751441dd157',
  'knit': '1434389677669-e08b4cac3105',
  'dress': '1539008835657-9e8e9680c956',
  'summer': '1496747611176-843222e1e57c',
  'street-style': '1529139574466-a303027c1d8b',
  'backpack': '1553062407-98eeb64c6a62',
  'handbag': '1590874103328-eac38a683ce7',
  'bag': '1584917865442-de89df76afd3',
  'red-sneakers': '1542291026-7eec264c27ff',
  'white-sneakers': '1600185365483-26d7a4cc7519',
  'trainers': '1608231387042-66d1773070a5',
  'glasses': '1511499767150-a48a237f0083',
  'sunglasses': '1577803645773-f96470509666',
  'watch': '1523275335684-37898b6baf30',
  'timepiece': '1539874754764-5a96559165b0',
  'denim': '1541099649105-f69ad21f3246',
  'shopping': '1483985988355-763728e1935b',
}
await mkdir('public/photography', { recursive: true })
const provenance = []
for (const [name, id] of Object.entries(photos)) {
  const url = `https://images.unsplash.com/photo-${id}?auto=format&fit=max&w=1400&q=86`
  const res = await fetch(url, { signal: AbortSignal.timeout(30000) })
  if (!res.ok || !res.headers.get('content-type')?.startsWith('image/')) throw new Error(`${name}: image unavailable (${res.status})`)
  const input = Buffer.from(await res.arrayBuffer())
  const out = await sharp(input).rotate().webp({ quality: 84 }).toBuffer()
  await writeFile(`public/photography/${name}.webp`, out)
  provenance.push({ file: `/photography/${name}.webp`, source: url, license: 'https://unsplash.com/license', use: 'Real licensed illustrative photography for the sample catalog; not photographs of a client\'s actual inventory', downloadedOn: new Date().toISOString() })
  console.log(`${name}: ${out.length} bytes`)
}
await writeFile('public/photo-credits.json', JSON.stringify({ note: 'No AI generated product photography. Replace demo catalog with merchant supplied stock and photographs before commercial launch.', photos: provenance }, null, 2))

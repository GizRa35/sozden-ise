// TestFlight durumunu gösterir: son yapılar, test grupları ve test kullanıcıları.
// İsteğe bağlı: ADD_EMAIL verilirse o e-postayı dahili test grubuna ekler.
import crypto from 'node:crypto';
import fs from 'node:fs';

const KEY_ID = process.env.EXPO_ASC_KEY_ID;
const ISSUER = process.env.EXPO_ASC_ISSUER_ID;
const APP_ID = process.env.ASC_APP_ID || fs.readFileSync('store/asc-app-id.txt', 'utf8').trim();
if (!APP_ID) throw new Error('store/asc-app-id.txt dosyasına App Store Connect uygulama numarası (Apple ID) yazılmalı.');

const raw = fs.readFileSync(process.env.EXPO_ASC_API_KEY_PATH, 'utf8');
const body = raw.replace(/-----[^-]*-----/g, '').replace(/\\n/g, '').replace(/[^A-Za-z0-9+/=]/g, '');
const p8 = `-----BEGIN PRIVATE KEY-----\n${body.match(/.{1,64}/g).join('\n')}\n-----END PRIVATE KEY-----\n`;
const b64u = (b) => Buffer.from(b).toString('base64url');
function token() {
  const now = Math.floor(Date.now() / 1000);
  const h = b64u(JSON.stringify({ alg: 'ES256', kid: KEY_ID, typ: 'JWT' }));
  const c = b64u(JSON.stringify({ iss: ISSUER, iat: now, exp: now + 1000, aud: 'appstoreconnect-v1' }));
  const s = crypto.sign('sha256', Buffer.from(`${h}.${c}`), { key: p8, dsaEncoding: 'ieee-p1363' });
  return `${h}.${c}.${b64u(s)}`;
}
async function api(method, path, data) {
  const r = await fetch('https://api.appstoreconnect.apple.com/v1' + path, {
    method, headers: { Authorization: `Bearer ${token()}`, 'Content-Type': 'application/json' },
    body: data ? JSON.stringify(data) : undefined,
  });
  const t = await r.text();
  if (!r.ok) throw new Error(`${method} ${path} -> ${r.status}: ${t.slice(0, 500)}`);
  return t ? JSON.parse(t) : {};
}

const dene = async (ad, f) => { try { await f(); } catch (e) { console.log(`${ad}: HATA ${String(e).slice(0, 400)}`); } };

// İnceleme ekini (video) Apple'a yükler. Depo herkese açık olduğundan dosya şifreli gelir:
// yalnızca Apple anahtarını bilen bu iş akışı açabilir.
const priv = crypto.createPrivateKey(p8);
const pub = crypto.createPublicKey(priv).export({ type: 'spki', format: 'pem' });
if (!fs.existsSync('store/ek.json')) { fs.writeFileSync('acik-anahtar.log', pub); console.log('Açık anahtar yazıldı'); process.exit(0); }
const e = JSON.parse(fs.readFileSync('store/ek.json', 'utf8'));
const b = (x) => Buffer.from(x, 'base64');
const secret = crypto.diffieHellman({ privateKey: priv, publicKey: crypto.createPublicKey(e.pub) });
const key = Buffer.from(crypto.hkdfSync('sha256', secret, b(e.salt), 'sozdenise-ek', 32));
const d = crypto.createDecipheriv('aes-256-gcm', key, b(e.iv)); d.setAuthTag(b(e.tag));
const file = Buffer.concat([d.update(b(e.data)), d.final()]);
const v = (await api('GET', `/apps/${APP_ID}/appStoreVersions?filter[platform]=IOS&limit=5`)).data[0];
const det = (await api('GET', `/appStoreVersions/${v.id}/appStoreReviewDetail`)).data;
const list = async () => (await api('GET', `/appStoreReviewDetails/${det.id}/appStoreReviewAttachments`)).data;
if ((await list()).some((x) => x.attributes.fileName === e.name && x.attributes.assetDeliveryState?.state === 'COMPLETE')) console.log('Ek zaten var');
else {
  const a = (await api('POST', '/appStoreReviewAttachments', { data: { type: 'appStoreReviewAttachments', attributes: { fileName: e.name, fileSize: file.length }, relationships: { appStoreReviewDetail: { data: { type: 'appStoreReviewDetails', id: det.id } } } } })).data;
  for (const op of a.attributes.uploadOperations) {
    const r = await fetch(op.url, { method: op.method, headers: Object.fromEntries(op.requestHeaders.map((h) => [h.name, h.value])), body: file.subarray(op.offset, op.offset + op.length) });
    if (!r.ok) throw new Error('Yükleme ' + r.status);
  }
  await api('PATCH', `/appStoreReviewAttachments/${a.id}`, { data: { type: 'appStoreReviewAttachments', id: a.id, attributes: { uploaded: true, sourceFileChecksum: crypto.createHash('md5').update(file).digest('hex') } } });
}
for (let i = 0; i < 12; i++) {
  const l = await list();
  console.log(l.map((x) => `${x.attributes.fileName} ${x.attributes.fileSize} ${x.attributes.assetDeliveryState?.state} ${JSON.stringify(x.attributes.assetDeliveryState?.errors ?? [])}`).join(' | '));
  if (l.length && l.every((x) => ['COMPLETE', 'FAILED'].includes(x.attributes.assetDeliveryState?.state))) break;
  await new Promise((r) => setTimeout(r, 10000));
}

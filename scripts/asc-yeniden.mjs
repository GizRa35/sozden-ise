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


// Reddedilen gönderimi, sorun yanıtlandıktan sonra aynı parçalarla yeniden incelemeye verir.
const SUB = process.env.GONDERIM || '7395fa18-61d8-4c52-88b5-ce981e3028f0';
const items = async () => (await api('GET', `/reviewSubmissions/${SUB}/items?limit=50`)).data;
const s = (await api('GET', `/reviewSubmissions/${SUB}`)).data;
console.log('Önce:', s.attributes.state, (await items()).map((x) => x.attributes.state).join(', '));
if (s.attributes.state !== 'UNRESOLVED_ISSUES') { console.log('Yeniden gönderilecek durumda değil, dokunulmadı.'); process.exit(1); }
const before = await items();
if (before.length !== 5) { console.log('5 parça bekleniyordu, dokunulmadı.'); process.exit(1); }
for (const it of before.filter((x) => x.attributes.state === 'REJECTED')) await api('PATCH', `/reviewSubmissionItems/${it.id}`, { data: { type: 'reviewSubmissionItems', id: it.id, attributes: { resolved: true } } });
console.log('Çözüldü işaretlendi:', (await items()).map((x) => x.attributes.state).join(', '));
await api('PATCH', `/reviewSubmissions/${SUB}`, { data: { type: 'reviewSubmissions', id: SUB, attributes: { submitted: true } } });
await new Promise((r) => setTimeout(r, 8000));
console.log('Sonra:', (await api('GET', `/reviewSubmissions/${SUB}`)).data.attributes.state, (await items()).map((x) => x.attributes.state).join(', '));
for (const v of (await api('GET', `/apps/${APP_ID}/appStoreVersions?limit=3`)).data) console.log('Sürüm', v.attributes.versionString, v.attributes.appStoreState);

// Life Radar'ın yaş bilgilerindeki reklam cevabını "var" yapar; başka hiçbir cevaba dokunmaz.
// Ortam: ASC_APP_ID
import crypto from 'node:crypto';
import fs from 'node:fs';

const KEY_ID = process.env.EXPO_ASC_KEY_ID;
const ISSUER = process.env.EXPO_ASC_ISSUER_ID;
const APP_ID = process.env.ASC_APP_ID || fs.readFileSync('store/asc-app-id.txt', 'utf8').trim();
if (!APP_ID) throw new Error('store/asc-app-id.txt dosyasına App Store Connect uygulama numarası (Apple ID) yazılmalı.');
const VERSION = process.env.VERSION;
const BUILD = process.env.BUILD;
const WHATS_NEW = process.env.WHATS_NEW || 'Hata düzeltmeleri ve iyileştirmeler.';
const SUBMIT = (process.env.SUBMIT || '').toLowerCase() === 'evet';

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
  const r = await fetch('https://api.appstoreconnect.apple.com' + (path.startsWith('/v2/') ? '' : '/v1') + path, {
    method, headers: { Authorization: `Bearer ${token()}`, 'Content-Type': 'application/json' },
    body: data ? JSON.stringify(data) : undefined,
  });
  const t = await r.text();
  if (!r.ok) throw new Error(`${method} ${path} -> ${r.status}: ${t.slice(0, 2500)}`);
  return t ? JSON.parse(t) : {};
}

for (const v of (await api('GET', `/apps/${APP_ID}/appStoreVersions?filter[platform]=IOS&limit=5`)).data) console.log('Sürüm:', v.attributes.versionString, v.attributes.appStoreState);
for (const i of (await api('GET', `/apps/${APP_ID}/appInfos`)).data) {
  const st = i.attributes.state || i.attributes.appStoreState;
  const ar = (await api('GET', `/appInfos/${i.id}/ageRatingDeclaration`)).data;
  console.log('Bilgi:', st, '| reklam:', ar.attributes.advertising, '| yaş:', i.attributes.appStoreAgeRating);
  if (['READY_FOR_DISTRIBUTION', 'READY_FOR_SALE', 'REPLACED_WITH_NEW_INFO'].includes(st) || ar.attributes.advertising === true) continue;
  try {
    await api('PATCH', `/ageRatingDeclarations/${ar.id}`, { data: { type: 'ageRatingDeclarations', id: ar.id, attributes: { advertising: true } } });
    const y = (await api('GET', `/appInfos/${i.id}/ageRatingDeclaration`)).data.attributes.advertising;
    console.log('SONUÇ reklam:', y);
  } catch (e) { console.log('DEĞİŞMEDİ:', String(e)); process.exitCode = 1; }
}

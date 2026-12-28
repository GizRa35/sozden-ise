// Uygulama kimliğini (bundle ID) Apple'a kaydeder; varsa dokunmaz.
import crypto from 'node:crypto';
import fs from 'node:fs';

const KEY_ID = process.env.EXPO_ASC_KEY_ID;
const ISSUER = process.env.EXPO_ASC_ISSUER_ID;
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
  const url = path.startsWith('/v') ? 'https://api.appstoreconnect.apple.com' + path : 'https://api.appstoreconnect.apple.com/v1' + path;
  const r = await fetch(url, { method, headers: { Authorization: `Bearer ${token()}`, 'Content-Type': 'application/json' }, body: data ? JSON.stringify(data) : undefined });
  const t = await r.text();
  if (!r.ok) throw new Error(`${method} ${path} -> ${r.status}: ${t.slice(0, 700)}`);
  return t ? JSON.parse(t) : {};
}
const ID = 'com.gizra35.sozdenise';
const have = (await api('GET', `/bundleIds?filter[identifier]=${ID}&limit=50`)).data.find((x) => x.attributes.identifier === ID);
if (have) console.log('Zaten var:', ID);
else { await api('POST', '/bundleIds', { data: { type: 'bundleIds', attributes: { identifier: ID, name: 'Sozden Ise', platform: 'IOS' } } }); console.log('Kaydedildi:', ID); }
const WID = ID + '.widgets';
if (!(await api('GET', `/bundleIds?filter[identifier]=${WID}&limit=50`)).data.some((x) => x.attributes.identifier === WID)) await api('POST', '/bundleIds', { data: { type: 'bundleIds', attributes: { identifier: WID, name: 'Sozden Ise Widget', platform: 'IOS' } } });
console.log('Düğme kimliği hazır:', WID);
const apps = await api('GET', `/apps?filter[bundleId]=${ID}`);
console.log('Uygulama kaydı:', apps.data.map((x) => x.id).join(',') || 'yok');

// Uygulamada reklam var: yaş derecelendirmesinde de öyle yazmalı
const APP = apps.data[0]?.id;
if (APP) {
  const info = (await api('GET', `/apps/${APP}/appInfos`)).data[0];
  const ar = (await api('GET', `/appInfos/${info.id}/ageRatingDeclaration`)).data;
  if (ar.attributes.advertising !== true) await api('PATCH', `/ageRatingDeclarations/${ar.id}`, { data: { type: 'ageRatingDeclarations', id: ar.id, attributes: { advertising: true } } });
  console.log('Reklam var mı:', (await api('GET', `/appInfos/${info.id}/ageRatingDeclaration`)).data.attributes.advertising);
  const b = await api('GET', `/builds?filter[app]=${APP}&limit=5`);
  console.log('Paketler:', b.data.map((x) => `${x.attributes.version} ${x.attributes.processingState}`).join(', ') || 'yok');
}

// İnceleme bilgileri: telefon numarası Vâris kaydından alınır, günlüğe ya da depoya yazılmaz
if (APP) {
  try {
    const ver = async (id) => (await api('GET', `/apps/${id}/appStoreVersions?filter[platform]=IOS&limit=5`)).data[0];
    const detail = async (v) => (await api('GET', `/appStoreVersions/${v.id}/appStoreReviewDetail`).catch(() => ({}))).data;
    const phone = (await detail(await ver('6852527137')))?.attributes?.contactPhone;
    if (!phone) throw new Error('Vâris kaydında numara yok');
    const v = await ver(APP);
    const attributes = { ...JSON.parse(fs.readFileSync('store/appstore-tr.json', 'utf8')).review, contactPhone: phone };
    const cur = await detail(v);
    if (cur) await api('PATCH', `/appStoreReviewDetails/${cur.id}`, { data: { type: 'appStoreReviewDetails', id: cur.id, attributes } });
    else await api('POST', '/appStoreReviewDetails', { data: { type: 'appStoreReviewDetails', attributes, relationships: { appStoreVersion: { data: { type: 'appStoreVersions', id: v.id } } } } });
    console.log('İnceleme bilgileri: tamam, telefon', (await detail(v)).attributes.contactPhone ? 'var' : 'yok', '| not uzunluğu', (await detail(v)).attributes.notes?.length);
  } catch (e) { console.log('İnceleme bilgileri olmadı:', e.message.replace(/\+?\d[\d ()-]{7,}/g, '***').slice(0, 300)); }
}

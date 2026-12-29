// Smilo için dahili TestFlight grubunu kurar (yoksa) ve hesap sahibini ekler; yapıların durumunu yazar.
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


const users = (await api('GET', '/users?limit=50')).data;
const owner = users.find((u) => (u.attributes.roles || []).includes('ACCOUNT_HOLDER'));
if (!owner) throw new Error('Hesap sahibi bulunamadı');
const groups = (await api('GET', `/apps/${APP_ID}/betaGroups?limit=20`)).data;
let g = groups.find((x) => x.attributes.isInternalGroup);
if (!g) {
  g = (await api('POST', '/betaGroups', { data: { type: 'betaGroups', attributes: { name: 'Dahili', isInternalGroup: true, hasAccessToAllBuilds: true },
    relationships: { app: { data: { type: 'apps', id: APP_ID } } } } })).data;
  console.log('Dahili test grubu oluşturuldu');
} else console.log('Dahili test grubu var:', g.attributes.name);
const testers = (await api('GET', `/betaGroups/${g.id}/betaTesters?limit=100`)).data;
const email = owner.attributes.username.toLowerCase();
if (testers.some((t) => (t.attributes.email || '').toLowerCase() === email)) console.log('Hesap sahibi zaten grupta');
else {
  await api('POST', '/betaTesters', { data: { type: 'betaTesters', attributes: { email, firstName: owner.attributes.firstName, lastName: owner.attributes.lastName },
    relationships: { betaGroups: { data: [{ type: 'betaGroups', id: g.id }] } } } });
  console.log('Hesap sahibi dahili gruba eklendi (TestFlight daveti e-postayla gelir)');
}
const builds = await api('GET', `/builds?filter[app]=${APP_ID}&sort=-uploadedDate&limit=5&include=buildBetaDetail`);
for (const b of builds.data) {
  const det = (builds.included || []).find((x) => x.type === 'buildBetaDetails' && x.id === b.relationships?.buildBetaDetail?.data?.id);
  console.log(`Yapı ${b.attributes.version} | ${b.attributes.uploadedDate} | işlenme: ${b.attributes.processingState} | dahili test: ${det?.attributes?.internalBuildState || '-'}`);
}
if (!builds.data.length) console.log('Henüz yapı yok');

// İnceleme ekibi iletişim bilgileri: telefon Vâris kaydından alınır, günlüğe ya da depoya yazılmaz
try {
  const ver = async (id) => (await api('GET', `/apps/${id}/appStoreVersions?filter[platform]=IOS&limit=5`)).data[0];
  const detail = async (v) => (await api('GET', `/appStoreVersions/${v.id}/appStoreReviewDetail`).catch(() => ({}))).data;
  const phone = (await detail(await ver('6852527137')))?.attributes?.contactPhone;
  if (!phone) throw new Error('Vâris kaydında numara yok');
  const v = await ver(APP_ID);
  const attributes = { ...JSON.parse(fs.readFileSync('store/appstore-tr.json', 'utf8')).review, contactPhone: phone };
  const cur = await detail(v);
  if (cur) await api('PATCH', `/appStoreReviewDetails/${cur.id}`, { data: { type: 'appStoreReviewDetails', id: cur.id, attributes } });
  else await api('POST', '/appStoreReviewDetails', { data: { type: 'appStoreReviewDetails', attributes, relationships: { appStoreVersion: { data: { type: 'appStoreVersions', id: v.id } } } } });
  console.log('İnceleme bilgileri: tamam, telefon', (await detail(v)).attributes.contactPhone ? 'var' : 'yok');
} catch (e) { console.log('İnceleme bilgileri olmadı:', e.message.replace(/\+?\d[\d ()-]{7,}/g, '***').slice(0, 300)); }

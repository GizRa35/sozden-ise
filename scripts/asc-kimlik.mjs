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

// TestFlight: yalnızca hesap sahibinin bulunduğu iç deneme grubu. E-posta günlüğe yazılmaz.
if (APP) {
  try {
    const groups = (await api('GET', `/apps/${APP}/betaGroups?limit=50`)).data;
    let g = groups.find((x) => x.attributes.isInternalGroup);
    g ??= (await api('POST', '/betaGroups', { data: { type: 'betaGroups', attributes: { name: 'Gizem', isInternalGroup: true, hasAccessToAllBuilds: true }, relationships: { app: { data: { type: 'apps', id: APP } } } } })).data;
    const me = (await api('GET', '/users?limit=100')).data.find((u) => u.attributes.roles?.includes('ACCOUNT_HOLDER'));
    if (!me) throw new Error('hesap sahibi bulunamadı');
    const inside = (await api('GET', `/betaGroups/${g.id}/betaTesters?limit=50`)).data;
    if (!inside.some((t) => t.attributes.email === me.attributes.username)) {
      const have = (await api('GET', `/betaTesters?filter[email]=${encodeURIComponent(me.attributes.username)}&limit=5`)).data[0];
      if (have) await api('POST', `/betaGroups/${g.id}/relationships/betaTesters`, { data: [{ type: 'betaTesters', id: have.id }] });
      else await api('POST', '/betaTesters', { data: { type: 'betaTesters', attributes: { email: me.attributes.username, firstName: me.attributes.firstName, lastName: me.attributes.lastName }, relationships: { betaGroups: { data: [{ type: 'betaGroups', id: g.id }] } } } });
    }
    console.log('Deneme grubu hazır, kişi sayısı:', (await api('GET', `/betaGroups/${g.id}/betaTesters?limit=50`)).data.length);
  } catch (e) { console.log('Deneme grubu olmadı:', e.message.replace(/[\w.+-]+@[\w.-]+/g, '***').slice(0, 500)); }
}

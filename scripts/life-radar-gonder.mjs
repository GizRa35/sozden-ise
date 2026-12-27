// Life Radar'ın yüklenen yapısını hazır sürüme bağlar ve Apple incelemesine gönderir.
// Yenilikler metnini ve Apple'ın yeni yaş sorularını (sosyal medya, konum paylaşma, tanışma: yok) yazar; ad, içerik hakları, fiyat gibi bilgilere dokunmaz.
// Ortam: ASC_APP_ID, VERSION, BUILD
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
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// 1) Yapının Apple'da işlenmesini bekle
let build = null;
for (let i = 0; i < 40; i++) {
  const res = await api('GET', `/builds?filter[app]=${APP_ID}&filter[version]=${BUILD}&limit=1`);
  build = res.data[0];
  const st = build?.attributes?.processingState;
  console.log(`Yapı ${BUILD}: ${st || 'henüz görünmüyor'}`);
  if (st === 'VALID') break;
  if (st === 'INVALID' || st === 'FAILED') throw new Error('Yapı Apple tarafında geçersiz sayıldı.');
  await sleep(30000);
}
if (build?.attributes?.processingState !== 'VALID') throw new Error('Yapı zamanında hazır olmadı, sonra tekrar çalıştırın.');
if (build.attributes.usesNonExemptEncryption == null) {
  await api('PATCH', `/builds/${build.id}`, { data: { type: 'builds', id: build.id, attributes: { usesNonExemptEncryption: false } } });
  console.log('Şifreleme beyanı: standart dışı şifreleme yok ✅');
}


const vers = await api('GET', `/apps/${APP_ID}/appStoreVersions?filter[platform]=IOS&limit=10`);
const ver = vers.data.find((v) => v.attributes.versionString === VERSION);
if (!ver) throw new Error(`Sürüm ${VERSION} yok`);
console.log('Sürüm:', VERSION, ver.attributes.appStoreState);
const NEWS = { tr: 'Mağaza adımız yenilendi: Life Radar artık deprem ve afet hazırlığını öne çıkarıyor.', en: 'Our store name is new: Life Radar now puts earthquake and disaster preparedness first.' };
for (const l of (await api('GET', `/appStoreVersions/${ver.id}/appStoreVersionLocalizations`)).data) {
  const t = NEWS[l.attributes.locale.slice(0, 2)];
  if (t) await api('PATCH', `/appStoreVersionLocalizations/${l.id}`, { data: { type: 'appStoreVersionLocalizations', id: l.id, attributes: { whatsNew: t } } });
  console.log('Dil', l.attributes.locale, '| kelimeler:', l.attributes.keywords);
}
await api('PATCH', `/appStoreVersions/${ver.id}/relationships/build`, { data: { type: 'builds', id: build.id } });
console.log('Yapı bağlandı ✅');
// Apple'ın yeni yaş soruları: uygulamada sosyal medya, kullanıcılar arası konum paylaşma ve tanışma yok (kodda doğrulandı).
// Daha önce verilmiş cevaplara dokunulmaz; yalnızca boş olanlar doldurulur.
{
  const infos = (await api('GET', `/apps/${APP_ID}/appInfos`)).data;
  const info = infos.find((i) => !['READY_FOR_DISTRIBUTION', 'READY_FOR_SALE'].includes(i.attributes.appStoreState || i.attributes.state)) || infos[0];
  const ar = (await api('GET', `/appInfos/${info.id}/ageRatingDeclaration`)).data;
  console.log('Yaş cevapları:', JSON.stringify(ar.attributes));
  const bos = Object.keys(ar.attributes).filter((k) => /^(socialMedia|locationSharing|dating)/i.test(k) && ar.attributes[k] === null);
  if (bos.length) {
    console.log('Boş yeni sorular → yok:', bos.join(', '));
    await api('PATCH', `/ageRatingDeclarations/${ar.id}`, { data: { type: 'ageRatingDeclarations', id: ar.id, attributes: Object.fromEntries(bos.map((k) => [k, false])) } });
  }
}
const acik = await api('GET', `/reviewSubmissions?filter[app]=${APP_ID}&filter[platform]=IOS&filter[state]=READY_FOR_REVIEW&limit=5`);
const sub = acik.data[0] ?? (await api('POST', '/reviewSubmissions', { data: { type: 'reviewSubmissions', attributes: { platform: 'IOS' }, relationships: { app: { data: { type: 'apps', id: APP_ID } } } } })).data;
try {
  await api('POST', '/reviewSubmissionItems', { data: { type: 'reviewSubmissionItems', relationships: { reviewSubmission: { data: { type: 'reviewSubmissions', id: sub.id } }, appStoreVersion: { data: { type: 'appStoreVersions', id: ver.id } } } } });
} catch (e) { if (!/already/i.test(String(e))) throw e; }
await api('PATCH', `/reviewSubmissions/${sub.id}`, { data: { type: 'reviewSubmissions', id: sub.id, attributes: { submitted: true } } });
console.log('Son durum:', (await api('GET', `/appStoreVersions/${ver.id}`)).data.attributes.appStoreState);

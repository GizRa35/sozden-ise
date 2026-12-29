// Yılbaşı App Store etkinliklerini (In-App Events) oluşturur, görselleri yükler ve incelemeye gönderir.
// Görseller: etkinlik/<kod>-kart.png (1920x1080) ve etkinlik/<kod>-detay.png (1080x1920)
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
  return `${h}.${c}.${b64u(crypto.sign('sha256', Buffer.from(`${h}.${c}`), { key: p8, dsaEncoding: 'ieee-p1363' }))}`;
}
async function api(method, path, data) {
  const url = path.startsWith('/v') ? 'https://api.appstoreconnect.apple.com' + path : 'https://api.appstoreconnect.apple.com/v1' + path;
  const r = await fetch(url, { method, headers: { Authorization: `Bearer ${token()}`, 'Content-Type': 'application/json' }, body: data ? JSON.stringify(data) : undefined });
  const t = await r.text();
  if (!r.ok) throw new Error(`${method} ${path} -> ${r.status}: ${t.slice(0, 900)}`);
  return t ? JSON.parse(t) : {};
}
const md5 = (b) => crypto.createHash('md5').update(b).digest('hex');
const iso = (d) => new Date(d).toISOString().replace(/\.\d{3}Z$/, 'Z');
const now = Date.now();
const soon = iso(now + 20 * 60e3), start = iso(now + 40 * 60e3);
const TR_EN = { tr: null, en: null };

const EVENTS = [
  { kod: 'ninni', link: 'ninni://yilbasi', app: '6847113771', ref: 'Yilbasi 2027 - Sakin Uyku', badge: 'SPECIAL_EVENT', primary: 'en-US', world: true,
    when: [soon, start, '2027-01-02T09:00:00Z'],
    loc: { 'en-US': ["New Year's Eve Calm Sleep", 'White noise against midnight fireworks', 'If fireworks wake your baby at midnight, Ninni hears the crying and restarts the sound by itself.'],
           tr: ['Yılbaşı Gecesi Sakin Uyku', 'Havai fişek sesine karşı beyaz gürültü', 'Gece yarısı fişekler bebeği uyandırırsa Ninni ağlamayı duyar ve sesi kendiliğinden yeniden başlatır.'] } },
  { kod: 'mola', link: 'mola://yilbasi', app: '6845005833', ref: 'Yilbasi 2027 - Tukenmislik Testi', badge: 'SPECIAL_EVENT', primary: 'en-US', world: true,
    when: [soon, start, '2027-01-07T21:00:00Z'],
    loc: { 'en-US': ['Year-End Burnout Check', 'Check your mental battery before 2027', 'Take the test and see your sleep and calendar signals. If your battery is low, Mola gives you a short break.'],
           tr: ['Yıl Sonu Tükenmişlik Testi', 'Yeni yıla girmeden zihinsel şarjını ölç', 'Testi çöz, uyku ve takvim sinyallerine bak. Şarjın düşükse Mola sana yeni yıl öncesi kısa bir mola verir.'] } },
  { kod: 'konus60', link: 'konus60://yilbasi', app: '6844568606', ref: 'Yilbasi 2027 - 60 Gun Ingilizce', badge: 'CHALLENGE', primary: 'tr', world: false,
    when: [soon, '2026-12-31T21:00:00Z', '2027-01-31T20:00:00Z'],
    loc: { tr: ['Yeni Yıl: 60 Gün İngilizce', "1 Ocak'ta başla, her gün 20 dakika konuş", 'Yeni yıl hedefin İngilizce konuşmaksa ilk günü aç: 8 cümle dinle, sesli tekrar et, telefon seni dinlesin.'] } },
  { kod: 'pazar', link: 'pazarfiyati://yilbasi', app: '6841845653', ref: 'Yilbasi 2027 - Hal Fiyatlari', badge: 'SPECIAL_EVENT', primary: 'tr', world: false,
    when: [soon, start, '2027-01-01T21:00:00Z'],
    loc: { tr: ['Yılbaşı Sofrası Hal Fiyatları', 'Pazara çıkmadan sebze, meyve fiyatına bak', "Yılbaşı alışverişinden önce 11 şehrin hal fiyatlarını karşılaştır. Fiyatlar her sabah resmî bültenlerden gelir."] } },
  { kod: 'liferadar', link: 'com.googleusercontent.apps.16315127325-49mq0837a3094bnacbclk575oqfsqkdn://yilbasi', app: '6776658205', ref: 'Yilbasi 2027 - Afet Cantasi', badge: 'SPECIAL_EVENT', primary: 'en-US', world: true,
    when: [soon, '2026-12-31T21:00:00Z', '2027-01-15T21:00:00Z'],
    loc: { 'en-US': ['New Year Emergency Kit Check', "See what's missing from your go-bag", "Start the year ready. Go through Life Radar's emergency kit list and tick off what you already have."],
           tr: ['Yeni Yıl Afet Çantası Kontrolü', 'Acil durum çantanda eksik var mı, bak', 'Yıl başında çantanı gözden geçir. Life Radar listesinde eksiklerini tek tek işaretle, hazır olduğunu gör.'] } },
];
const ONLY = (process.env.ONLY || '').split(',').filter(Boolean);
const SUBMIT = process.env.SUBMIT !== 'no';
const FALLBACK = ['TUR', 'USA', 'GBR', 'CAN', 'AUS', 'IRL', 'NZL', 'DEU', 'AUT', 'CHE', 'FRA', 'BEL', 'NLD', 'ESP', 'MEX', 'ITA'];

async function appTerritories(appId) {
  try {
    const av = await api('GET', `/apps/${appId}/appAvailabilityV2`);
    const ids = []; let next = `/v2/appAvailabilities/${av.data.id}/territoryAvailabilities?limit=200`;
    while (next) {
      const r = await api('GET', next.replace('https://api.appstoreconnect.apple.com', ''));
      for (const t of r.data) if (t.attributes.available) ids.push(t.relationships?.territory?.data?.id || Buffer.from(t.id, 'base64').toString().match(/"t":"(\w+)"/)?.[1]);
      next = r.links?.next || null;
    }
    const clean = ids.filter(Boolean);
    return clean.length ? clean : FALLBACK;
  } catch (e) { console.log('  ülke listesi alınamadı, yedek liste:', e.message.slice(0, 200)); return FALLBACK; }
}

async function upload(locId, type, file) {
  const buf = fs.readFileSync(file);
  const made = await api('POST', '/appEventScreenshots', { data: { type: 'appEventScreenshots',
    attributes: { fileName: file.split('/').pop(), fileSize: buf.length, appEventAssetType: type },
    relationships: { appEventLocalization: { data: { type: 'appEventLocalizations', id: locId } } } } });
  for (const op of made.data.attributes.uploadOperations) {
    const headers = Object.fromEntries((op.requestHeaders || []).map((h) => [h.name, h.value]));
    const r = await fetch(op.url, { method: op.method, headers, body: buf.subarray(op.offset, op.offset + op.length) });
    if (!r.ok) throw new Error(`yükleme ${r.status}`);
  }
  await api('PATCH', `/appEventScreenshots/${made.data.id}`, { data: { type: 'appEventScreenshots', id: made.data.id, attributes: { uploaded: true } } });
}

const summary = [];
for (const ev of EVENTS) {
  if (ONLY.length && !ONLY.includes(ev.kod)) continue;
  console.log(`\n=== ${ev.kod} (${ev.app})`);
  try {
    const existing = await api('GET', `/apps/${ev.app}/appEvents?limit=50`);
    let e = existing.data.find((x) => x.attributes.referenceName === ev.ref);
    if (e) {
      console.log('  zaten var:', e.id, e.attributes.eventState);
      if (!e.attributes.deepLink) await api('PATCH', `/appEvents/${e.id}`, { data: { type: 'appEvents', id: e.id, attributes: { deepLink: ev.link } } });
    }
    else {
      const territories = ev.world ? await appTerritories(ev.app) : ['TUR'];
      console.log('  ülke sayısı:', territories.length);
      const attrs = { referenceName: ev.ref, deepLink: ev.link, badge: ev.badge, purchaseRequirement: 'NO_COST_ASSOCIATED', primaryLocale: ev.primary, priority: 'HIGH', purpose: 'APPROPRIATE_FOR_ALL_USERS',
        territorySchedules: [{ territories, publishStart: ev.when[0], eventStart: ev.when[1], eventEnd: ev.when[2] }] };
      try {
        e = (await api('POST', '/appEvents', { data: { type: 'appEvents', attributes: attrs, relationships: { app: { data: { type: 'apps', id: ev.app } } } } })).data;
      } catch (err) {
        if (!ev.world) throw err;
        console.log('  tüm ülkelerle olmadı, yedek liste deneniyor:', err.message.slice(0, 300));
        attrs.territorySchedules[0].territories = FALLBACK;
        e = (await api('POST', '/appEvents', { data: { type: 'appEvents', attributes: attrs, relationships: { app: { data: { type: 'apps', id: ev.app } } } } })).data;
      }
      console.log('  oluşturuldu:', e.id);
    }
    const locs = (await api('GET', `/appEvents/${e.id}/localizations?limit=20`)).data;
    for (const [locale, [name, shortDescription, longDescription]] of Object.entries(ev.loc)) {
      let l = locs.find((x) => x.attributes.locale === locale);
      if (l) await api('PATCH', `/appEventLocalizations/${l.id}`, { data: { type: 'appEventLocalizations', id: l.id, attributes: { name, shortDescription, longDescription } } });
      else l = (await api('POST', '/appEventLocalizations', { data: { type: 'appEventLocalizations', attributes: { locale, name, shortDescription, longDescription }, relationships: { appEvent: { data: { type: 'appEvents', id: e.id } } } } })).data;
      const shots = (await api('GET', `/appEventLocalizations/${l.id}/appEventScreenshots`)).data;
      const have = new Set();
      for (const s of shots) {
        const st = s.attributes.assetDeliveryState?.state;
        console.log(`  ${locale} görsel ${s.attributes.appEventAssetType}: ${st}`);
        if (st === 'AWAITING_UPLOAD') {
          try { await api('PATCH', `/appEventScreenshots/${s.id}`, { data: { type: 'appEventScreenshots', id: s.id, attributes: { uploaded: true } } }); have.add(s.attributes.appEventAssetType); continue; }
          catch (err) { console.log('   tamamlanamadı, silinip yeniden yüklenecek'); await api('DELETE', `/appEventScreenshots/${s.id}`); continue; }
        }
        if (st === 'FAILED') { await api('DELETE', `/appEventScreenshots/${s.id}`); continue; }
        have.add(s.attributes.appEventAssetType);
      }
      if (!have.has('EVENT_CARD')) await upload(l.id, 'EVENT_CARD', `etkinlik/${ev.kod}-kart.png`);
      if (!have.has('EVENT_DETAILS_PAGE')) await upload(l.id, 'EVENT_DETAILS_PAGE', `etkinlik/${ev.kod}-detay.png`);
      console.log(`  ${locale}: metin ve görseller tamam`);
    }
    if (!SUBMIT) { summary.push(`✅ ${ev.kod}: hazır, gönderilmedi`); continue; }
    const subs = (await api('GET', `/reviewSubmissions?filter[app]=${ev.app}&filter[platform]=IOS&limit=20`)).data;
    console.log('  açık incelemeler:', subs.map((s) => s.attributes.state).join(', ') || 'yok');
    let sub = subs.find((s) => s.attributes.state === 'READY_FOR_REVIEW');
    if (sub) {
      const items = (await api('GET', `/reviewSubmissions/${sub.id}/items?limit=20`)).data;
      const other = items.filter((i) => !i.relationships?.appEvent?.data);
      console.log('  hazır bekleyen gönderimde öğe:', items.length, 'etkinlik dışı:', other.length);
      if (other.length) { summary.push(`⚠️ ${ev.kod}: içinde başka öğe olan taslak gönderim var, göndermedim`); continue; }
    } else {
      sub = (await api('POST', '/reviewSubmissions', { data: { type: 'reviewSubmissions', attributes: { platform: 'IOS' }, relationships: { app: { data: { type: 'apps', id: ev.app } } } } })).data;
    }
    try {
      await api('POST', '/reviewSubmissionItems', { data: { type: 'reviewSubmissionItems', relationships: { reviewSubmission: { data: { type: 'reviewSubmissions', id: sub.id } }, appEvent: { data: { type: 'appEvents', id: e.id } } } } });
    } catch (err) { if (!/already|ENTITY_ERROR.RELATIONSHIP.INVALID|duplicate/i.test(err.message)) throw err; console.log('  öğe zaten ekli olabilir:', err.message.slice(0, 200)); }
    await api('PATCH', `/reviewSubmissions/${sub.id}`, { data: { type: 'reviewSubmissions', id: sub.id, attributes: { submitted: true } } });
    summary.push(`✅ ${ev.kod}: incelemeye gönderildi`);
  } catch (err) {
    console.log('  HATA:', err.message);
    summary.push(`❌ ${ev.kod}: ${err.message.slice(0, 400)}`);
  }
}
console.log('\nÖZET\n' + summary.join('\n'));

export type Ev = { title?: string | null; notes?: string | null; location?: string | null; url?: string | null; allDay?: boolean; start: number };
const LINK = /zoom\.us|zoom\.com|teams\.(?:microsoft|live)\.com|meet\.google\.com|webex\.com|whereby\.com|gotomeet|bluejeans|skype\.com|facetime\.apple\.com/i;
const WORD = /toplant[ıi]|görüşme|mülakat|brifing|sunum|meeting|call\b|sync|stand-?up|interview|review|1:1|besprechung|termin|meeting|reuni[óo]n|llamada|entrevista|r[ée]union|appel|entretien/i;
/** Toplantıya benzeyen etkinlikler: görüntülü görüşme bağlantısı ya da adında toplantı sözü geçenler. Uygulamanın kendi eklediği görevler sayılmaz. */
export function pickMeetings(list: Ev[], now: number, max = 20): { title: string; start: number }[] {
  const seen = new Set<string>();
  return list
    .filter((e) => !e.allDay && e.start > now && !/· Sözden İşe/.test(e.notes ?? '') && (LINK.test(`${e.url ?? ''} ${e.location ?? ''} ${e.notes ?? ''}`) || WORD.test(e.title ?? '')))
    .sort((a, b) => a.start - b.start)
    .map((e) => ({ title: (e.title ?? '').trim() || 'Toplantı', start: e.start }))
    .filter((e) => { const k = e.title + e.start; if (seen.has(k)) return false; seen.add(k); return true; })
    .slice(0, max);
}

// Helpers for the "cinematic" portfolio: plain-language titles, and a parser
// that turns each case-study markdown body into structured sections.

export const PLAIN: Record<string, string> = {
  'air-canada-otp': 'Helping operations teams act on AI predictions',
  'air-canada': 'Making forecasts easy to review',
  'cae': 'Smarter scheduling for pilot training',
  'canada-post-ipad': 'Parcel tracking, built for the iPad',
  'canada-post-windows': 'Bringing Canada Post to Windows',
  'canada-post': 'One app for Canada Post',
  'cibc-credit-card': 'A clearer credit card application',
  'cibc': 'Helping customers choose the right account',
  'government-of-ontario': 'Safety training that is easy to find and use',
  'milk-org': 'A clearer structure for milk.org',
  'rbc-express-dashboard': 'A dashboard that adapts to the business',
  'rbc-forgot-password': 'Password recovery that works on any device',
  'rbc-fx': 'Cross-border payments in one place',
  'rbc': 'Business clients receive payments instantly',
  'td-auto-insurance': 'A simpler auto insurance quote',
  'td-trader': 'A trading platform for novices and experts',
  'td': 'An easier travel insurance quote',
};

// One-line summary: the description up to the first " — " (the part after it carries the metrics).
export const summary = (desc: string) => desc.split(' — ')[0].replace(/\.$/, '');

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const inline = (s: string) =>
  esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*])\*([^*]+)\*(?!\*)/g, '$1<em>$2</em>');

export type Fig = { imgs: { src: string; alt: string }[]; caption: string };
export type Sec = { title: string; key: string; bullets: string[]; paras: string[]; note: string; figs: Fig[] };

export function parseCase(body: string) {
  const parts = body.split(/^## /m);
  const pre = parts.shift() || '';
  const role = (pre.match(/^\*Role:\s*(.+?)\.?\*\s*$/m) || [])[1] || '';
  const secs: Sec[] = parts.map((raw) => {
    const nl = raw.indexOf('\n');
    const title = raw.slice(0, nl).trim();
    let rest = raw.slice(nl + 1);
    const figs: Fig[] = [];
    rest = rest.replace(/<figure[^>]*>[\s\S]*?<\/figure>/g, (m) => {
      const imgs = [...m.matchAll(/<img[^>]*?src="([^"]+)"[^>]*?alt="([^"]*)"/g)].map((x) => ({ src: x[1], alt: x[2] }));
      const cap = (m.match(/<figcaption>([\s\S]*?)<\/figcaption>/) || [])[1] || '';
      if (imgs.length) figs.push({ imgs, caption: cap.replace(/\s+/g, ' ').trim() });
      return '';
    });
    const lines = rest.split('\n').map((l) => l.trim()).filter(Boolean);
    const bullets = lines.filter((l) => /^[-*] /.test(l)).map((l) => l.replace(/^[-*] /, ''));
    const others = lines.filter((l) => !/^[-*] /.test(l) && !l.startsWith('<'));
    const note = others.find((l) => /^\*[^*].*\*$/.test(l)) || '';
    const paras = others.filter((l) => l !== note);
    return { title, key: title.toLowerCase(), bullets, paras, note: note.replace(/^\*|\*$/g, ''), figs };
  });
  return { role, secs };
}

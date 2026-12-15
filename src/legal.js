// Retrieval, answer generation, document analysis and risk rules.
// LegalMind AI - analysis and retrieval engine.
// Retrieval + citation layer over a bundled corpus of publicly published Egyptian legal texts.
// Answers are produced by a language model only when retrieved sources are supplied; otherwise an
// extractive answer is returned. Nothing here is legal advice.
import corpus from './corpus.js';
import templates from './templates.js';

const MODEL = '@cf/meta/llama-3.3-70b-instruct-fp8-fast';
const FALLBACK_MODEL = '@cf/openai/gpt-oss-20b';

/* ---------------------------------------------------------------- text utils */

const AR_DIACRITICS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g;
const STOP = new Set(('من في على عن الى إلى ان أن إن ما لا هل ثم او أو و التي الذي هذا هذه كان يكون مع بعد قبل كل أي اي بين عند كما قد لم لن هو هي هم نحن أنا انا ذلك تلك حيث اذ إذ متى كيف لماذا ايضا أيضا وقد وكان ولا وما ومن وفي وعن وعلى الا إلا لكن لكنه فإن فان به بها له لها فيه فيها عليه عليها اليه إليه عنه عنها').split(/\s+/));

export function norm(s) {
  return String(s || '')
    .normalize('NFKC')
    .replace(AR_DIACRITICS, '')
    .replace(/\u0640/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '')
    .toLowerCase();
}
function stripPrefix(w) {
  if (w.length > 4 && /^(وال|بال|كال|فال|لل|ال)/.test(w)) return w.replace(/^(وال|بال|كال|فال|لل|ال)/, '');
  if (w.length > 3 && /^[وفبكل]/.test(w)) return w.slice(1);
  return w;
}
export function tokens(s) {
  const out = [];
  const parts = norm(s).replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/);
  for (const p of parts) {
    if (!p || p.length < 2) continue;
    if (STOP.has(p)) continue;
    const t = stripPrefix(p);
    if (t.length < 2 || STOP.has(t)) continue;
    out.push(t);
  }
  return out;
}

/* ---------------------------------------------------------------- BM25 index */

const K1 = 1.35, B = 0.72;
function buildIndex(articles) {
  const docs = articles.map((a) => {
    const tf = new Map();
    const tk = tokens(a.t);
    for (const t of tk) tf.set(t, (tf.get(t) || 0) + 1);
    return { a, tf, len: tk.length || 1, norm: norm(a.t) };
  });
  const df = new Map();
  for (const d of docs) for (const t of d.tf.keys()) df.set(t, (df.get(t) || 0) + 1);
  const avg = docs.reduce((s, d) => s + d.len, 0) / Math.max(1, docs.length);
  return { docs, df, avg, N: docs.length };
}
const INDEX = buildIndex(corpus.articles);

function scoreDocs(qtokens, filter) {
  const qset = [...new Set(qtokens)];
  const scored = [];
  for (const d of INDEX.docs) {
    if (filter && !filter(d.a)) continue;
    let s = 0;
    for (const t of qset) {
      const f = d.tf.get(t);
      if (!f) continue;
      const df = INDEX.df.get(t) || 0;
      const idf = Math.log(1 + (INDEX.N - df + 0.5) / (df + 0.5));
      s += idf * ((f * (K1 + 1)) / (f + K1 * (1 - B + (B * d.len) / INDEX.avg)));
    }
    if (s > 0) scored.push({ a: d.a, score: s });
  }
  scored.sort((x, y) => y.score - x.score);
  return scored;
}

function docOf(a) { return corpus.docs[a.d]; }
function citeOf(a) {
  const d = docOf(a);
  return {
    doc_id: d.id,
    title_ar: d.title_ar, title_en: d.title_en,
    ref_ar: d.ref_ar, ref_en: d.ref_en,
    article: a.n, article_note: a.x || null, page: a.p,
    text: a.t,
    source_url: d.source_url,
    source_name_ar: d.source_name_ar, source_name_en: d.source_name_en,
    category: d.category,
  };
}

export function search(q, opts = {}) {
  const qt = tokens(q);
  if (!qt.length) return { total: 0, results: [] };
  const cat = opts.category && opts.category !== 'all' ? opts.category : null;
  const docId = opts.doc && opts.doc !== 'all' ? opts.doc : null;
  const filter = (a) => {
    const d = docOf(a);
    if (cat && d.category !== cat) return false;
    if (docId && d.id !== docId) return false;
    return true;
  };
  let scored = scoreDocs(qt, filter);
  const qn = norm(q).trim();
  if (qn.length > 8) {
    for (const s of scored) {
      const d = INDEX.docs.find((x) => x.a === s.a);
      if (d && d.norm.includes(qn)) s.score *= 1.6;
    }
    scored.sort((x, y) => y.score - x.score);
  }
  const offset = Math.max(0, parseInt(opts.offset || '0', 10) || 0);
  const limit = Math.min(50, Math.max(1, parseInt(opts.limit || '12', 10) || 12));
  const slice = scored.slice(offset, offset + limit);
  return {
    total: scored.length,
    offset,
    limit,
    results: slice.map((s) => ({ ...citeOf(s.a), score: Math.round(s.score * 100) / 100 })),
  };
}

/* ---------------------------------------------------------------- corpus metadata */

export function meta() {
  const byCat = {};
  for (const d of corpus.docs) byCat[d.category] = (byCat[d.category] || 0) + d.articles;
  return {
    generated: corpus.generated,
    note_ar: corpus.note_ar, note_en: corpus.note_en,
    docs: corpus.docs.map((d) => ({
      id: d.id, title_ar: d.title_ar, title_en: d.title_en, ref_ar: d.ref_ar, ref_en: d.ref_en,
      category: d.category, category_ar: d.category_ar, category_en: d.category_en,
      year: d.year, jurisdiction: d.jurisdiction, jurisdiction_en: d.jurisdiction_en,
      articles: d.articles, pages: d.pages, chars: d.chars,
      source_url: d.source_url, source_name_ar: d.source_name_ar, source_name_en: d.source_name_en,
    })),
    totals: { docs: corpus.docs.length, articles: corpus.articles.length, categories: Object.keys(byCat).length, chars: corpus.articles.reduce((s, a) => s + a.t.length, 0) },
    templates: templates.templates.map((t) => ({ id: t.id, title_ar: t.title_ar, title_en: t.title_en, type_ar: t.type_ar, type_en: t.type_en, clauses: t.clauses.length })),
    templates_note_ar: templates.note_ar, templates_note_en: templates.note_en,
  };
}

export function templateText(id) {
  const t = templates.templates.find((x) => x.id === id);
  if (!t) return null;
  return { ...t, text: t.clauses.map((c, i) => `المادة ${i + 1} — ${c.h_ar}\n${c.t_ar}`).join('\n\n') };
}

/* ---------------------------------------------------------------- risk rules */

const RULES = [
  { id: 'unlimited-liability', sev: 'high', re: /مسؤولية[^.]{0,40}(دون حد|بلا حد|غير محدودة|الكاملة)[^.]{0,60}|دون حد أقصى للمسؤولية|دون حد أقصى/,
    ar: 'مسؤولية مفتوحة دون سقف مالي', en: 'Open-ended liability with no cap',
    why_ar: 'البند يفتح المسؤولية دون سقف، فتتحول أي مخالفة صغيرة إلى مبلغ غير محدد يمكن أن يتجاوز قيمة العقد نفسه.',
    why_en: 'The clause leaves liability uncapped, so a small breach can expose the party to an amount larger than the contract value.',
    q_ar: ['ما السقف الأقصى للمسؤولية الذي نقبله؟', 'هل يمكن ربط السقف بقيمة العقد أو بالأجر المدفوع؟'],
    q_en: ['What liability cap do we accept?', 'Can the cap be tied to the contract value or fees paid?'] },
  { id: 'one-sided-termination', sev: 'high', re: /(يجوز للطرف الأول|يجوز للمالك|يجوز لصاحب العمل|يجوز للعميل)[^.]{0,80}(في أي وقت|دون إبداء أسباب|فورًا|فورا)[^.]{0,80}(دون|بإخطار)/,
    ar: 'إنهاء من طرف واحد دون مقابل', en: 'One-sided termination with no compensation',
    why_ar: 'الطرف الآخر يستطيع الخروج في أي وقت بينما يتحمل الطرف المقابل تكاليف الإعداد والالتزامات المستمرة.',
    why_en: 'The other side can exit at will while the counterparty carries setup costs and ongoing obligations.',
    q_ar: ['ما الحد الأدنى للإخطار؟', 'هل يوجد تعويض عن الإنهاء المبكر؟'],
    q_en: ['What is the minimum notice period?', 'Is there any compensation for early termination?'] },
  { id: 'waiver-of-rights', sev: 'high', re: /تنازل[^.]{0,60}(نهائيًا|نهائيا|عن أي حقوق|عن حقوقه)|التنازل نهائيًا عن أي حقوق/,
    ar: 'تنازل عن حقوق مقررة قانونًا', en: 'Waiver of statutory rights',
    why_ar: 'التنازل المسبق عن حقوق مقررة قانونًا قد يكون باطلًا في بعض الأحكام، ويضع الطرف في موقف أضعف في أي نزاع.',
    why_en: 'A blanket advance waiver of statutory rights may be unenforceable and leaves the party weaker in any dispute.',
    q_ar: ['أي الحقوق تحديدًا المطلوب التنازل عنها؟', 'هل التنازل مشروط بمقابل واضح؟'],
    q_en: ['Which specific rights are being waived?', 'Is the waiver tied to clear consideration?'] },
  { id: 'unilateral-amendment', sev: 'high', re: /(يجوز للطرف الأول|يجوز للعميل|يجوز للشركة|يجوز لصاحب العمل)[^.]{0,60}(تعديل)[^.]{0,60}(منفردًا|منفردا|بإخطار|دون موافقة)/,
    ar: 'تعديل العقد من طرف واحد', en: 'Unilateral amendment right',
    why_ar: 'حق التعديل المنفرد يعني أن الشروط التي وافقت عليها اليوم قد تتغير غدًا دون موافقتك.',
    why_en: 'A unilateral amendment right means the terms you agreed to can change tomorrow without your consent.',
    q_ar: ['هل التعديل مقصور على نطاق محدد؟', 'هل يوجد حق رفض أو إنهاء عند التعديل؟'],
    q_en: ['Is the amendment limited to a defined scope?', 'Is there a right to object or terminate on amendment?'] },
  { id: 'foreign-law-forum', sev: 'high', re: /يخضع[^.]{0,60}(لقانون|لأحكام قانون)[^.]{0,60}(إنجلترا|ديلاوير|سويسرا|أجنبي|الولايات المتحدة)|تختص محاكم لندن|مركز تحكيم بدولة/,
    ar: 'قانون أجنبي أو تحكيم خارج مصر', en: 'Foreign governing law or offshore arbitration',
    why_ar: 'اللجوء لقانون ومحكمة أجنبية يرفع تكلفة التقاضي ويجعل إنفاذ أي حكم أصعب داخل مصر.',
    why_en: 'A foreign forum raises the cost of any dispute and makes enforcement inside Egypt harder.',
    q_ar: ['هل يمكن تعديل القانون الواجب التطبيق إلى القانون المصري؟', 'من يتحمل تكاليف التحكيم؟'],
    q_en: ['Can the governing law move to Egyptian law?', 'Who bears the arbitration costs?'] },
  { id: 'auto-renewal', sev: 'medium', re: /(تجديد تلقائي|يُجدد العقد تلقائيًا|يجدد العقد تلقائيا)/,
    ar: 'تجديد تلقائي بمدة إخطار طويلة', en: 'Automatic renewal with a long notice window',
    why_ar: 'التجديد التلقائي مع نافذة إخطار طويلة يجعل تفويت موعد الإخطار التزامًا بعقد لم تعد تريده.',
    why_en: 'Auto-renewal plus a long notice window turns a missed date into another full term.',
    q_ar: ['كم مدة الإخطار المطلوبة لعدم التجديد؟', 'هل يمكن تحويلها إلى تجديد باتفاق صريح؟'],
    q_en: ['How long is the non-renewal notice?', 'Can renewal require explicit agreement instead?'] },
  { id: 'excessive-penalty', sev: 'high', re: /(شرط جزائي|غرامة تأخير|تعويض مقطوع)[^.]{0,80}(أضعاف|دون حد أقصى|عن كل يوم|عن كل أسبوع|٥٠٠٫٠٠٠)/,
    ar: 'شرط جزائي أو غرامة تأخير غير متناسبة', en: 'Disproportionate penalty or delay damages',
    why_ar: 'الغرامة اليومية أو المتعددة بلا سقف قد تتجاوز قيمة العقد كله خلال أسابيع، وقد تفتح باب المطالبة القضائية بتخفيضها.',
    why_en: 'Uncapped daily or multiplied penalties can exceed the whole contract value within weeks and invite litigation over reduction.',
    q_ar: ['هل يوجد سقف للغرامة كنسبة من قيمة العقد؟', 'هل تُحسب على أيام التأخير الفعلية فقط؟'],
    q_en: ['Is there a cap as a percentage of contract value?', 'Do penalties apply only to actual delay days?'] },
  { id: 'long-payment', sev: 'medium', re: /(تسعين يومًا|ستين يومًا|٩٠ يومًا|٦٠ يومًا)[^.]{0,40}(من تاريخ الفاتورة|من الفاتورة)/,
    ar: 'مدة سداد طويلة', en: 'Long payment term',
    why_ar: 'مدة السداد الطويلة تحمّل المورد تكلفة التمويل، وأي تأخير إضافي فيها يصبح ضغطًا نقديًا مباشرًا.',
    why_en: 'A long payment window shifts financing cost to the supplier, and any further delay becomes direct cash pressure.',
    q_ar: ['ما مدة السداد المعتادة في هذا القطاع؟', 'هل يوجد تعويض عن التأخير في السداد؟'],
    q_en: ['What is the market-standard payment term?', 'Is there compensation for late payment?'] },
  { id: 'broad-noncompete', sev: 'medium', re: /حظر المنافسة|عدم العمل في أي شركة[^.]{0,80}(سنوات|سنين)/,
    ar: 'حظر منافسة واسع جغرافيا وطويل', en: 'Broad geographic and time non-compete',
    why_ar: 'حظر المنافسة لسنوات وبلا حدود جغرافية قد يمنع الطرف من العمل في مجاله بالكامل، وهو ما قد لا يصمد أمام القضاء.',
    why_en: 'A multi-year, geography-wide restriction can bar the person from their whole field and may not survive judicial review.',
    q_ar: ['ما النطاق الجغرافي والمدة المعقولان؟', 'هل يوجد مقابل مالي مقابل الحظر؟'],
    q_en: ['What geographic scope and duration are reasonable?', 'Is there paid consideration for the restriction?'] },
  { id: 'no-liability-owner', sev: 'high', re: /لا يتحمل (المالك|الطرف الأول|العميل)[^.]{0,60}أي مسؤولية|دون أي تعويض عن الأرباح المتوقعة/,
    ar: 'إعفاء طرف من كل مسؤولية', en: 'Full exclusion of one side’s liability',
    why_ar: 'الإعفاء الكامل لطرف مع تحميل الطرف الآخر كل الأضرار يجعل العقد غير متوازن ويصعب الدفاع عنه في نزاع.',
    why_en: 'A full exemption for one side while loading all damage on the other makes the contract unbalanced and hard to defend.',
    q_ar: ['هل يمكن توزيع المسؤولية بالتساوي بين الطرفين؟', 'هل يشمل الإعفاء الإهمال الجسيم؟'],
    q_en: ['Can liability be shared equally?', 'Does the exclusion cover gross negligence?'] },
  { id: 'ip-overreach', sev: 'medium', re: /(الملكية الفكرية)[^.]{0,80}(خارج ساعات العمل|أجهزته الخاصة)/,
    ar: 'انتقال ملكية فكرية واسع جدًا', en: 'Very broad IP assignment',
    why_ar: 'انتقال ملكية أي عمل ينتجه الشخص حتى خارج ساعات العمل وبأجهزته الخاصة يمس أعماله الشخصية والمستقلة.',
    why_en: 'Assigning everything produced even off-hours and on personal devices reaches the person’s own independent work.',
    q_ar: ['هل يمكن قصر الانتقال على الأعمال المتعلقة بالعمل؟', 'ما موقف المشاريع الشخصية السابقة؟'],
    q_en: ['Can the assignment be limited to work-related output?', 'What about prior personal projects?'] },
  { id: 'indefinite-confidentiality', sev: 'medium', re: /(سرية)[^.]{0,60}(مدة غير محددة|غير محددة|دون أي مقابل|بعد انتهاء العقد)/,
    ar: 'التزام سرية مفتوح المدة', en: 'Open-ended confidentiality duty',
    why_ar: 'التزام السرية بلا مدة ولا مقابل يقيّد الطرف إلى ما لا نهاية ويصعب إثبات الوفاء به.',
    why_en: 'An unlimited, unpaid confidentiality duty restricts the party indefinitely and is hard to prove compliance with.',
    q_ar: ['ما المدة المعقولة للسرية (سنتان إلى خمس)؟', 'هل يوجد استثناء للمعلومات المعلنة؟'],
    q_en: ['What is a reasonable term (2-5 years)?', 'Is publicly available information excluded?'] },
  { id: 'no-force-majeure', sev: 'medium', re: /قوة قاهرة/, negate: true,
    ar: 'لا يوجد بند قوة قاهرة', en: 'No force majeure clause',
    why_ar: 'غياب بند القوة القاهرة يعني أن أي توقف خارج السيطرة (تعطل، قرار إداري، كارثة) قد يُحمّل الطرف المسؤولية.',
    why_en: 'Without a force majeure clause, any interruption outside the party’s control can be treated as a breach.',
    q_ar: ['هل نضيف بند قوة قاهرة يوقف الالتزامات مؤقتًا؟', 'ما الإخطار المطلوب عند وقوعها؟'],
    q_en: ['Should we add a force majeure clause suspending obligations?', 'What notice is required when it occurs?'] },
  { id: 'data-transfer', sev: 'high', re: /(بيانات|معلومات)[^.]{0,80}(خارج مصر|مزودي خدمات)[^.]{0,80}(دون|بلا)[^.]{0,40}(موافقة|ضمانات)/,
    ar: 'نقل بيانات بلا ضمانات حماية', en: 'Data transfer without protection guarantees',
    why_ar: 'نقل بيانات خارج مصر دون ضمانات تعاقدية يخالف قواعد حماية البيانات ويعرّض الطرف لمسؤولية تنظيمية.',
    why_en: 'Transferring data abroad without contractual safeguards breaches data-protection expectations and exposes the party to regulatory risk.',
    q_ar: ['ما الضمانات التعاقدية المطلوبة للنقل؟', 'من المسؤول عن أي اختراق للبيانات؟'],
    q_en: ['What contractual safeguards are required?', 'Who is liable for a data breach?'] },
  { id: 'assignment-consent', sev: 'low', re: /(التنازل|تأجير من الباطن)[^.]{0,60}(بموافقة|موافقة كتابية)/,
    ar: 'قيد على التنازل عن العقد', en: 'Restriction on assignment',
    why_ar: 'الالتزام بموافقة كتابية مسبقة قد يعطّل صفقات مستقبلية إذا رفض الطرف الآخر الموافقة دون سبب.',
    why_en: 'A prior written-consent requirement can block future deals if the other side withholds consent.',
    q_ar: ['هل الموافقة يجب ألا تُحجب دون سبب معقول؟', 'ما الاستثناءات (الشركات الشقيقة مثلًا)؟'],
    q_en: ['Should consent be non-unreasonably withheld?', 'What carve-outs apply (e.g. affiliates)?'] },
];

const SEV_ORDER = { high: 0, medium: 1, low: 2 };

export function splitClauses(text) {
  const t = String(text || '').replace(/\r/g, '');
  const byArticle = t.split(/(?=^\s*(?:المادة|البند|الماده)\s)/m).map((s) => s.trim()).filter(Boolean);
  let parts = byArticle.length > 1 ? byArticle : t.split(/\n{2,}/).map((s) => s.trim()).filter(Boolean);
  if (parts.length < 3) parts = t.split(/(?<=[.؟!])\s+/).map((s) => s.trim()).filter((s) => s.length > 40);
  return parts.slice(0, 80).map((p, i) => {
    const head = p.match(/^(?:المادة|البند|الماده)\s*([^\n—:-]{1,40})/);
    const title = head ? head[1].trim() : null;
    const numMatch = p.match(/^(?:المادة|البند|الماده)\s*([^\s:—\-]{1,14})/);
    const label = numMatch ? numMatch[1].replace(/[:：]$/, '') : null;
    return { i: i + 1, title, label, text: p.replace(/\s+/g, ' ').slice(0, 1200) };
  });
}

export function detectRisks(text, lang = 'ar') {
  const clauses = splitClauses(text);
  const joined = clauses.map((c) => c.text).join('\n');
  const flags = [];
  for (const r of RULES) {
    if (r.negate) {
      if (!r.re.test(joined)) {
        flags.push({ rule: r.id, severity: r.sev, title: lang === 'en' ? r.en : r.ar, reason: lang === 'en' ? r.why_en : r.why_ar, questions: lang === 'en' ? r.q_en : r.q_ar, clause: null });
      }
      continue;
    }
    for (const c of clauses) {
      if (r.re.test(c.text)) {
        flags.push({ rule: r.id, severity: r.sev, title: lang === 'en' ? r.en : r.ar, reason: lang === 'en' ? r.why_en : r.why_ar, questions: lang === 'en' ? r.q_en : r.q_ar, clause: c });
        break;
      }
    }
  }
  flags.sort((a, b) => SEV_ORDER[a.severity] - SEV_ORDER[b.severity]);
  return { clauses, flags };
}

export function extractEntities(text) {
  const t = String(text || '');
  const dates = [...t.matchAll(/\b\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}\b/g)].map((m) => m[0]);
  const arDates = [...t.matchAll(/(\d{1,2})\s+(يناير|فبراير|مارس|أبريل|ابريل|مايو|يونيو|يوليو|أغسطس|اغسطس|سبتمبر|أكتوبر|اكتوبر|نوفمبر|ديسمبر)\s+(\d{4})/g)].map((m) => m[0]);
  const amounts = [...t.matchAll(/(\d[\d.,٫]*)\s*(جنيه|ج\.م|دولار|ريال|درهم|يورو)/g)].map((m) => m[0]);
  const percents = [...t.matchAll(/(\d+(?:[.,]\d+)?)\s*٪|(\d+(?:[.,]\d+)?)\s*%/g)].map((m) => m[0]);
  const emails = [...t.matchAll(/[\w.+-]+@[\w-]+\.[\w.]+/g)].map((m) => m[0]);
  const phones = [...t.matchAll(/(?:\+?20|0)?1[0125]\d{8}/g)].map((m) => m[0]);
  const ids = [...t.matchAll(/\b\d{14}\b/g)].map((m) => m[0]);
  const parties = [...t.matchAll(/(?:بين|الطرف الأول|الطرف الثاني)[^.\n]{0,90}/g)].map((m) => m[0].trim()).slice(0, 6);
  return {
    dates: [...new Set([...dates, ...arDates])].slice(0, 12),
    amounts: [...new Set(amounts)].slice(0, 12),
    percents: [...new Set(percents)].slice(0, 8),
    emails: [...new Set(emails)].slice(0, 6),
    phones: [...new Set(phones)].slice(0, 6),
    national_ids: [...new Set(ids)].slice(0, 4),
    parties: [...new Set(parties)].slice(0, 4),
  };
}

/* key contract fields, each tied to the clause it came from */
function lcsDiff(a, b) {
  const n = a.length, m = b.length;
  if (n * m > 40000) return { added: b.slice(0, 60), removed: a.slice(0, 60) };
  const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i -= 1) {
    for (let j = m - 1; j >= 0; j -= 1) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const added = [], removed = [];
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) { i += 1; j += 1; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) { removed.push(a[i]); i += 1; }
    else { added.push(b[j]); j += 1; }
  }
  while (i < n) { removed.push(a[i]); i += 1; }
  while (j < m) { added.push(b[j]); j += 1; }
  return { added, removed };
}

export function diffDocuments(oldText, newText) {
  const A = splitClauses(oldText);
  const B = splitClauses(newText);
  const TA = A.map((c) => new Set(tokens(c.text)));
  const TB = B.map((c) => new Set(tokens(c.text)));
  const cov = (i, j) => {
    const a = TA[i], b = TB[j];
    if (!a.size || !b.size) return 0;
    let hit = 0;
    for (const t of b) if (a.has(t)) hit += 1;
    return hit / Math.min(a.size, b.size);
  };
  const n = A.length, m = B.length;
  const dp = Array.from({ length: n + 1 }, () => new Float32Array(m + 1));
  for (let i = 1; i <= n; i += 1) dp[i][0] = dp[i - 1][0] - 0.45;
  for (let j = 1; j <= m; j += 1) dp[0][j] = dp[0][j - 1] - 0.45;
  for (let i = 1; i <= n; i += 1) {
    for (let j = 1; j <= m; j += 1) {
      const c = cov(i - 1, j - 1);
      const diag = dp[i - 1][j - 1] + (c >= 0.25 ? c : -0.6);
      dp[i][j] = Math.max(diag, dp[i - 1][j] - 0.45, dp[i][j - 1] - 0.45);
    }
  }
  const rows = [];
  let i = n, j = m;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0) {
      const c = cov(i - 1, j - 1);
      const diag = dp[i - 1][j - 1] + (c >= 0.25 ? c : -0.6);
      if (Math.abs(dp[i][j] - diag) < 1e-6 && c >= 0.25) {
        const a = A[i - 1], b = B[j - 1];
        if (norm(a.text) === norm(b.text)) {
          rows.push({ status: 'same', clause_index: a.i, other_clause_index: b.i, label: a.label, other_label: b.label, text: a.text.slice(0, 500), other_text: b.text.slice(0, 500), added: [], removed: [] });
        } else {
          const d = lcsDiff(tokens(a.text), tokens(b.text));
          rows.push({ status: 'changed', clause_index: a.i, other_clause_index: b.i, label: a.label, other_label: b.label, text: a.text.slice(0, 500), other_text: b.text.slice(0, 500), added: d.added.slice(0, 25), removed: d.removed.slice(0, 25) });
        }
        i -= 1; j -= 1;
        continue;
      }
    }
    if (i > 0 && (j === 0 || dp[i][j] === dp[i - 1][j] - 0.45 || dp[i - 1][j] >= dp[i][j - 1])) {
      const a = A[i - 1];
      rows.push({ status: 'removed', clause_index: a.i, other_clause_index: null, label: a.label, other_label: null, text: a.text.slice(0, 500), other_text: '', added: [], removed: [] });
      i -= 1;
    } else {
      const b = B[j - 1];
      rows.push({ status: 'added', clause_index: null, other_clause_index: b.i, label: null, other_label: b.label, text: '', other_text: b.text.slice(0, 500), added: [], removed: [] });
      j -= 1;
    }
  }
  rows.reverse();
  const counts = { same: 0, changed: 0, added: 0, removed: 0 };
  for (const r of rows) counts[r.status] += 1;
  return {
    method: 'lexical',
    note_ar: 'مقارنة لفظية بين النسختين: تبين البنود التي أضيفت أو حُذفت أو تغيرت، والكلمات التي زادت أو نقصت داخل البند. ليست حكمًا قانونيًا.',
    note_en: 'A word-level comparison of the two versions: clauses added, removed or changed, and the words that appeared or disappeared inside a changed clause. Not a legal opinion.',
    counts, rows,
  };
}

const AR_NUM = { 'عشره': 10, 'عشرة': 10, 'خمسه': 5, 'خمسة': 5, 'خمسه عشر': 15, 'خمسة عشر': 15, 'ثلاثين': 30, 'ثلاثون': 30, 'ستين': 60, 'ستون': 60, 'تسعين': 90, 'تسعون': 90, 'عشرين': 20, 'عشرون': 20, 'اربعين': 40, 'أربعين': 40, 'خمسين': 50, 'خمسون': 50, 'سبعه': 7, 'سبعة': 7, 'ثلاثه': 3, 'ثلاثة': 3, 'شهرين': 2, 'شهر': 1, 'سنه': 1, 'سنة': 1 };
const AR_MONTH = { 'يناير': 1, 'فبراير': 2, 'مارس': 3, 'ابريل': 4, 'أبريل': 4, 'مايو': 5, 'يونيو': 6, 'يوليو': 7, 'اغسطس': 8, 'أغسطس': 8, 'سبتمبر': 9, 'اكتوبر': 10, 'أكتوبر': 10, 'نوفمبر': 11, 'ديسمبر': 12 };
const AR_DAYS = { 'يوم': 1, 'يومان': 2, 'أيام': 1, 'ايام': 1, 'أسبوع': 7, 'اسبوع': 7, 'أسابيع': 7, 'اسابيع': 7, 'شهر': 30, 'أشهر': 30, 'اشهر': 30, 'سنة': 365, 'سنه': 365, 'سنوات': 365 };

function toAsciiDigits(s) {
  return String(s || '')
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06F0));
}
function isoOf(y, m, d) {
  if (!y || !m || !d) return null;
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (Number.isNaN(dt.getTime())) return null;
  return dt.toISOString().slice(0, 10);
}
function shiftDays(iso, days) {
  const dt = new Date(iso + 'T00:00:00Z');
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

export function extractDeadlines(clauses) {
  const out = [];
  for (const c of clauses || []) {
    const raw = String(c.text || '');
    const txt = toAsciiDigits(raw);
    const dates = [];
    let m;
    const reNumeric = /(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/g;
    while ((m = reNumeric.exec(txt))) {
      const y = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
      const iso = isoOf(y, Number(m[2]), Number(m[1]));
      if (iso) dates.push({ iso, raw: m[0] });
    }
    const reWords = /(\d{1,2})\s+(يناير|فبراير|مارس|ابريل|أبريل|مايو|يونيو|يوليو|اغسطس|أغسطس|سبتمبر|اكتوبر|أكتوبر|نوفمبر|ديسمبر)\s+(\d{4})/g;
    while ((m = reWords.exec(txt))) {
      const iso = isoOf(Number(m[3]), AR_MONTH[m[2]], Number(m[1]));
      if (iso) dates.push({ iso, raw: m[0] });
    }
    if (!dates.length) continue;
    const periodRe = /(?:قبل|خلال|مدة|مهلة)[^.\n]{0,30}?(\d{1,3}|[\u0621-\u064A]+)\s*(يوم|يومان|أيام|ايام|أسبوع|اسبوع|أسابيع|اسابيع|شهر|أشهر|اشهر|سنة|سنه|سنوات)/;
    const pm = txt.match(periodRe);
    let periodDays = null;
    if (pm) {
      const rawNum = pm[1];
      const n = /^\d+$/.test(rawNum) ? Number(rawNum) : (AR_NUM[rawNum] || AR_NUM[norm(rawNum)] || null);
      const unit = AR_DAYS[pm[2]] || null;
      if (n && unit) periodDays = n * unit;
    }
    for (const d of dates.slice(0, 3)) {
      out.push({
        kind: 'document',
        date: d.iso,
        raw: d.raw,
        clause_index: c.i,
        clause_text: raw.slice(0, 240),
        label_ar: 'تاريخ مكتوب في البند',
        label_en: 'a date written in the clause',
      });
      if (periodDays && periodDays > 0 && /قبل/.test(txt)) {
        out.push({
          kind: 'inference',
          date: shiftDays(d.iso, -periodDays),
          raw: `${d.raw} − ${periodDays} يومًا`,
          clause_index: c.i,
          clause_text: raw.slice(0, 240),
          label_ar: 'استنتاج: موعد الإخطار قبل التاريخ الوارد في البند',
          label_en: 'inferred: the notice deadline before the date in the clause',
        });
      }
    }
  }
  const seen = new Set();
  const rows = out.filter((r) => {
    const k = r.kind + r.date + r.clause_index;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  }).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)).slice(0, 20);
  return {
    method: 'lexical',
    note_ar: 'المواعيد هنا مأخوذة من نص المستند. البنود المعلّمة بـ«استنتاج» محسوبة من مهلة إخطار مكتوبة في البند، وليست مواعيد قانونية محسوبة منّا. راجعها مع محامٍ.',
    note_en: 'Dates here come from the document text. Items marked "inferred" are calculated from a notice period written in the clause; they are not legal deadlines we computed. Have a lawyer check them.',
    rows,
  };
}

export function compareToTemplate(docClauses, tpl) {
  const docs = (docClauses || []).map((c) => ({ i: c.i, text: String(c.text || ''), toks: tokens(c.text) }));
  const used = new Set();
  const rows = [];
  for (const tc of (tpl && tpl.clauses) || []) {
    const tt = tokens(tc.t_ar);
    if (!tt.length) continue;
    const set = new Set(tt);
    let best = null;
    for (const d of docs) {
      if (!d.toks.length) continue;
      let hit = 0;
      for (const t of new Set(d.toks)) if (set.has(t)) hit += 1;
      const cov = hit / set.size;
      if (!best || cov > best.cov) best = { d, cov };
    }
    const cov = best ? best.cov : 0;
    if (cov >= 0.45 && best) {
      used.add(best.d.i);
      rows.push({ heading: tc.h_ar, heading_en: tc.h_en, status: 'present', coverage: Math.round(cov * 100), clause_index: best.d.i, clause_text: best.d.text.slice(0, 400), template_text: tc.t_ar.slice(0, 400) });
    } else if (cov >= 0.22 && best) {
      used.add(best.d.i);
      rows.push({ heading: tc.h_ar, heading_en: tc.h_en, status: 'altered', coverage: Math.round(cov * 100), clause_index: best.d.i, clause_text: best.d.text.slice(0, 400), template_text: tc.t_ar.slice(0, 400) });
    } else {
      rows.push({ heading: tc.h_ar, heading_en: tc.h_en, status: 'missing', coverage: Math.round(cov * 100), clause_index: null, clause_text: '', template_text: tc.t_ar.slice(0, 400) });
    }
  }
  const extra = docs.filter((d) => !used.has(d.i)).map((d) => ({ clause_index: d.i, clause_text: d.text.slice(0, 400) }));
  const counts = { present: 0, altered: 0, missing: 0, extra: extra.length };
  for (const r of rows) counts[r.status] += 1;
  return {
    template_id: tpl && tpl.id,
    template_title: tpl && tpl.title_ar,
    method: 'lexical',
    note_ar: 'مقارنة لفظية بين بنود مستندك وبنود النموذج: تكشف البنود الغائبة أو المختلفة، وليست حكمًا قانونيًا على الصلاحية.',
    note_en: 'A word-level comparison between your document and the template: it shows missing or different clauses. It is not a legal opinion.',
    counts, rows, extra,
  };
}

export function extractFields(clauses) {
  const out = [];
  const push = (field, value, c, why) => {
    const v = String(value || '').trim();
    if (!v || v.length < 2) return;
    if (out.some((f) => f.field === field && f.value === v)) return;
    out.push({ field, value: v.slice(0, 220), clause_index: c ? c.i : null, clause_text: c ? String(c.text).slice(0, 240) : '', basis: why });
  };
  const find = (re) => {
    for (const c of clauses) {
      const m = String(c.text).match(re);
      if (m) return { c, m };
    }
    return null;
  };
  const law = find(/(?:القانون الواجب التطبيق|يخضع[^.]{0,120}لقانون[^.]{0,80}|تختص[^.]{0,60}محاكم[^.]{0,60})/);
  if (law) push('governing_law', law.m[0], law.c, 'clause names the governing law or forum');
  const notice = find(/(?:إخطار|اخطار|مهلة الإخطار)[^.]{0,140}/);
  if (notice) push('notice', notice.m[0], notice.c, 'clause mentions a notice requirement');
  const term = find(/(?:لمدة\s+[^.]{0,60}|مدة العقد[^.]{0,80}|مدة التنفيذ[^.]{0,80}|مدة التجربة[^.]{0,60})/);
  if (term) push('term', term.m[0], term.c, 'clause states a term or duration');
  const renewal = find(/(?:يُجدد|يتجدد|يُجدَّد|التجديد|تلقائيًا لمدة)[^.]{0,120}/);
  if (renewal) push('renewal', renewal.m[0], renewal.c, 'clause describes renewal');
  const CURR = '(?:جنيه|ج\\.م|دولار|ريال|درهم|يورو|دينار|AED|USD|EGP)';
  const AMT_RE = new RegExp('(?:' + CURR + '\\s*\\d[\\d.,\u066C]*)|(?:\\d[\\d.,\u066C]*\\s*(?:' + CURR + '))|(?:(?:مبلغ|قيمة|أجر|إيجار|مقابل|بدل)[^.\\n]{0,40}?\\d[\\d.,\u066C]{2,}[^.\\n]{0,20})');
  for (const c of clauses) {
    const txt = String(c.text).replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660)).replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06F0));
    const am = txt.match(AMT_RE);
    if (am) push('amount', am[0], c, 'money figure in the clause');
    const dm = txt.match(/\b\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}\b|(\d{1,2})\s+(يناير|فبراير|مارس|أبريل|ابريل|مايو|يونيو|يوليو|أغسطس|اغسطس|سبتمبر|أكتوبر|اكتوبر|نوفمبر|ديسمبر)\s+(\d{4})/);
    if (dm) push('date', dm[0], c, 'date written in the clause');
    const pm = txt.match(/(?:بين|الطرف الأول|الطرف الثاني)[^.]{0,120}/);
    if (pm && !out.some((f) => f.field === 'party')) push('party', pm[0], c, 'party named in the clause');
  }
  const order = ['party', 'term', 'amount', 'notice', 'renewal', 'governing_law', 'date'];
  return out.sort((a, b) => order.indexOf(a.field) - order.indexOf(b.field)).slice(0, 14);
}

function summarizeExtractive(text, lang = 'ar') {
  const sentences = String(text || '')
    .replace(/\s+/g, ' ')
    .split(/(?<=[.؟!])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 45);
  if (!sentences.length) return { text: '', method: 'none' };
  const freq = new Map();
  for (const s of sentences) for (const t of tokens(s)) freq.set(t, (freq.get(t) || 0) + 1);
  const scored = sentences.map((s, i) => {
    const tk = tokens(s);
    let sc = 0;
    for (const t of tk) sc += freq.get(t) || 0;
    sc = sc / Math.sqrt(tk.length || 1);
    if (i < 3) sc *= 1.15;
    return { s, i, sc };
  });
  const top = scored.sort((a, b) => b.sc - a.sc).slice(0, 5).sort((a, b) => a.i - b.i);
  return { text: top.map((x) => x.s).join(' '), method: 'extractive' };
}

/* ---------------------------------------------------------------- AI helpers */

function readAiText(res) {
  if (!res) return null;
  if (typeof res === 'string') return res;
  if (typeof res.response === 'string' && res.response.trim()) return res.response;
  const choice = res.choices && res.choices[0];
  if (choice && choice.message && typeof choice.message.content === 'string' && choice.message.content.trim()) return choice.message.content;
  if (res.result) return readAiText(res.result);
  return null;
}
async function aiText(env, messages, maxTokens = 700) {
  if (!env || !env.AI || typeof env.AI.run !== 'function') return { text: null, error: 'no-binding', model: null };
  const errors = [];
  for (const model of [MODEL, FALLBACK_MODEL]) {
    try {
      const res = await env.AI.run(model, { messages, max_tokens: maxTokens, temperature: 0.15 });
      const out = readAiText(res);
      if (out && out.trim()) return { text: out.trim().replace(/^["'«»\s]+|["'«»\s]+$/g, ''), error: null, model };
      errors.push(model + ':empty');
    } catch (e) {
      errors.push(model + ':' + String((e && e.message) || e).slice(0, 120));
    }
  }
  return { text: null, error: errors.join(' | ').slice(0, 240), model: null };
}

function sourceBlock(cites, lang) {
  return cites
    .map((c, i) => {
      const title = lang === 'en' ? c.title_en : c.title_ar;
      const ref = lang === 'en' ? c.ref_en : c.ref_ar;
      return `[${i + 1}] ${title} — ${ref} — المادة ${c.article}${c.article_note ? ' ' + c.article_note : ''} (صفحة ${c.page})\n${c.text}`;
    })
    .join('\n\n');
}

const GLOSSARY = {
  'labour': 'عمل', 'labor': 'عمل', 'employment': 'عمل', 'employee': 'عامل', 'worker': 'عامل', 'employer': 'صاحب العمل',
  'notice': 'إخطار', 'termination': 'إنهاء', 'terminate': 'إنهاء', 'probation': 'تجربة', 'salary': 'أجر', 'wage': 'أجر',
  'leave': 'أجازة', 'vacation': 'أجازة', 'overtime': 'ساعات عمل إضافية', 'contract': 'عقد', 'lease': 'إيجار', 'rent': 'إيجار',
  'tenant': 'مستأجر', 'landlord': 'مؤجر', 'premises': 'عین مؤجرة', 'penalty': 'شرط جزائي', 'penal': 'عقوبات',
  'crime': 'جريمة', 'criminal': 'جناية', 'prison': 'حبس', 'fine': 'غرامة', 'fraud': 'غش', 'consumer': 'مستهلك',
  'constitution': 'دستور', 'rights': 'حقوق', 'liberty': 'حرية', 'court': 'محكمة', 'evidence': 'إثبات',
  'insurance': 'تأمينات', 'pension': 'معاش', 'investment': 'استثمار', 'company': 'شركة', 'arbitration': 'تحكيم',
  'confidentiality': 'سرية', 'liability': 'مسؤولية', 'damages': 'تعويض', 'construction': 'بناء', 'building': 'بناء',
  'annual': 'سنوية', 'maternity': 'وضع', 'working hours': 'ساعات العمل', 'minimum wage': 'الحد الأدنى للأجر',
  'age': 'سن', 'child': 'طفل', 'children': 'أطفال', 'juvenile': 'حدث', 'minor': 'قاصر', 'hours': 'ساعات',
  'sick': 'مرضية', 'resignation': 'استقالة', 'severance': 'مكافأة نهاية الخدمة', 'deposit': 'تأمين',
  'eviction': 'إخلاء', 'increase': 'زيادة', 'imprisonment': 'حبس', 'theft': 'سرقة', 'assault': 'ضرب',
  'advertising': 'إعلان', 'warranty': 'ضمان', 'refund': 'استرداد', 'shareholder': 'مساهم', 'dividend': 'أرباح',
  'jurisdiction': 'اختصاص', 'witness': 'شاهد', 'equality': 'مساواة', 'privacy': 'خصوصية', 'discrimination': 'تمييز',
  'maternity leave': 'إجازة وضع', 'annual leave': 'إجازة سنوية', 'working': 'عمل',
  'termination of contract': 'إنهاء العقد', 'fixed term': 'محدد المدة',

};
function bridgeQuery(q) {
  const words = q.toLowerCase().replace(/[^a-z\s]/g, ' ').split(/\s+/).filter(Boolean);
  const mapped = [];
  for (const w of words) if (GLOSSARY[w]) mapped.push(GLOSSARY[w]);
  return mapped.join(' ');
}

const ARTICLE_REF = /(?:المادة|مادة|Article|article)\s*(?:رقم\s*)?[0-9\u0660-\u0669]+/;
function stripArticleRefs(text) {
  const parts = String(text).split(/(?<=[.!؟\n])\s+/);
  return parts.filter((p) => !ARTICLE_REF.test(p)).join(' ').replace(/\s{2,}/g, ' ').trim();
}

/* open mode: the model answers from general knowledge, with no corpus and no citations */
export async function askOpen(env, q, lang = 'ar') {
  const sys = lang === 'en'
    ? 'You are a general-purpose assistant inside a legal workspace. Answer the question from your own general knowledge in 3 to 6 short, plain sentences. You have no statute text in front of you: do not cite, quote or mention any article number, law number, page or source, and do not attribute a specific rule to a provision. If the question is legal, give general orientation and say the precise rule depends on the applicable statute, which can be checked in the grounded mode. Keep any caveat to one short line.'
    : 'أنت مساعد عام داخل مساحة عمل قانونية. أجب عن السؤال من معرفتك العامة في ثلاث إلى ست جمل قصيرة وواضحة. لا يوجد أمامك أي نص قانوني: لا تستشهد ولا تقتبس ولا تذكر رقم مادة أو رقم قانون أو صفحة أو مصدرًا، ولا تنسب حكمًا محددًا إلى نص. إذا كان السؤال قانونيًا فاعطِ توجيهًا عامًا وقل إن الحكم الدقيق يعتمد على النص الواجب التطبيق ويمكن التحقق منه في الوضع المستند إلى النصوص. اجعل أي تنبيه سطرًا واحدًا قصيرًا.';
  const strict = lang === 'en' ? ' Do not write any digit next to the word article.' : ' لا تكتب أي رقم بعد كلمة مادة.';
  let ai = await aiText(env, [{ role: 'system', content: sys }, { role: 'user', content: q }], 620);
  let text = String(ai.text || '').trim();
  if (!text) {
    return { mode: 'open-error', answer: lang === 'en' ? 'The model did not return an answer. Try again.' : 'لم يُرجع النموذج إجابة. جرّب مرة أخرى.', citations: [] };
  }
  if (ARTICLE_REF.test(text)) {
    const retry = await aiText(env, [{ role: 'system', content: sys + strict }, { role: 'user', content: q }], 620);
    const t2 = String(retry.text || '').trim();
    if (t2 && !ARTICLE_REF.test(t2)) {
      text = t2;
    } else {
      text = stripArticleRefs(text);
      if (!text) {
        return { mode: 'open', model: ai.model || MODEL, answer: lang === 'en'
          ? 'The model could not answer without naming an article, so no answer is shown. Try the grounded mode or rephrase the question.'
          : 'لم يتمكن النموذج من الإجابة دون ذكر رقم مادة، لذلك لا تُعرض إجابة. جرّب الوضع المستند إلى النصوص أو أعد صياغة السؤال.', citations: [] };
      }
    }
  }
  return { mode: 'open', model: ai.model || MODEL, answer: text, citations: [], retrieved: 0 };
}

export async function ask(env, question, lang = 'ar', mode = 'grounded') {
  const q = String(question || '').trim();
  if (q.length < 3) return { mode: 'empty', answer: '', citations: [] };
  if (mode === 'open') return askOpen(env, q, lang);
  let searchQ = q;
  if (lang === 'en') {
    const tr = await aiText(env, [
      { role: 'system', content: 'Translate the user question into formal Arabic legal terminology. Output only the Arabic translation, no explanation, no transliteration.' },
      { role: 'user', content: q },
    ], 160);
    const bridge = tr.text && /[\u0600-\u06FF]/.test(tr.text) ? tr.text.replace(/[\n"«»]/g, ' ').slice(0, 300) : bridgeQuery(q);
    searchQ = `${q} ${bridge}`;
  }
  const found = search(searchQ, { limit: 6 });
  const top = found.results.slice(0, 4);
  const best = found.results[0];
  if (!best || best.score < 1.15) {
    return {
      mode: 'no-source',
      answer: lang === 'en'
        ? 'The bundled corpus does not contain a provision that answers this question. LegalMind answers only from the sources it carries, so it will not guess.'
        : 'لا يوجد نص في المجموعة المضمّنة يجيب عن هذا السؤال. المساعد يجيب من المصادر المتاحة فقط، ولا يخمّن.',
      citations: found.results.slice(0, 3),
      retrieved: found.results.length,
    };
  }
  const cites = top;
  const sys = lang === 'en'
    ? 'You are a legal research assistant for Egyptian law. Answer ONLY from the numbered sources provided. Cite every statement with the source number in square brackets, like [1]. If the sources do not cover part of the question, say so plainly. Never invent an article number, a document or a page. Reply in English, in 3 to 6 short sentences, with no headings and no legal-advice disclaimers.'
    : 'أنت مساعد بحث قانوني في القانون المصري. أجب من المصادر المرقّمة المرفقة فقط. ضع رقم المصدر بين قوسين مربعين بعد كل جملة، مثل [1]. إذا لم تغطِّ المصادر جزءًا من السؤال فقل ذلك بصراحة. لا تخترع رقم مادة ولا مستندًا ولا صفحة. أجب بالعربية في ثلاثة إلى ست جمل قصيرة، دون عناوين ودون تنبيهات عامة.';
  const user = `${lang === 'en' ? 'Question' : 'السؤال'}: ${q}\n\n${lang === 'en' ? 'Sources' : 'المصادر'}:\n${sourceBlock(cites, lang)}`;
  const ai = await aiText(env, [{ role: 'system', content: sys }, { role: 'user', content: user }], 620);
  if (ai.text && /\[\d+\]/.test(ai.text)) {
    return { mode: 'ai', model: ai.model || MODEL, answer: ai.text, citations: cites, retrieved: found.results.length };
  }
  const aiError = ai.text ? 'uncited' : ai.error;
  // deterministic extractive fallback - always cites what it used
  const lead = lang === 'en'
    ? 'Retrieved directly from the source text (no language model was used for this answer):'
    : 'الإجابة مستخرجة من نص المصادر مباشرة (لم يُستخدم نموذج لغوي في هذه الإجابة):';
  const body = cites.slice(0, 2).map((c, i) => `[${i + 1}] ${c.text}`).join('\n\n');
  const close = lang === 'en'
    ? `Source: ${cites[0].title_en}, Article ${cites[0].article}, page ${cites[0].page}.`
    : `المصدر: ${cites[0].title_ar}، المادة ${cites[0].article}، صفحة ${cites[0].page}.`;
  return { mode: 'extractive', answer: `${lead}\n\n${body}\n\n${close}`, citations: cites, retrieved: found.results.length, ai_error: aiError };
}

export async function analyze(env, text, lang = 'ar') {
  const t = String(text || '').trim();
  if (t.length < 80) return { error: 'text-too-short' };
  const started = Date.now();
  const { clauses, flags } = detectRisks(t, lang);
  const entities = extractEntities(t);
  let summary = '';
  let summaryMode = 'extractive';
  if (t.length < 9000) {
    const ai = await aiText(env, [
      { role: 'system', content: lang === 'en' ? 'Summarise the legal document in 3-5 sentences of plain English. Describe the parties, the main obligations, the money and the term. Do not give advice and do not add facts that are not in the text.' : 'لخّص المستند القانوني في ثلاث إلى خمس جمل عربية واضحة. اذكر الأطراف والالتزامات الأساسية والمبالغ والمدة. لا تقدم نصيحة قانونية ولا تضف معلومات غير موجودة في النص.' },
      { role: 'user', content: t.slice(0, 8000) },
    ], 420);
    if (ai.text) { summary = ai.text; summaryMode = 'ai'; }
  }
  if (!summary) {
    const ex = summarizeExtractive(t, lang);
    summary = ex.text;
    summaryMode = 'extractive';
  }
  const counts = { high: 0, medium: 0, low: 0 };
  for (const f of flags) counts[f.severity] += 1;
  const fields = extractFields(clauses);
  return {
    summary, summary_mode: summaryMode,
    clauses: clauses.length,
    flags, counts, entities, fields,
    stats: {
      chars: t.length,
      words: t.split(/\s+/).filter(Boolean).length,
      pages: Math.max(1, Math.ceil(t.length / 1800)),
      ms: Date.now() - started,
      fields,
      deadlines: extractDeadlines(clauses),
    },
  };
}


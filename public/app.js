/* LegalMind AI — client application (vanilla ES modules, no build step) */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (n) => new Intl.NumberFormat(document.documentElement.lang === 'en' ? 'en-US' : 'ar-EG').format(n ?? 0);
const daysAgo = (n) => new Date(Date.now() - n * 864e5).toISOString();

/* ------------------------------------------------------------------ i18n */
const I = {
  ar: {
    brandSub: 'منصة بحث قانوني', nav_workspace: 'مساحة العمل', nav_data: 'البيانات',
    assistant: 'المساعد القانوني', documents: 'تحليل المستندات', search: 'البحث القانوني', cases: 'القضايا',
    risk: 'كشف المخاطر', analytics: 'لوحة التحليلات', users: 'المستخدمون والصلاحيات', corpus: 'المجموعة القانونية',
    signout: 'خروج', demo: 'نسخة تجريبية',
    signin_title: 'تسجيل الدخول', signin_lead: 'اختر حسابًا تجريبيًا للمتابعة. هذه نسخة عرض ولا تحتوي على بيانات حقيقية.',
    signin_pick: 'الحسابات التجريبية', password: 'كلمة المرور', signin_btn: 'دخول', password_hint: 'كلمة المرور لكل الحسابات التجريبية:',
    role_admin: 'مدير النظام', role_lawyer: 'محامٍ', role_researcher: 'باحث قانوني',
    auth_h2: 'ابحث في القانون المصري، واستشهد بالمادة والصفحة.',
    auth_lead: 'LegalMind AI منصة تجريبية تجمع نصوصًا قانونية منشورة، وتربط كل إجابة بمصدرها: المستند والمادة والصفحة.',
    auth_p1: 'أسئلة قانونية بإجابات مقيّدة بالمصادر', auth_p1b: 'كل جملة في الإجابة مرتبطة بمادة من المجموعة.',
    auth_p2: 'تحليل عقود ومستندات', auth_p2b: 'استخراج النص، تلخيص، وكشف البنود عالية الخطورة مع سبب واضح.',
    auth_p3: 'إدارة قضايا ومستندات', auth_p3b: 'عملاء، حالات، مواعيد، ومستندات في مكان واحد.',
    ask_ph: 'اكتب سؤالك القانوني… مثال: ما مدة الإخطار اللازمة لإنهاء عقد العمل غير محدد المدة؟',
    ask_btn: 'اسأل', ask_thinking: 'جارٍ البحث في المجموعة…',
    sources: 'المواد المستند إليها', related: 'مواد ذات صلة', mode_ai: 'إجابة مولّدة من نموذج لغوي مقيّدة بالمصادر',
    mode_ext: 'إجابة مستخرجة من نص المصادر مباشرة', mode_none: 'لا يوجد نص مطابق في المجموعة',
    no_source_note: 'المساعد لا يجيب إلا من المصادر المضمّنة، ولا يخمّن.', suggestions: 'جرّب سؤالًا:',
    answer_label: 'الإجابة', citation: 'المصدر', article: 'المادة', page: 'صفحة', open_source: 'فتح النص الأصلي',
    search_ph: 'ابحث في نصوص القوانين…', all_categories: 'كل التصنيفات', all_docs: 'كل المستندات',
    results: 'نتيجة', no_results: 'لا نتائج مطابقة. جرّب كلمات أقل أو أوسع.',
    filter_cat: 'التصنيف', filter_doc: 'المستند', filter_year: 'السنة',
    upload_title: 'ارفع مستندًا لتحليله', upload_hint: 'PDF أو DOCX أو TXT — يبقى الملف في متصفحك، ويُرسل النص فقط للتحليل.',
    pick_demo: 'أو جرّب نموذجًا تجريبيًا:', analyze: 'تحليل المستند', analyzing: 'جارٍ تحليل المستند…',
    summary: 'الملخص', clauses: 'البنود', words: 'كلمة', chars: 'حرف', reading: 'زمن القراءة',
    entities: 'بيانات مستخرجة', dates: 'تواريخ', amounts: 'مبالغ', parties: 'أطراف', emails: 'بريد إلكتروني', phones: 'هواتف', ids: 'أرقام قومية', percents: 'نسب',
    risk_high: 'خطورة عالية', risk_medium: 'خطورة متوسطة', risk_low: 'خطورة منخفضة', flags: 'ملاحظات',
    questions_for_lawyer: 'أسئلة يستحسن مناقشتها مع محامٍ', add_to_case: 'إضافة إلى قضية', saved: 'تم الحفظ',
    cases_title: 'القضايا', new_case: 'قضية جديدة', client: 'العميل', status: 'الحالة', opened: 'تاريخ الفتح', due: 'أقرب موعد',
    tasks: 'المهام', documents_attached: 'المستندات', timeline: 'السجل', no_cases: 'لا توجد قضايا بعد. أنشئ أول قضية.',
    status_open: 'مفتوحة', status_active: 'قيد العمل', status_closed: 'مغلقة', case_title_ph: 'عنوان القضية',
    analytics_title: 'أرقام من بيانات العرض نفسها', top_topics: 'أكثر ما يُبحث عنه', by_status: 'القضايا حسب الحالة',
    by_severity: 'المخاطر حسب الدرجة', activity: 'النشاط آخر ٧ أيام', processed: 'مستندات محللة', avg_time: 'متوسط زمن التحليل',
    corpus_docs: 'مستندات المجموعة', articles: 'مادة', source: 'المصدر', browse: 'تصفح',
    users_lead: 'ثلاثة أدوار تجريبية، وكل دور يرى أقسامًا مختلفة من المنصة.',
    permission: 'الصلاحية', demo_label: 'بيانات عرض', not_advice: 'أداة بحث وإنتاجية، وليست استشارة قانونية.',
    footer_note: 'البيانات المعروضة تجريبية. النصوص القانونية منشورة علنًا ومصادرها مذكورة.',
    copied: 'تم النسخ', attach: 'إرفاق', attached: 'مرفق', severity: 'الدرجة', clause_n: 'البند',
    no_doc: 'لم يتم تحليل مستند بعد', demo_docs: 'مستندات تجريبية', template_note: 'نماذج عقود تجريبية للعرض فقط',
    model_label: 'النموذج', retrieved: 'مادة مرشحة', pages: 'صفحة', year: 'سنة', jurisdiction: 'الاختصاص',
    ask_again: 'سؤال آخر', clear: 'مسح', total: 'الإجمالي', role: 'الدور', email: 'البريد',
    perms_assistant: 'المساعد القانوني', perms_docs: 'تحليل المستندات', perms_search: 'البحث القانوني',
    perms_cases: 'إدارة القضايا', perms_risk: 'كشف المخاطر', perms_analytics: 'لوحة التحليلات', perms_users: 'إدارة المستخدمين',
    yes: 'متاح', no: 'غير متاح', read: 'قراءة فقط', full: 'كامل',
  },
  en: {
    brandSub: 'Legal research workspace', nav_workspace: 'Workspace', nav_data: 'Data',
    assistant: 'Legal assistant', documents: 'Document analysis', search: 'Legal search', cases: 'Cases',
    risk: 'Risk detection', analytics: 'Analytics', users: 'Users & roles', corpus: 'Corpus',
    signout: 'Sign out', demo: 'Demo build',
    signin_title: 'Sign in', signin_lead: 'Pick a demo account to continue. This is a showcase build with no real client data.',
    signin_pick: 'Demo accounts', password: 'Password', signin_btn: 'Sign in', password_hint: 'Password for every demo account:',
    role_admin: 'Administrator', role_lawyer: 'Lawyer', role_researcher: 'Legal researcher',
    auth_h2: 'Search Egyptian law, and cite the article and the page.',
    auth_lead: 'LegalMind AI bundles publicly published legal texts and ties every answer to its source: document, article and page.',
    auth_p1: 'Answers limited to sources', auth_p1b: 'Every sentence is tied to an article in the corpus.',
    auth_p2: 'Contract and document analysis', auth_p2b: 'Text extraction, summary, and high-risk clauses with a clear reason.',
    auth_p3: 'Case and document management', auth_p3b: 'Clients, status, dates and documents in one place.',
    ask_ph: 'Ask a legal question… e.g. What notice period applies to end an indefinite employment contract?',
    ask_btn: 'Ask', ask_thinking: 'Searching the corpus…',
    sources: 'Cited provisions', related: 'Related provisions', mode_ai: 'Answer generated by a language model, restricted to sources',
    mode_ext: 'Answer extracted directly from the source text', mode_none: 'No matching text in the corpus',
    no_source_note: 'The assistant answers only from the bundled sources, and does not guess.', suggestions: 'Try asking:',
    answer_label: 'Answer', citation: 'Source', article: 'Article', page: 'Page', open_source: 'Open original text',
    search_ph: 'Search the statutory text…', all_categories: 'All categories', all_docs: 'All documents',
    results: 'results', no_results: 'No matches. Try fewer or broader words.',
    filter_cat: 'Category', filter_doc: 'Document', filter_year: 'Year',
    upload_title: 'Upload a document to analyse', upload_hint: 'PDF, DOCX or TXT — the file stays in your browser; only the text is sent for analysis.',
    pick_demo: 'Or try a demo template:', analyze: 'Analyse document', analyzing: 'Analysing…',
    summary: 'Summary', clauses: 'Clauses', words: 'words', chars: 'characters', reading: 'reading time',
    entities: 'Extracted data', dates: 'Dates', amounts: 'Amounts', parties: 'Parties', emails: 'Email', phones: 'Phones', ids: 'National IDs', percents: 'Percentages',
    risk_high: 'High risk', risk_medium: 'Medium risk', risk_low: 'Low risk', flags: 'Findings',
    questions_for_lawyer: 'Questions worth raising with a lawyer', add_to_case: 'Add to a case', saved: 'Saved',
    cases_title: 'Cases', new_case: 'New case', client: 'Client', status: 'Status', opened: 'Opened', due: 'Next date',
    tasks: 'Tasks', documents_attached: 'Documents', timeline: 'Timeline', no_cases: 'No cases yet. Create the first one.',
    status_open: 'Open', status_active: 'In progress', status_closed: 'Closed', case_title_ph: 'Case title',
    analytics_title: 'Numbers computed from the demo data itself', top_topics: 'Most searched', by_status: 'Cases by status',
    by_severity: 'Risk findings by severity', activity: 'Activity, last 7 days', processed: 'Documents analysed', avg_time: 'Average analysis time',
    corpus_docs: 'Corpus documents', articles: 'articles', source: 'Source', browse: 'Browse',
    users_lead: 'Three demo roles, each with a different view of the platform.',
    permission: 'Capability', demo_label: 'Demo data', not_advice: 'A research and productivity tool, not legal advice.',
    footer_note: 'All data shown is demo data. Legal texts are publicly published and their sources are listed.',
    copied: 'Copied', attach: 'Attach', attached: 'Attached', severity: 'Severity', clause_n: 'Clause',
    no_doc: 'No document analysed yet', demo_docs: 'Demo documents', template_note: 'Demo contract templates for showcase only',
    model_label: 'Model', retrieved: 'candidate articles', pages: 'pages', year: 'Year', jurisdiction: 'Jurisdiction',
    ask_again: 'Ask again', clear: 'Clear', total: 'Total', role: 'Role', email: 'Email',
    perms_assistant: 'Legal assistant', perms_docs: 'Document analysis', perms_search: 'Legal search',
    perms_cases: 'Case management', perms_risk: 'Risk detection', perms_analytics: 'Analytics', perms_users: 'User management',
    yes: 'Yes', no: 'No', read: 'Read only', full: 'Full',
  },
};
let LANG = localStorage.getItem('lm.lang') || 'ar';
const t = (k) => (I[LANG] && I[LANG][k]) || I.ar[k] || k;
const isAR = () => LANG === 'ar';
const pick = (ar, en) => (isAR() ? ar : en);

/* ------------------------------------------------------------------ store */
const SEED = () => ({
  user: null,
  cases: [
    { id: 'c1', title: 'نزاع إنهاء خدمة — شركة سمارت سيستمز', title_en: 'Termination dispute — Smart Systems', client: 'محمود عبد الرحمن', client_en: 'Mahmoud Abdelrahman', status: 'active', opened: daysAgo(9).slice(0, 10), due: daysAgo(-4).slice(0, 10), type: 'labour', docs: ['d1'], tasks: [{ id: 't1', title: 'مراجعة بند التنازل في العقد', title_en: 'Review the waiver clause', done: true }, { id: 't2', title: 'إعداد مذكرة بمدة الإخطار', title_en: 'Draft a note on the notice period', done: false }] },
    { id: 'c2', title: 'مراجعة عقد إيجار وحدة سكنية', title_en: 'Residential lease review', client: 'أحمد سيد إبراهيم', client_en: 'Ahmed Sayed Ibrahim', status: 'open', opened: daysAgo(3).slice(0, 10), due: daysAgo(-11).slice(0, 10), type: 'property', docs: ['d2'], tasks: [{ id: 't3', title: 'فحص شرط الجزاء', title_en: 'Check the penalty clause', done: false }] },
    { id: 'c3', title: 'اتفاقية عدم إفصاح — فيوتشر لابز', title_en: 'NDA review — Future Labs', client: 'شركة بيزنس جيت', client_en: 'Business Gate', status: 'closed', opened: daysAgo(24).slice(0, 10), due: '', type: 'commercial', docs: ['d3'], tasks: [] },
  ],
  docs: [
    { id: 'd1', name: 'عقد عمل لموظف تقني', name_en: 'Employment agreement', kind: 'template', analyzed_at: daysAgo(2), counts: { high: 3, medium: 4, low: 0 }, chars: 1423, case_id: 'c1' },
    { id: 'd2', name: 'عقد إيجار وحدة سكنية', name_en: 'Residential lease', kind: 'template', analyzed_at: daysAgo(1), counts: { high: 2, medium: 2, low: 1 }, chars: 1180, case_id: 'c2' },
    { id: 'd3', name: 'اتفاقية عدم إفصاح', name_en: 'Non-disclosure agreement', kind: 'template', analyzed_at: daysAgo(6), counts: { high: 2, medium: 2, low: 0 }, chars: 940, case_id: 'c3' },
  ],
  searches: [
    { q: 'مدة الإخطار في عقد العمل', q_en: 'notice period employment contract', at: daysAgo(0.2), n: 6 },
    { q: 'شرط جزائي في عقد إيجار', q_en: 'penalty clause in a lease', at: daysAgo(0.6), n: 5 },
    { q: 'حظر المنافسة بعد انتهاء العقد', q_en: 'non-compete after termination', at: daysAgo(1.2), n: 4 },
    { q: 'إجازة سنوية', q_en: 'annual leave', at: daysAgo(2.4), n: 3 },
    { q: 'التأمينات الاجتماعية للمعاش', q_en: 'social insurance pension', at: daysAgo(3.1), n: 2 },
  ],
  analyses: 7,
});
function loadStore() {
  try { const s = JSON.parse(localStorage.getItem('lm.store.v1') || 'null'); if (s && s.cases) return s; } catch (e) {}
  const s = SEED(); localStorage.setItem('lm.store.v1', JSON.stringify(s)); return s;
}
let STORE = loadStore();
const save = () => localStorage.setItem('lm.store.v1', JSON.stringify(STORE));

const ACCOUNTS = [
  { id: 'admin', name: 'محمود المدير', name_en: 'Mahmoud (admin)', email: 'admin@legalmind.demo', role: 'admin' },
  { id: 'lawyer', name: 'سلمى المحامية', name_en: 'Salma (lawyer)', email: 'salma@legalmind.demo', role: 'lawyer' },
  { id: 'researcher', name: 'عمر الباحث', name_en: 'Omar (researcher)', email: 'omar@legalmind.demo', role: 'researcher' },
];
const roleLabel = (r) => t('role_' + r);
const DEMO_PASSWORD = 'legalmind';

/* ------------------------------------------------------------------ api */
async function api(path, opts = {}) {
  const res = await fetch(path, { headers: { 'content-type': 'application/json' }, ...opts });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  return res.json();
}

/* ------------------------------------------------------------------ icons */
const ICON = {
  assistant: '<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v9A1.5 1.5 0 0 1 18.5 16H9l-4 3.5V16H5.5A1.5 1.5 0 0 1 4 14.5z"/>',
  documents: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v5h5"/>',
  search: '<circle cx="11" cy="11" r="6"/><path d="M16 16l4 4"/>',
  cases: '<path d="M4 8h16v12H4z"/><path d="M9 8V5h6v3"/>',
  risk: '<path d="M12 3l9 17H3z"/><path d="M12 9v5M12 17h.01"/>',
  analytics: '<path d="M4 20V9M10 20V4M16 20v-7M22 20H2"/>',
  users: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5"/><path d="M17 11a3 3 0 1 0 0-6"/>',
  corpus: '<path d="M4 5h7v15H4zM13 5h7v15h-7z"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
};
const icon = (name, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${ICON[name] || ''}</svg>`;

/* ------------------------------------------------------------------ shell */
const NAV = [
  { key: 'assistant', roles: ['admin', 'lawyer', 'researcher'], group: 'workspace' },
  { key: 'documents', roles: ['admin', 'lawyer', 'researcher'], group: 'workspace' },
  { key: 'search', roles: ['admin', 'lawyer', 'researcher'], group: 'workspace' },
  { key: 'cases', roles: ['admin', 'lawyer'], group: 'workspace' },
  { key: 'risk', roles: ['admin', 'lawyer', 'researcher'], group: 'workspace' },
  { key: 'analytics', roles: ['admin', 'lawyer'], group: 'data' },
  { key: 'corpus', roles: ['admin', 'lawyer', 'researcher'], group: 'data' },
  { key: 'users', roles: ['admin'], group: 'data' },
];
let ROUTE = (location.hash || '#/assistant').replace('#/', '') || 'assistant';
function go(route) { ROUTE = route; location.hash = '#/' + route; render(); }

function renderShell(inner) {
  const user = STORE.user;
  const nav = NAV.filter((n) => n.roles.includes(user.role));
  document.documentElement.dir = isAR() ? 'rtl' : 'ltr';
  document.documentElement.lang = LANG;
  document.title = `LegalMind AI — ${t(ROUTE)}`;
  $('#app').className = 'app-shell';
  $('#app').innerHTML = `
    <aside class="sidebar" id="sidebar">
      <div class="brand">
        <div class="brand-mark">${icon('risk')}</div>
        <div>
          <div class="brand-name">LegalMind AI</div>
          <div class="brand-sub">${t('brandSub')}</div>
        </div>
      </div>
      ${['workspace', 'data'].map((g) => `
        <div>
          <div class="nav-label">${t('nav_' + g)}</div>
          <nav class="nav">
            ${nav.filter((n) => n.group === g).map((n) => `
              <button class="nav-item ${ROUTE === n.key ? 'active' : ''}" data-nav="${n.key}">
                ${icon(n.key)}<span>${t(n.key)}</span>
                ${n.key === 'cases' ? `<span class="badge-count">${num(STORE.cases.length)}</span>` : ''}
              </button>`).join('')}
          </nav>
        </div>`).join('')}
      <div class="side-foot"><strong>${t('demo')}</strong><br>${t('not_advice')}</div>
    </aside>
    <div class="main">
      <header class="topbar">
        <button class="menu-btn" id="menuBtn">${icon('menu')}</button>
        <div>
          <h1>${t(ROUTE)}</h1>
          <div class="sub">${subtitle(ROUTE)}</div>
        </div>
        <div class="topbar-spacer"></div>
        <div class="lang-switch">
          <button class="${isAR() ? 'on' : ''}" data-lang="ar">ع</button>
          <button class="${isAR() ? '' : 'on'}" data-lang="en">EN</button>
        </div>
        <div class="user-chip">
          <div class="avatar">${esc((isAR() ? user.name : user.name_en).slice(0, 1))}</div>
          <div>
            <div class="nm">${esc(isAR() ? user.name : user.name_en)}</div>
            <div class="rl">${roleLabel(user.role)}</div>
          </div>
          <button class="btn ghost sm" id="signout">${t('signout')}</button>
        </div>
      </header>
      <div class="content" id="view">${inner}</div>
    </div>`;
  $$('[data-nav]').forEach((b) => b.addEventListener('click', () => { go(b.dataset.nav); $('#sidebar')?.classList.remove('open'); }));
  $$('[data-lang]').forEach((b) => b.addEventListener('click', () => { LANG = b.dataset.lang; localStorage.setItem('lm.lang', LANG); render(); }));
  $('#signout').addEventListener('click', () => { STORE.user = null; save(); render(); });
  $('#menuBtn').addEventListener('click', () => $('#sidebar').classList.toggle('open'));
}
function subtitle(route) {
  const map = {
    assistant: ['إجابات مقيّدة بالمصادر مع المادة والصفحة', 'Source-bound answers with article and page'],
    documents: ['استخراج النص، تلخيص، وكشف البنود عالية الخطورة', 'Text extraction, summary and risky-clause detection'],
    search: ['بحث في نصوص القوانين المضمّنة', 'Search across the bundled statutory texts'],
    cases: ['عملاء، حالات، مواعيد، ومستندات', 'Clients, status, dates and documents'],
    risk: ['تقييم البنود ودرجة الخطورة وسببها', 'Clause scoring, severity and the reason'],
    analytics: ['مؤشرات محسوبة من بيانات العرض', 'Indicators computed from the demo data'],
    corpus: ['المستندات القانونية المضمّنة ومصادرها', 'Bundled legal texts and their sources'],
    users: ['ثلاثة أدوار تجريبية', 'Three demo roles'],
  };
  return pick(...(map[route] || ['', '']));
}
function toast(msg) {
  let wrap = $('.toast-wrap');
  if (!wrap) { wrap = document.createElement('div'); wrap.className = 'toast-wrap'; document.body.appendChild(wrap); }
  const el = document.createElement('div'); el.className = 'toast'; el.textContent = msg; wrap.appendChild(el);
  setTimeout(() => el.remove(), 2600);
}

/* ------------------------------------------------------------------ auth view */
function renderAuth() {
  document.documentElement.dir = isAR() ? 'rtl' : 'ltr';
  document.documentElement.lang = LANG;
  const selected = window.__acct || 'lawyer';
  $('#app').className = 'auth-root';
  $('#app').innerHTML = `
    <div class="auth">
      <section class="auth-side">
        <div class="brand">
          <div class="brand-mark">${icon('risk')}</div>
          <div><div class="brand-name">LegalMind AI</div><div class="brand-sub">${t('brandSub')}</div></div>
        </div>
        <h2>${t('auth_h2')}</h2>
        <p class="lead">${t('auth_lead')}</p>
        <div class="auth-points">
          ${[1, 2, 3].map((i) => `<div class="auth-point"><span>◦</span><div><b>${t('auth_p' + i)}</b><br>${t('auth_p' + i + 'b')}</div></div>`).join('')}
        </div>
        <div style="margin-top:auto;font-size:12px;color:#93A8A0">${t('footer_note')}</div>
      </section>
      <section class="auth-form">
        <div class="auth-card card card-pad stack">
          <div class="row"><div class="lang-switch"><button class="${isAR() ? 'on' : ''}" data-lang="ar">ع</button><button class="${isAR() ? '' : 'on'}" data-lang="en">EN</button></div></div>
          <div>
            <div class="eyebrow">${t('demo')}</div>
            <h2 style="font-size:20px;margin-top:6px">${t('signin_title')}</h2>
            <p class="small muted" style="margin-top:6px">${t('signin_lead')}</p>
          </div>
          <div class="stack" style="gap:8px">
            <div class="tiny muted">${t('signin_pick')}</div>
            ${ACCOUNTS.map((a) => `
              <label class="acct ${selected === a.id ? 'on' : ''}" data-acct="${a.id}">
                <div class="avatar">${esc((isAR() ? a.name : a.name_en).slice(0, 1))}</div>
                <div style="flex:1">
                  <div class="nm">${esc(isAR() ? a.name : a.name_en)}</div>
                  <div class="rl">${roleLabel(a.role)} · ${a.email}</div>
                </div>
                <input type="radio" name="acct" ${selected === a.id ? 'checked' : ''} style="accent-color:#A9743A">
              </label>`).join('')}
          </div>
          <div class="field">
            <label>${t('password')}</label>
            <input class="input" id="pw" type="password" value="${DEMO_PASSWORD}" autocomplete="off">
            <div class="tiny muted">${t('password_hint')} <code class="mono">${DEMO_PASSWORD}</code></div>
          </div>
          <button class="btn primary" id="doSignin" style="justify-content:center">${t('signin_btn')}</button>
          <div class="tiny muted" style="text-align:center">${t('not_advice')}</div>
        </div>
      </section>
    </div>`;
  $$('[data-lang]').forEach((b) => b.addEventListener('click', () => { LANG = b.dataset.lang; localStorage.setItem('lm.lang', LANG); renderAuth(); }));
  $$('[data-acct]').forEach((el) => el.addEventListener('click', () => { window.__acct = el.dataset.acct; renderAuth(); }));
  $('#doSignin').addEventListener('click', () => {
    const pw = $('#pw').value;
    if (pw !== DEMO_PASSWORD) { toast(pick('كلمة المرور غير صحيحة', 'Wrong password')); return; }
    const a = ACCOUNTS.find((x) => x.id === (window.__acct || 'lawyer'));
    STORE.user = { id: a.id, name: a.name, name_en: a.name_en, email: a.email, role: a.role };
    save();
    ROUTE = NAV.find((n) => n.roles.includes(a.role))?.key || 'assistant';
    render();
  });
}

/* ------------------------------------------------------------------ assistant */
const SUGGESTIONS = [
  ['ما مدة الإخطار اللازمة لإنهاء عقد العمل غير محدد المدة؟', 'What notice period applies to end an indefinite employment contract?'],
  ['ما عقوبة الغش في المعاملات التجارية؟', 'What is the penalty for fraud in commercial dealings?'],
  ['هل يجوز للمالك زيادة الأجرة سنويًا؟', 'May a landlord increase the rent every year?'],
  ['ما حقوق العامل في الإجازة السنوية؟', 'What are the worker’s annual leave rights?'],
];
function renderAssistant() {
  renderShell(`
    <div class="stack">
      <div class="card">
        <div class="card-head">
          <div>
            <div class="eyebrow">LegalMind</div>
            <h2 style="margin-top:4px">${pick('اسأل عن نص قانوني محدد', 'Ask about a specific provision')}</h2>
          </div>
          <div class="hint">${pick('الإجابة تُبنى على المواد المسترجعة فقط', 'Answers are built only from retrieved provisions')}</div>
        </div>
        <div class="card-pad stack">
          <div class="ask-box">
            <textarea class="textarea" id="q" placeholder="${t('ask_ph')}"></textarea>
            <button class="btn primary" id="askBtn" style="min-height:74px">${t('ask_btn')}</button>
          </div>
          <div class="sugg">${SUGGESTIONS.map((s, i) => `<button data-sugg="${i}">${esc(pick(s[0], s[1]))}</button>`).join('')}</div>
          <div class="mode-note">
            <span>ⓘ</span>
            <div>${pick(
              'الإجابات تُولَّد من نموذج لغوي يعمل على Cloudflare، لكنه مقيّد بالمواد المسترجعة من المجموعة المضمّنة: كل جملة تحمل رقم مصدرها. عند تعذر النموذج تُعرض إجابة مستخرجة من النص مباشرة.',
              'Answers are produced by a language model running on Cloudflare, restricted to provisions retrieved from the bundled corpus: every sentence carries its source number. If the model is unavailable, the answer is extracted straight from the source text.'
            )}</div>
          </div>
        </div>
      </div>
      <div id="answerArea"></div>
    </div>`);
  const ask = async (text) => {
    const q = (text || $('#q').value || '').trim();
    if (q.length < 3) return;
    $('#q').value = q;
    $('#answerArea').innerHTML = `<div class="card card-pad stack"><div class="skel" style="width:60%"></div><div class="skel" style="width:92%"></div><div class="skel" style="width:80%"></div><div class="tiny muted">${t('ask_thinking')}</div></div>`;
    try {
      const res = await api('/api/ask', { method: 'POST', body: JSON.stringify({ question: q, lang: LANG }) });
      STORE.searches.unshift({ q, q_en: q, at: new Date().toISOString(), n: res.citations ? res.citations.length : 0 });
      STORE.searches = STORE.searches.slice(0, 40); save();
      renderAnswer(res, q);
    } catch (e) {
      $('#answerArea').innerHTML = `<div class="card card-pad"><p class="muted">${pick('تعذر الوصول إلى الخدمة. جرّب مرة أخرى.', 'Could not reach the service. Try again.')}</p></div>`;
    }
  };
  $$('[data-sugg]').forEach((b) => b.addEventListener('click', () => { const s = SUGGESTIONS[+b.dataset.sugg]; ask(pick(s[0], s[1])); }));
  $('#askBtn').addEventListener('click', () => ask());
  $('#q').addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) ask(); });
}
function answerHtml(answer) {
  return esc(answer)
    .replace(/\[(\d+)\]/g, '<span class="cite">$1</span>')
    .split('\n').filter(Boolean).map((p) => `<p style="margin-bottom:10px">${p}</p>`).join('');
}
function renderAnswer(res, q) {
  const badge = res.mode === 'ai' ? `<span class="chip ai">${t('mode_ai')}</span>`
    : res.mode === 'extractive' ? `<span class="chip ext">${t('mode_ext')}</span>`
    : `<span class="chip high">${t('mode_none')}</span>`;
  const cites = res.citations || [];
  $('#answerArea').innerHTML = `
    <div class="stack">
      <div class="card">
        <div class="card-head">
          <h2>${t('answer_label')}</h2>
          <div class="hint">${badge}</div>
        </div>
        <div class="card-pad stack">
          <div class="answer">${answerHtml(res.answer || '')}</div>
          ${res.mode === 'no-source' ? `<div class="mode-note"><span>ⓘ</span><div>${t('no_source_note')}</div></div>` : ''}
          <div class="row tiny muted">
            ${res.model ? `<span>${t('model_label')}: <span class="mono">${esc(res.model)}</span></span>` : ''}
            ${res.retrieved ? `<span>· ${num(res.retrieved)} ${t('retrieved')}</span>` : ''}
            <span class="spacer"></span>
            <button class="btn sm" id="askAgain">${t('ask_again')}</button>
          </div>
        </div>
      </div>
      ${cites.length ? `
      <div class="card">
        <div class="card-head"><h2>${t('sources')}</h2><div class="hint">${num(cites.length)} ${pick('مادة', 'provisions')}</div></div>
        <div class="card-pad stack" style="gap:10px">
          ${cites.map((c, i) => `
            <div class="cite-card">
              <div class="top">
                <span class="num">${i + 1}</span>
                <strong style="font-size:13.5px">${esc(pick(c.title_ar, c.title_en))}</strong>
                <span class="src">${esc(pick(c.ref_ar, c.ref_en))}</span>
                <span class="chip">${t('article')} ${num(c.article)}${c.article_note ? ' ' + esc(c.article_note) : ''}</span>
                <span class="chip">${t('page')} ${num(c.page)}</span>
                <span class="spacer"></span>
                <a class="tiny" href="${esc(c.source_url)}" target="_blank" rel="noopener">${t('open_source')} ↗</a>
              </div>
              <div class="legal-quote" style="margin-top:8px">${esc(c.text.length > 420 ? c.text.slice(0, 420) + '…' : c.text)}</div>
            </div>`).join('')}
        </div>
      </div>` : ''}
      <div class="tiny muted" style="padding-inline:4px">${t('footer_note')}</div>
    </div>`;
  $('#askAgain')?.addEventListener('click', () => { $('#q').value = ''; $('#q').focus(); });
}

/* ------------------------------------------------------------------ search */
let SEARCH_STATE = { q: '', category: 'all', doc: 'all', offset: 0, limit: 10 };
async function renderSearch(preset) {
  const meta = await api('/api/meta');
  if (preset) SEARCH_STATE = { ...SEARCH_STATE, ...preset };
  const cats = [...new Set(meta.docs.map((d) => d.category))];
  renderShell(`
    <div class="stack">
      <div class="card card-pad stack">
        <div class="row">
          <input class="input" id="sq" placeholder="${t('search_ph')}" value="${esc(SEARCH_STATE.q)}" style="flex:1;min-width:220px">
          <button class="btn primary" id="sgo">${t('search')}</button>
        </div>
        <div class="row">
          <div class="field" style="min-width:170px"><label>${t('filter_cat')}</label>
            <select class="select" id="fcat"><option value="all">${t('all_categories')}</option>${cats.map((c) => `<option value="${c}" ${SEARCH_STATE.category === c ? 'selected' : ''}>${esc(pick(meta.docs.find((d) => d.category === c)?.category_ar, meta.docs.find((d) => d.category === c)?.category_en))}</option>`).join('')}</select></div>
          <div class="field" style="min-width:220px"><label>${t('filter_doc')}</label>
            <select class="select" id="fdoc"><option value="all">${t('all_docs')}</option>${meta.docs.map((d) => `<option value="${d.id}" ${SEARCH_STATE.doc === d.id ? 'selected' : ''}>${esc(pick(d.title_ar, d.title_en))}</option>`).join('')}</select></div>
          <div class="field" style="min-width:120px"><label>${t('year')}</label>
            <select class="select" id="fyear"><option value="all">${t('all_docs')}</option>${[...new Set(meta.docs.map((d) => d.year))].sort((a, b) => b - a).map((y) => `<option>${y}</option>`).join('')}</select></div>
          <div class="spacer"></div>
          <div class="tiny muted" style="align-self:flex-end">${num(meta.totals.articles)} ${t('articles')} · ${num(meta.totals.docs)} ${t('corpus_docs')}</div>
        </div>
      </div>
      <div id="sres"></div>
    </div>`);
  const run = async () => {
    SEARCH_STATE.q = $('#sq').value.trim();
    SEARCH_STATE.category = $('#fcat').value;
    SEARCH_STATE.doc = $('#fdoc').value;
    if (!SEARCH_STATE.q) { $('#sres').innerHTML = ''; return; }
    $('#sres').innerHTML = `<div class="card card-pad stack"><div class="skel" style="width:40%"></div><div class="skel" style="width:85%"></div><div class="skel" style="width:70%"></div></div>`;
    const params = new URLSearchParams({ q: SEARCH_STATE.q, category: SEARCH_STATE.category, doc: SEARCH_STATE.doc, limit: String(SEARCH_STATE.limit), offset: String(SEARCH_STATE.offset) });
    const res = await api('/api/search?' + params.toString());
    STORE.searches.unshift({ q: SEARCH_STATE.q, q_en: SEARCH_STATE.q, at: new Date().toISOString(), n: res.total });
    STORE.searches = STORE.searches.slice(0, 40); save();
    if (!res.results.length) { $('#sres').innerHTML = `<div class="card"><div class="empty">${t('no_results')}</div></div>`; return; }
    $('#sres').innerHTML = `
      <div class="card">
        <div class="card-head"><h2>${num(res.total)} ${t('results')}</h2><div class="hint">${esc(SEARCH_STATE.q)}</div></div>
        <table class="tbl">
          <thead><tr><th style="width:38%">${t('citation')}</th><th>${pick('النص', 'Text')}</th><th style="width:90px">${t('page')}</th></tr></thead>
          <tbody>
            ${res.results.map((r) => `
              <tr>
                <td>
                  <div style="font-weight:600;font-size:13px">${esc(pick(r.title_ar, r.title_en))}</div>
                  <div class="tiny muted">${esc(pick(r.ref_ar, r.ref_en))}</div>
                  <div class="row" style="margin-top:5px;gap:5px">
                    <span class="chip">${t('article')} ${num(r.article)}</span>
                    <a class="tiny" href="${esc(r.source_url)}" target="_blank" rel="noopener">↗</a>
                  </div>
                </td>
                <td><div class="legal-quote" style="font-size:15px">${esc(r.text.length > 300 ? r.text.slice(0, 300) + '…' : r.text)}</div></td>
                <td class="mono tiny">${num(r.page)}</td>
              </tr>`).join('')}
          </tbody>
        </table>
        <div class="row" style="padding:12px 16px">
          <button class="btn sm" id="prev" ${res.offset === 0 ? 'disabled' : ''}>‹</button>
          <span class="tiny muted">${num(res.offset + 1)}–${num(res.offset + res.results.length)} / ${num(res.total)}</span>
          <button class="btn sm" id="next" ${res.offset + res.limit >= res.total ? 'disabled' : ''}>›</button>
        </div>
      </div>`;
    $('#prev')?.addEventListener('click', () => { SEARCH_STATE.offset = Math.max(0, SEARCH_STATE.offset - SEARCH_STATE.limit); run(); });
    $('#next')?.addEventListener('click', () => { SEARCH_STATE.offset += SEARCH_STATE.limit; run(); });
  };
  $('#sgo').addEventListener('click', () => { SEARCH_STATE.offset = 0; run(); });
  $('#sq').addEventListener('keydown', (e) => { if (e.key === 'Enter') { SEARCH_STATE.offset = 0; run(); } });
  $('#fcat').addEventListener('change', () => { SEARCH_STATE.offset = 0; run(); });
  $('#fdoc').addEventListener('change', () => { SEARCH_STATE.offset = 0; run(); });
  if (SEARCH_STATE.q) run();
}

/* ------------------------------------------------------------------ extraction */
async function extractPdf(file) {
  const pdfjs = await import('/vendor/pdf.min.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = '/vendor/pdf.worker.min.mjs';
  const buf = await file.arrayBuffer();
  const doc = await pdfjs.getDocument({ data: buf }).promise;
  const out = [];
  for (let p = 1; p <= Math.min(doc.numPages, 40); p++) {
    const page = await doc.getPage(p);
    const tc = await page.getTextContent();
    out.push(tc.items.map((i) => i.str).join(' '));
  }
  return out.join('\n\n');
}
async function extractDocx(file) {
  const buf = new Uint8Array(await file.arrayBuffer());
  const view = new DataView(buf.buffer);
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 66000); i--) {
    if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('bad zip');
  const count = view.getUint16(eocd + 10, true);
  let ptr = view.getUint32(eocd + 16, true);
  for (let n = 0; n < count; n++) {
    if (view.getUint32(ptr, true) !== 0x02014b50) break;
    const method = view.getUint16(ptr + 10, true);
    const csize = view.getUint32(ptr + 20, true);
    const nameLen = view.getUint16(ptr + 28, true);
    const extraLen = view.getUint16(ptr + 30, true);
    const cmtLen = view.getUint16(ptr + 32, true);
    const localOff = view.getUint32(ptr + 42, true);
    const name = new TextDecoder().decode(buf.subarray(ptr + 46, ptr + 46 + nameLen));
    if (name === 'word/document.xml') {
      const lnameLen = view.getUint16(localOff + 26, true);
      const lextraLen = view.getUint16(localOff + 28, true);
      const start = localOff + 30 + lnameLen + lextraLen;
      let data = buf.subarray(start, start + csize);
      if (method === 8) {
        const ds = new DecompressionStream('deflate-raw');
        const stream = new Blob([data]).stream().pipeThrough(ds);
        data = new Uint8Array(await new Response(stream).arrayBuffer());
      }
      const xml = new TextDecoder().decode(data);
      return xml.replace(/<w:p[ >]/g, '\n<w:p ').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\n{3,}/g, '\n\n').trim();
    }
    ptr += 46 + nameLen + extraLen + cmtLen;
  }
  throw new Error('no document.xml');
}
async function extractText(file) {
  const name = (file.name || '').toLowerCase();
  if (name.endsWith('.pdf')) return extractPdf(file);
  if (name.endsWith('.docx')) return extractDocx(file);
  return file.text();
}

/* ------------------------------------------------------------------ analysis render */
function riskCardHtml(f) {
  return `
    <div class="risk-card ${f.severity}">
      <div class="row">
        <span class="chip ${f.severity}">${t('risk_' + f.severity)}</span>
        <h4>${esc(f.title)}</h4>
        <span class="spacer"></span>
        ${f.clause ? `<span class="tiny muted">${t('clause_n')} ${num(f.clause.i)}${f.clause.title ? ' — ' + esc(f.clause.title) : ''}</span>` : ''}
      </div>
      <div class="why">${esc(f.reason)}</div>
      ${f.clause ? `<div class="legal-quote" style="margin-top:8px;font-size:14.5px;border-inline-start:2px solid var(--line-2);padding-inline-start:10px">${esc(f.clause.text.slice(0, 260))}${f.clause.text.length > 260 ? '…' : ''}</div>` : ''}
      <div class="tiny muted" style="margin-top:9px">${t('questions_for_lawyer')}</div>
      <ul>${(f.questions || []).map((q) => `<li>${esc(q)}</li>`).join('')}</ul>
    </div>`;
}
function analysisHtml(res, name) {
  const c = res.counts || { high: 0, medium: 0, low: 0 };
  const total = c.high + c.medium + c.low || 1;
  const ents = res.entities || {};
  const entRow = (label, arr) => (arr && arr.length ? `<div class="row" style="gap:6px;margin-bottom:6px"><span class="tiny muted" style="min-width:74px">${label}</span><div class="tag-list">${arr.map((x) => `<span class="chip">${esc(x)}</span>`).join('')}</div></div>` : '');
  return `
    <div class="stack">
      <div class="grid g4">
        <div class="card kpi"><div class="v">${num(res.clauses)}</div><div class="l">${t('clauses')}</div></div>
        <div class="card kpi"><div class="v">${num(res.stats.words)}</div><div class="l">${t('words')}</div></div>
        <div class="card kpi"><div class="v">${num(c.high)}</div><div class="l">${t('risk_high')}</div></div>
        <div class="card kpi"><div class="v">${num(c.medium + c.low)}</div><div class="l">${pick('متوسطة ومنخفضة', 'Medium & low')}</div></div>
      </div>
      <div class="card">
        <div class="card-head">
          <h2>${t('summary')}</h2>
          <div class="hint">${res.summary_mode === 'ai' ? `<span class="chip ai">${pick('ملخص بنموذج لغوي', 'Model summary')}</span>` : `<span class="chip ext">${t('mode_ext')}</span>`}</div>
        </div>
        <div class="card-pad">
          <p class="answer">${esc(res.summary || '')}</p>
          <div class="row tiny muted" style="margin-top:12px">
            <span>${esc(name || '')}</span><span>·</span>
            <span>${num(res.stats.chars)} ${t('chars')}</span><span>·</span>
            <span>${num(res.stats.pages)} ${t('pages')}</span><span>·</span>
            <span>${pick('زمن التحليل', 'analysis time')} ${num(res.stats.ms)} ms</span>
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-head"><h2>${t('flags')}</h2><div class="hint">${num(c.high + c.medium + c.low)} ${pick('ملاحظة', 'findings')}</div></div>
        <div class="card-pad stack" style="gap:10px">
          <div class="bar">
            <span style="width:${(c.high / total) * 100}%;background:var(--danger)"></span>
            <span style="width:${(c.medium / total) * 100}%;background:var(--warn)"></span>
            <span style="width:${(c.low / total) * 100}%;background:var(--ok)"></span>
          </div>
          ${(res.flags || []).map(riskCardHtml).join('') || `<div class="empty">${pick('لا ملاحظات مطابقة.', 'No findings.')}</div>`}
        </div>
      </div>
      <div class="card">
        <div class="card-head"><h2>${t('entities')}</h2></div>
        <div class="card-pad">
          ${entRow(t('parties'), ents.parties)}
          ${entRow(t('dates'), ents.dates)}
          ${entRow(t('amounts'), ents.amounts)}
          ${entRow(t('percents'), ents.percents)}
          ${entRow(t('ids'), ents.national_ids)}
          ${entRow(t('emails'), ents.emails)}
          ${entRow(t('phones'), ents.phones)}
          ${!(ents.parties || []).length && !(ents.dates || []).length && !(ents.amounts || []).length ? `<div class="tiny muted">${pick('لم يتم العثور على بيانات قابلة للاستخراج.', 'No extractable data found.')}</div>` : ''}
        </div>
      </div>
    </div>`;
}

/* ------------------------------------------------------------------ documents view */
async function renderDocuments() {
  const meta = await api('/api/meta');
  renderShell(`
    <div class="stack">
      <div class="card">
        <div class="card-head"><h2>${t('upload_title')}</h2><div class="hint">${t('upload_hint')}</div></div>
        <div class="card-pad stack">
          <div class="drop" id="drop">
            <div class="ico">⤒</div>
            <p style="margin-top:6px">${pick('اسحب الملف هنا أو اضغط للاختيار', 'Drop a file here or click to choose')}</p>
            <p class="tiny muted">PDF · DOCX · TXT</p>
            <input type="file" id="file" accept=".pdf,.docx,.txt,.md" class="sr-file" aria-label="choose file">
          </div>
          <div class="row">
            <span class="tiny muted">${t('pick_demo')}</span>
            ${meta.templates.map((tp) => `<button class="btn sm" data-tpl="${tp.id}">${esc(pick(tp.title_ar, tp.title_en))}</button>`).join('')}
          </div>
          <div class="tiny muted">${pick(meta.templates_note_ar, meta.templates_note_en)}</div>
        </div>
      </div>
      <div id="docResult"></div>
      <div class="card">
        <div class="card-head"><h2>${t('demo_docs')}</h2><div class="hint">${num(STORE.docs.length)} ${pick('مستند', 'documents')}</div></div>
        <table class="tbl">
          <thead><tr><th>${pick('المستند', 'Document')}</th><th>${t('flags')}</th><th>${t('opened')}</th><th>${t('cases')}</th></tr></thead>
          <tbody>
            ${STORE.docs.map((d) => {
              const c = d.counts || { high: 0, medium: 0, low: 0 };
              const cs = STORE.cases.find((x) => x.id === d.case_id);
              return `<tr><td>${esc(pick(d.name, d.name_en || d.name))}</td>
                <td><span class="chip high">${num(c.high)}</span> <span class="chip medium">${num(c.medium)}</span> <span class="chip low">${num(c.low)}</span></td>
                <td class="tiny muted">${esc(String(d.analyzed_at).slice(0, 10))}</td>
                <td class="tiny">${cs ? esc(pick(cs.title, cs.title_en)) : '—'}</td></tr>`;
            }).join('') || `<tr><td colspan="4" class="empty">${t('no_doc')}</td></tr>`}
          </tbody>
        </table>
      </div>
    </div>`);
  const analyze = async (text, name) => {
    $('#docResult').innerHTML = `<div class="card card-pad stack"><div class="skel" style="width:45%"></div><div class="skel" style="width:88%"></div><div class="skel" style="width:76%"></div><div class="tiny muted">${t('analyzing')}</div></div>`;
    try {
      const res = await api('/api/analyze', { method: 'POST', body: JSON.stringify({ text, lang: LANG }) });
      const id = 'd' + Date.now();
      STORE.docs.unshift({ id, name, name_en: name, kind: 'upload', analyzed_at: new Date().toISOString(), counts: res.counts, chars: res.stats.chars, case_id: null });
      STORE.analyses = (STORE.analyses || 0) + 1; save();
      $('#docResult').innerHTML = `<div class="card card-pad row" style="justify-content:space-between">
          <div><div class="eyebrow">${t('saved')}</div><div style="font-weight:600">${esc(name)}</div></div>
          <div class="row"><select class="select" id="attachCase" style="width:auto"><option value="">${t('add_to_case')}</option>${STORE.cases.map((c) => `<option value="${c.id}">${esc(pick(c.title, c.title_en))}</option>`).join('')}</select></div>
        </div>${analysisHtml(res, name)}`;
      $('#attachCase').addEventListener('change', (e) => {
        const cid = e.target.value; if (!cid) return;
        const doc = STORE.docs.find((d) => d.id === id);
        doc.case_id = cid;
        const cs = STORE.cases.find((c) => c.id === cid);
        if (cs && !cs.docs.includes(id)) cs.docs.push(id);
        save(); toast(t('saved'));
      });
    } catch (e) {
      $('#docResult').innerHTML = `<div class="card card-pad"><p class="muted">${pick('تعذر تحليل المستند.', 'Could not analyse the document.')}</p></div>`;
    }
  };
  const handleFile = async (file) => {
    if (!file) return;
    try {
      const text = await extractText(file);
      if (!text || text.trim().length < 60) {
        $('#docResult').innerHTML = `<div class="card card-pad stack">
          <div class="row"><span class="chip medium">${pick('لا يوجد طبقة نص', 'No text layer')}</span><h3 style="font-size:15px">${esc(file.name)}</h3></div>
          <p class="small muted">${pick(
            'هذا الملف لا يحتوي على نص قابل للاستخراج، وهو ما يحدث عادة مع المستندات الممسوحة ضوئيًا. هذه النسخة من العرض لا تتضمن OCR، لذلك لن يُحلَّل الملف بدلًا من أن نعرض تحليلًا مبنيًا على لا شيء.',
            'This file carries no extractable text, which is normal for scanned documents. This demo build does not include OCR, so the file is not analysed rather than showing an analysis built on nothing.'
          )}</p>
          <p class="tiny muted">${pick('الحل المتاح حاليًا: ملف PDF بنص أصلي، أو DOCX، أو TXT.', 'What works today: a PDF with a real text layer, DOCX, or TXT.')}</p>
        </div>`;
        return;
      }
      analyze(text, file.name);
    } catch (e) { toast(pick('تعذر قراءة الملف: ', 'Could not read the file: ') + e.message); }
  };
  $('#drop').addEventListener('click', () => $('#file').click());
  $('#file').addEventListener('change', (e) => handleFile(e.target.files[0]));
  ['dragenter', 'dragover'].forEach((ev) => $('#drop').addEventListener(ev, (e) => { e.preventDefault(); $('#drop').classList.add('over'); }));
  ['dragleave', 'drop'].forEach((ev) => $('#drop').addEventListener(ev, (e) => { e.preventDefault(); $('#drop').classList.remove('over'); }));
  $('#drop').addEventListener('drop', (e) => handleFile(e.dataTransfer.files[0]));
  $$('[data-tpl]').forEach((b) => b.addEventListener('click', async () => {
    const tp = await api('/api/template?id=' + b.dataset.tpl);
    analyze(tp.text, pick(tp.title_ar, tp.title_en));
  }));
}

/* ------------------------------------------------------------------ risk view */
async function renderRisk() {
  const meta = await api('/api/meta');
  renderShell(`
    <div class="stack">
      <div class="card">
        <div class="card-head"><h2>${pick('اختر نموذجًا أو الصق نص عقد', 'Pick a template or paste contract text')}</h2>
          <div class="hint">${pick('القواعد تعمل على النص نفسه، والسبب مذكور مع كل ملاحظة', 'Rules run on the text itself; every finding carries its reason')}</div></div>
        <div class="card-pad stack">
          <div class="row">
            ${meta.templates.map((tp) => `<button class="btn sm" data-rtpl="${tp.id}">${esc(pick(tp.title_ar, tp.title_en))}</button>`).join('')}
          </div>
          <textarea class="textarea" id="riskText" placeholder="${pick('الصق نص العقد هنا…', 'Paste the contract text here…')}" style="min-height:130px"></textarea>
          <div class="row"><button class="btn primary" id="riskGo">${t('analyze')}</button><span class="tiny muted">${pick('التحليل يصف البنود ولا يقرر مصير العقد.', 'The analysis describes clauses; it does not decide the contract’s fate.')}</span></div>
        </div>
      </div>
      <div id="riskOut"></div>
    </div>`);
  const run = async (text, name) => {
    if (!text || text.trim().length < 80) { toast(pick('النص قصير جدًا', 'The text is too short')); return; }
    $('#riskOut').innerHTML = `<div class="card card-pad stack"><div class="skel" style="width:40%"></div><div class="skel" style="width:80%"></div></div>`;
    const res = await api('/api/analyze', { method: 'POST', body: JSON.stringify({ text, lang: LANG }) });
    const c = res.counts;
    $('#riskOut').innerHTML = `
      <div class="stack">
        <div class="grid g3">
          <div class="card kpi"><div class="v" style="color:var(--danger)">${num(c.high)}</div><div class="l">${t('risk_high')}</div></div>
          <div class="card kpi"><div class="v" style="color:var(--warn)">${num(c.medium)}</div><div class="l">${t('risk_medium')}</div></div>
          <div class="card kpi"><div class="v" style="color:var(--ok)">${num(c.low)}</div><div class="l">${t('risk_low')}</div></div>
        </div>
        <div class="card">
          <div class="card-head"><h2>${t('flags')}</h2><div class="hint">${esc(name || '')}</div></div>
          <div class="card-pad stack" style="gap:10px">${res.flags.map(riskCardHtml).join('') || `<div class="empty">${pick('لا ملاحظات.', 'No findings.')}</div>`}</div>
        </div>
        <div class="tiny muted">${pick('هذه ملاحظات آلية على صياغة البنود، وليست تقييمًا قانونيًا نهائيًا.', 'These are automated observations on clause wording, not a legal opinion.')}</div>
      </div>`;
  };
  $$('[data-rtpl]').forEach((b) => b.addEventListener('click', async () => {
    const tp = await api('/api/template?id=' + b.dataset.rtpl);
    $('#riskText').value = tp.text;
    run(tp.text, pick(tp.title_ar, tp.title_en));
  }));
  $('#riskGo').addEventListener('click', () => run($('#riskText').value, pick('نص ملصق', 'Pasted text')));
}

/* ------------------------------------------------------------------ cases */
let OPEN_CASE = null;
function renderCases() {
  if (OPEN_CASE) return renderCaseDetail(OPEN_CASE);
  renderShell(`
    <div class="stack">
      <div class="card">
        <div class="card-head"><h2>${t('cases_title')}</h2><div class="hint">${num(STORE.cases.length)} ${pick('قضية', 'cases')}</div>
          <button class="btn primary sm" id="newCase" style="margin-inline-start:12px">+ ${t('new_case')}</button></div>
        <table class="tbl">
          <thead><tr><th>${pick('القضية', 'Case')}</th><th>${t('client')}</th><th>${t('status')}</th><th>${t('due')}</th><th>${t('documents_attached')}</th></tr></thead>
          <tbody>
            ${STORE.cases.map((c) => `
              <tr class="case-row" data-case="${c.id}">
                <td style="font-weight:600">${esc(pick(c.title, c.title_en))}</td>
                <td>${esc(pick(c.client, c.client_en || c.client))}</td>
                <td><span class="status ${c.status}">${t('status_' + c.status)}</span></td>
                <td class="tiny mono">${esc(c.due || '—')}</td>
                <td class="tiny">${num((c.docs || []).length)}</td>
              </tr>`).join('') || `<tr><td colspan="5" class="empty">${t('no_cases')}</td></tr>`}
          </tbody>
        </table>
      </div>
      <div id="newCaseForm"></div>
    </div>`);
  $('#newCase').addEventListener('click', () => {
    $('#newCaseForm').innerHTML = `
      <div class="card card-pad stack">
        <h2 style="font-size:15px">${t('new_case')}</h2>
        <div class="grid g2">
          <div class="field"><label>${pick('العنوان', 'Title')}</label><input class="input" id="cTitle" placeholder="${t('case_title_ph')}"></div>
          <div class="field"><label>${t('client')}</label><input class="input" id="cClient"></div>
          <div class="field"><label>${t('status')}</label><select class="select" id="cStatus"><option value="open">${t('status_open')}</option><option value="active">${t('status_active')}</option><option value="closed">${t('status_closed')}</option></select></div>
          <div class="field"><label>${t('due')}</label><input class="input" id="cDue" type="date"></div>
        </div>
        <div class="row"><button class="btn primary" id="saveCase">${pick('حفظ', 'Save')}</button></div>
      </div>`;
    $('#saveCase').addEventListener('click', () => {
      const title = $('#cTitle').value.trim();
      if (!title) { toast(pick('أدخل عنوان القضية', 'Enter a case title')); return; }
      STORE.cases.unshift({ id: 'c' + Date.now(), title, title_en: title, client: $('#cClient').value.trim(), client_en: $('#cClient').value.trim(), status: $('#cStatus').value, opened: new Date().toISOString().slice(0, 10), due: $('#cDue').value, docs: [], tasks: [] });
      save(); toast(t('saved')); renderCases();
    });
  });
  $$('[data-case]').forEach((r) => r.addEventListener('click', () => { OPEN_CASE = r.dataset.case; renderCases(); }));
}
function renderCaseDetail(id) {
  const c = STORE.cases.find((x) => x.id === id);
  if (!c) { OPEN_CASE = null; return renderCases(); }
  const docs = STORE.docs.filter((d) => (c.docs || []).includes(d.id));
  renderShell(`
    <div class="stack">
      <div class="card">
        <div class="card-head">
          <button class="btn ghost sm" id="back">‹ ${t('cases_title')}</button>
          <div><h2>${esc(pick(c.title, c.title_en))}</h2><div class="tiny muted">${esc(pick(c.client, c.client_en || c.client))}</div></div>
          <div class="spacer"></div>
          <select class="select" id="cStatus" style="width:auto">${['open', 'active', 'closed'].map((s) => `<option value="${s}" ${c.status === s ? 'selected' : ''}>${t('status_' + s)}</option>`).join('')}</select>
        </div>
        <div class="card-pad grid g4">
          <div><div class="tiny muted">${t('opened')}</div><div class="mono">${esc(c.opened)}</div></div>
          <div><div class="tiny muted">${t('due')}</div><div class="mono">${esc(c.due || '—')}</div></div>
          <div><div class="tiny muted">${t('documents_attached')}</div><div class="mono">${num(docs.length)}</div></div>
          <div><div class="tiny muted">${t('tasks')}</div><div class="mono">${num((c.tasks || []).filter((x) => !x.done).length)} / ${num((c.tasks || []).length)}</div></div>
        </div>
      </div>
      <div class="grid g2">
        <div class="card">
          <div class="card-head"><h2>${t('tasks')}</h2></div>
          <div class="card-pad stack" style="gap:8px">
            ${(c.tasks || []).map((task) => `<label class="row" style="gap:9px"><input type="checkbox" data-task="${task.id}" ${task.done ? 'checked' : ''} style="accent-color:#2E6B4F"><span style="${task.done ? 'text-decoration:line-through;color:var(--muted)' : ''}">${esc(pick(task.title, task.title_en || task.title))}</span></label>`).join('') || `<div class="tiny muted">—</div>`}
            <div class="row"><input class="input" id="newTask" placeholder="${pick('مهمة جديدة', 'New task')}" style="flex:1"><button class="btn sm" id="addTask">+</button></div>
          </div>
        </div>
        <div class="card">
          <div class="card-head"><h2>${t('documents_attached')}</h2></div>
          <div class="card-pad stack" style="gap:8px">
            ${docs.map((d) => `<div class="row" style="justify-content:space-between"><span>${esc(pick(d.name, d.name_en || d.name))}</span><span class="chip high">${num((d.counts || {}).high || 0)}</span></div>`).join('') || `<div class="tiny muted">—</div>`}
            <select class="select" id="linkDoc"><option value="">${pick('إرفاق مستند محلل', 'Attach an analysed document')}</option>${STORE.docs.filter((d) => !(c.docs || []).includes(d.id)).map((d) => `<option value="${d.id}">${esc(pick(d.name, d.name_en || d.name))}</option>`).join('')}</select>
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-head"><h2>${t('timeline')}</h2></div>
        <div class="card-pad timeline">
          <div class="tl-item"><div class="tl-dot"></div><div><div style="font-size:13.5px">${pick('فتح القضية', 'Case opened')}</div><div class="tiny muted">${esc(c.opened)}</div></div></div>
          ${docs.map((d) => `<div class="tl-item"><div class="tl-dot"></div><div><div style="font-size:13.5px">${pick('تحليل مستند', 'Document analysed')}: ${esc(pick(d.name, d.name_en || d.name))}</div><div class="tiny muted">${esc(String(d.analyzed_at).slice(0, 10))}</div></div></div>`).join('')}
          ${c.due ? `<div class="tl-item"><div class="tl-dot" style="background:var(--warn)"></div><div><div style="font-size:13.5px">${pick('موعد قادم', 'Upcoming date')}</div><div class="tiny muted mono">${esc(c.due)}</div></div></div>` : ''}
        </div>
      </div>
    </div>`);
  $('#back').addEventListener('click', () => { OPEN_CASE = null; renderCases(); });
  $('#cStatus').addEventListener('change', (e) => { c.status = e.target.value; save(); renderCaseDetail(id); });
  $$('[data-task]').forEach((cb) => cb.addEventListener('change', () => {
    const task = c.tasks.find((x) => x.id === cb.dataset.task); task.done = cb.checked; save(); renderCaseDetail(id);
  }));
  $('#addTask')?.addEventListener('click', () => {
    const v = $('#newTask').value.trim(); if (!v) return;
    c.tasks.push({ id: 't' + Date.now(), title: v, title_en: v, done: false }); save(); renderCaseDetail(id);
  });
  $('#linkDoc')?.addEventListener('change', (e) => {
    if (!e.target.value) return;
    c.docs.push(e.target.value);
    const d = STORE.docs.find((x) => x.id === e.target.value); if (d) d.case_id = c.id;
    save(); renderCaseDetail(id);
  });
}

/* ------------------------------------------------------------------ analytics */
function barChart(items, color = 'var(--brass)') {
  const max = Math.max(1, ...items.map((i) => i.v));
  return `<div class="stack" style="gap:9px">${items.map((i) => `
    <div>
      <div class="row tiny" style="justify-content:space-between"><span>${esc(i.k)}</span><span class="mono muted">${num(i.v)}</span></div>
      <div class="bar" style="margin-top:4px"><span style="width:${(i.v / max) * 100}%;background:${i.c || color}"></span></div>
    </div>`).join('')}</div>`;
}
function lineChart(points) {
  const w = 560, h = 130, pad = 12;
  const max = Math.max(1, ...points.map((p) => p.v));
  const step = (w - pad * 2) / Math.max(1, points.length - 1);
  const path = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${pad + i * step},${h - pad - (p.v / max) * (h - pad * 2)}`).join(' ');
  const area = `${path} L${pad + (points.length - 1) * step},${h - pad} L${pad},${h - pad} Z`;
  return `<svg viewBox="0 0 ${w} ${h}" style="width:100%;height:130px" preserveAspectRatio="none">
    <defs><linearGradient id="g1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#C79A5B" stop-opacity=".35"/><stop offset="100%" stop-color="#C79A5B" stop-opacity="0"/></linearGradient></defs>
    <path d="${area}" fill="url(#g1)"/>
    <path d="${path}" fill="none" stroke="#A9743A" stroke-width="2"/>
    ${points.map((p, i) => `<circle cx="${pad + i * step}" cy="${h - pad - (p.v / max) * (h - pad * 2)}" r="2.6" fill="#0E2A24"/>`).join('')}
  </svg>
  <div class="row tiny muted" style="justify-content:space-between">${points.map((p) => `<span>${esc(p.k)}</span>`).join('')}</div>`;
}
async function renderAnalytics() {
  const meta = await api('/api/meta');
  const sev = { high: 0, medium: 0, low: 0 };
  for (const d of STORE.docs) { sev.high += (d.counts || {}).high || 0; sev.medium += (d.counts || {}).medium || 0; sev.low += (d.counts || {}).low || 0; }
  const byStatus = ['open', 'active', 'closed'].map((s) => ({ k: t('status_' + s), v: STORE.cases.filter((c) => c.status === s).length }));
  const topics = [...STORE.searches].slice(0, 6).map((s) => ({ k: pick(s.q, s.q_en || s.q), v: s.n || 1 }));
  const days = [...Array(7)].map((_, i) => {
    const d = new Date(Date.now() - (6 - i) * 864e5);
    const key = d.toISOString().slice(0, 10);
    const n = STORE.searches.filter((s) => String(s.at).slice(0, 10) === key).length + STORE.docs.filter((x) => String(x.analyzed_at).slice(0, 10) === key).length;
    return { k: d.toLocaleDateString(isAR() ? 'ar-EG' : 'en-GB', { weekday: 'short' }), v: n };
  });
  renderShell(`
    <div class="stack">
      <div class="grid g4">
        <div class="card kpi"><div class="v">${num(meta.totals.articles)}</div><div class="l">${t('articles')} · ${t('corpus_docs')}</div><div class="d">${num(meta.totals.docs)} ${pick('مستند قانوني', 'statutes')}</div></div>
        <div class="card kpi"><div class="v">${num(STORE.docs.length)}</div><div class="l">${t('processed')}</div><div class="d">${num(STORE.analyses)} ${pick('عملية تحليل', 'analyses')}</div></div>
        <div class="card kpi"><div class="v">${num(STORE.cases.length)}</div><div class="l">${t('cases_title')}</div><div class="d">${num(STORE.cases.filter((c) => c.status !== 'closed').length)} ${pick('مفتوحة', 'open')}</div></div>
        <div class="card kpi"><div class="v">${num(sev.high)}</div><div class="l">${t('risk_high')}</div><div class="d" style="color:var(--warn)">${num(sev.medium)} ${pick('متوسطة', 'medium')}</div></div>
      </div>
      <div class="grid g2">
        <div class="card"><div class="card-head"><h2>${t('activity')}</h2></div><div class="card-pad">${lineChart(days)}</div></div>
        <div class="card"><div class="card-head"><h2>${t('top_topics')}</h2></div><div class="card-pad">${barChart(topics)}</div></div>
        <div class="card"><div class="card-head"><h2>${t('by_status')}</h2></div><div class="card-pad">${barChart(byStatus, 'var(--deep)')}</div></div>
        <div class="card"><div class="card-head"><h2>${t('by_severity')}</h2></div><div class="card-pad">${barChart([{ k: t('risk_high'), v: sev.high, c: 'var(--danger)' }, { k: t('risk_medium'), v: sev.medium, c: 'var(--warn)' }, { k: t('risk_low'), v: sev.low, c: 'var(--ok)' }])}</div></div>
      </div>
      <div class="tiny muted">${t('footer_note')}</div>
    </div>`);
}

/* ------------------------------------------------------------------ users */
function renderUsers() {
  const perms = ['assistant', 'documents', 'search', 'cases', 'risk', 'analytics', 'users'];
  const matrix = {
    admin: { assistant: 'full', documents: 'full', search: 'full', cases: 'full', risk: 'full', analytics: 'full', users: 'full' },
    lawyer: { assistant: 'full', documents: 'full', search: 'full', cases: 'full', risk: 'full', analytics: 'full', users: 'no' },
    researcher: { assistant: 'full', documents: 'read', search: 'full', cases: 'no', risk: 'full', analytics: 'no', users: 'no' },
  };
  renderShell(`
    <div class="stack">
      <div class="card"><div class="card-pad row"><span class="muted small">${t('users_lead')}</span></div></div>
      <div class="card">
        <div class="card-head"><h2>${t('permission')}</h2></div>
        <table class="tbl">
          <thead><tr><th>${t('permission')}</th>${['admin', 'lawyer', 'researcher'].map((r) => `<th>${t('role_' + r)}</th>`).join('')}</tr></thead>
          <tbody>
            ${perms.map((p) => `<tr><td>${t('perms_' + p)}</td>${['admin', 'lawyer', 'researcher'].map((r) => {
              const v = matrix[r][p];
              return `<td>${v === 'full' ? `<span class="chip low">${t('yes')}</span>` : v === 'read' ? `<span class="chip">${t('read')}</span>` : `<span class="chip">${t('no')}</span>`}</td>`;
            }).join('')}</tr>`).join('')}
          </tbody>
        </table>
      </div>
      <div class="card">
        <div class="card-head"><h2>${t('signin_pick')}</h2></div>
        <table class="tbl">
          <thead><tr><th>${t('role')}</th><th>${t('email')}</th><th>${t('status')}</th></tr></thead>
          <tbody>${ACCOUNTS.map((a) => `<tr><td>${esc(isAR() ? a.name : a.name_en)} · ${roleLabel(a.role)}</td><td class="mono tiny">${a.email}</td><td><span class="chip low">${pick('نشط', 'active')}</span></td></tr>`).join('')}</tbody>
        </table>
      </div>
    </div>`);
}

/* ------------------------------------------------------------------ corpus */
async function renderCorpus() {
  const meta = await api('/api/meta');
  renderShell(`
    <div class="stack">
      <div class="card">
        <div class="card-head"><h2>${t('corpus_docs')}</h2><div class="hint">${num(meta.totals.articles)} ${t('articles')} · ${num(meta.totals.docs)} ${pick('مستند', 'documents')}</div></div>
        <table class="tbl">
          <thead><tr><th>${pick('المستند', 'Document')}</th><th>${t('filter_cat')}</th><th>${t('year')}</th><th>${t('articles')}</th><th>${t('pages')}</th><th>${t('source')}</th></tr></thead>
          <tbody>
            ${meta.docs.map((d) => `
              <tr>
                <td><div style="font-weight:600">${esc(pick(d.title_ar, d.title_en))}</div><div class="tiny muted">${esc(pick(d.ref_ar, d.ref_en))}</div></td>
                <td><span class="chip">${esc(pick(d.category_ar, d.category_en))}</span></td>
                <td class="mono tiny">${d.year}</td>
                <td class="mono">${num(d.articles)}</td>
                <td class="mono tiny">${num(d.pages)}</td>
                <td><a class="tiny" href="${esc(d.source_url)}" target="_blank" rel="noopener">${esc(pick(d.source_name_ar, d.source_name_en))} ↗</a></td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>
      <div class="card card-pad">
        <div class="eyebrow">${pick('ملاحظة على الاستشهاد', 'A note on citations')}</div>
        <p class="small muted" style="margin-top:6px">${pick(meta.note_ar, meta.note_en)}</p>
        <p class="small muted" style="margin-top:6px">${pick('أرقام المواد كما وردت في النص المنشور. لا يُخترع رقم مادة: كل استشهاد يُقرأ من المجموعة مباشرة.', 'Article numbers are those of the published text. No article number is invented: every citation is read straight from the corpus.')}</p>
      </div>
    </div>`);
}

/* ------------------------------------------------------------------ router + boot */
async function render() {
  if (!STORE.user) return renderAuth();
  const allowed = NAV.find((n) => n.key === ROUTE);
  if (!allowed || !allowed.roles.includes(STORE.user.role)) ROUTE = NAV.find((n) => n.roles.includes(STORE.user.role)).key;
  try {
    if (ROUTE === 'assistant') return renderAssistant();
    if (ROUTE === 'documents') return renderDocuments();
    if (ROUTE === 'search') return renderSearch();
    if (ROUTE === 'cases') return renderCases();
    if (ROUTE === 'risk') return renderRisk();
    if (ROUTE === 'analytics') return renderAnalytics();
    if (ROUTE === 'users') return renderUsers();
    if (ROUTE === 'corpus') return renderCorpus();
  } catch (e) {
    renderShell(`<div class="card card-pad"><p class="muted">${pick('حدث خطأ في تحميل القسم.', 'Something went wrong loading this section.')} <code class="tiny">${esc(e.message)}</code></p></div>`);
  }
}
window.addEventListener('hashchange', () => { ROUTE = location.hash.replace('#/', '') || 'assistant'; render(); });
render();

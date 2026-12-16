/* LegalMind AI — client application (vanilla ES modules, no build step) */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (n) => new Intl.NumberFormat(document.documentElement.lang === 'en' ? 'en-US' : 'ar-EG').format(n ?? 0);
const dstr = (iso) => (iso ? String(iso).slice(0, 10) : '');

/* ------------------------------------------------------------------ i18n */
const I = {
  ar: {
    brandSub: 'منصة بحث قانوني', nav_workspace: 'مساحة العمل', nav_data: 'البيانات',
    assistant: 'المساعد القانوني', documents: 'تحليل المستندات', search: 'البحث القانوني', cases: 'القضايا',
    clients: 'العملاء', memos: 'المذكرات', risk: 'كشف المخاطر', analytics: 'لوحة التحليلات', audit: 'سجل النشاط', team: 'الفريق', users: 'المستخدمون', corpus: 'المجموعة القانونية',
    account: 'الحساب', signout: 'خروج',
    signin_title: 'تسجيل الدخول', signup_title: 'إنشاء حساب', signin_lead: 'ادخل إلى مساحة عملك القانونية.',
    signup_lead: 'أنشئ حسابك، وستبدأ مساحة عمل فارغة خاصة بك.',
    email: 'البريد الإلكتروني', password: 'كلمة المرور', name: 'الاسم', signin_btn: 'دخول', signup_btn: 'إنشاء الحساب',
    to_signup: 'ليس لديك حساب؟ أنشئ حسابًا', to_signin: 'لديك حساب؟ سجّل الدخول',
    err_invalid_email: 'صيغة البريد غير صحيحة', err_weak: 'كلمة المرور ٨ أحرف على الأقل', err_taken: 'هذا البريد مسجّل بالفعل',
    err_creds: 'البريد أو كلمة المرور غير صحيحة', err_missing_name: 'اكتب اسمك', err_generic: 'حدث خطأ، جرّب مرة أخرى', err_disabled: 'هذا الحساب موقوف. تواصل مع مشرف المنصة.',
    role_admin: 'مدير النظام', role_lawyer: 'محامٍ', role_researcher: 'باحث قانوني', role_owner: 'المالك', role_viewer: 'مطّلع (قراءة فقط)',
    auth_h2: 'ابحث في القانون المصري، واستشهد بالمادة والصفحة.',
    auth_lead: 'نصوص قانونية منشورة علنًا، وكل إجابة مرتبطة بمصدرها: المستند والمادة والصفحة.',
    auth_p1: 'أسئلة بإجابات مقيّدة بالمصادر', auth_p1b: 'كل جملة مرتبطة بمادة من المجموعة.',
    auth_p2: 'تحليل عقود ومستندات', auth_p2b: 'استخراج النص، تلخيص، وكشف البنود عالية الخطورة.',
    auth_p3: 'قضايا ومستندات في مكان واحد', auth_p3b: 'عملاء، حالات، مواعيد، ومستنداتك محفوظة في حسابك.',
    ask_ph: 'اكتب سؤالك القانوني… مثال: ما مدة الإخطار اللازمة لإنهاء عقد العمل غير محدد المدة؟',
    ask_btn: 'اسأل', ask_thinking: 'جارٍ البحث في المجموعة…',
    sources: 'المواد المستند إليها', mode_ai: 'إجابة مولّدة من نموذج لغوي مقيّدة بالمصادر',
    mode_ext: 'إجابة مستخرجة من نص المصادر مباشرة', mode_none: 'لا يوجد نص مطابق في المجموعة',
    mode_open: 'إجابة عامة من معرفة النموذج، غير مستندة إلى المجموعة',
    open_note: 'إجابة عامة من معرفة النموذج: لا تستند إلى نصوص المجموعة ولا تحمل أرقام مواد. للاستشهاد بالمادة والصفحة استخدم الوضع المستند إلى النصوص.',
    seg_grounded: 'مستند إلى النصوص', seg_open: 'إجابة عامة',
    fields_title: 'الحقول المستخرجة', fields_hint: 'كل قيمة مرتبطة بالبند الذي وردت فيه. عدّلها ثم احفظ.',
    field_party: 'طرف', field_term: 'المدة', field_amount: 'المبلغ', field_notice: 'مدة الإخطار',
    field_renewal: 'التجديد', field_governing_law: 'القانون الواجب التطبيق', field_date: 'تاريخ',
    clause_link: 'البند', save_fields: 'حفظ الحقول', fields_saved: 'تم حفظ الحقول',
    add_to_case: 'أضف إلى القضية', added_to_case: 'أُضيفت الحقول إلى ملاحظات القضية',
    hint_grounded: 'الإجابة تُبنى على المواد المسترجعة فقط', hint_open: 'إجابة عامة، بلا مصادر ولا أرقام مواد',
    no_source_note: 'المساعد لا يجيب إلا من المصادر المضمّنة، ولا يخمّن.', suggestions: 'جرّب سؤالًا:',
    answer_label: 'الإجابة', citation: 'المصدر', article: 'المادة', page: 'صفحة', open_source: 'فتح النص الأصلي',
    search_ph: 'ابحث في نصوص القوانين…', all_categories: 'كل التصنيفات', all_docs: 'كل المستندات',
    results: 'نتيجة', no_results: 'لا نتائج مطابقة. جرّب كلمات أقل أو أوسع.',
    filter_cat: 'التصنيف', filter_doc: 'المستند', year: 'السنة',
    upload_title: 'ارفع مستندًا لتحليله', upload_hint: 'PDF أو DOCX أو TXT أو صورة — يُستخرج النص في متصفحك، ثم يُحلَّل ويُحفظ في حسابك.',
    pick_template: 'أو ابدأ من نموذج عقد:', analyze: 'تحليل المستند', analyzing: 'جارٍ تحليل المستند…',
    summary: 'الملخص', clauses: 'البنود', words: 'كلمة', chars: 'حرف',
    entities: 'بيانات مستخرجة', dates: 'تواريخ', amounts: 'مبالغ', parties: 'أطراف', emails: 'بريد إلكتروني', phones: 'هواتف', ids: 'أرقام قومية', percents: 'نسب',
    risk_high: 'خطورة عالية', risk_medium: 'خطورة متوسطة', risk_low: 'خطورة منخفضة', flags: 'ملاحظات',
    questions_for_lawyer: 'أسئلة يستحسن مناقشتها مع محامٍ', add_to_case: 'إضافة إلى قضية', saved: 'تم الحفظ',
    cases_title: 'القضايا', new_case: 'قضية جديدة', client: 'العميل', status: 'الحالة', opened: 'تاريخ الفتح', due: 'أقرب موعد',
    tasks: 'المهام', documents_attached: 'المستندات', timeline: 'السجل', no_cases: 'لا توجد قضايا بعد. أنشئ أول قضية.',
    status_open: 'مفتوحة', status_active: 'قيد العمل', status_closed: 'مغلقة', case_title_ph: 'عنوان القضية',
    new_client: 'عميل جديد', no_clients: 'لا يوجد عملاء بعد.', client_name: 'اسم العميل', phone: 'الهاتف', notes: 'ملاحظات',
    analytics_title: 'أرقام من حسابك', top_topics: 'أكثر ما بحثت عنه', by_status: 'القضايا حسب الحالة',
    by_severity: 'المخاطر حسب الدرجة', activity: 'النشاط آخر ٧ أيام', processed: 'مستندات محللة', avg_time: 'متوسط زمن التحليل',
    corpus_docs: 'مستندات المجموعة', articles: 'مادة', source: 'المصدر',
    users_lead: 'الأدوار تحدد ما يظهر في الواجهة، وكل حساب يرى بياناته فقط.',
    permission: 'الصلاحية', not_advice: 'أداة بحث وإنتاجية، وليست استشارة قانونية.',
    footer_note: 'النصوص القانونية من مصادر منشورة علنًا، ومصادرها مذكورة مع كل مادة.',
    severity: 'الدرجة', clause_n: 'البند', no_doc: 'لم يتم تحليل مستند بعد', templates: 'نماذج عقود',
    model_label: 'النموذج', retrieved: 'مادة مرشحة', pages: 'صفحة', jurisdiction: 'الاختصاص',
    ask_again: 'سؤال آخر', total: 'الإجمالي', role: 'الدور', perms_assistant: 'المساعد القانوني',
    perms_docs: 'تحليل المستندات', perms_search: 'البحث القانوني', perms_cases: 'إدارة القضايا',
    perms_risk: 'كشف المخاطر', perms_analytics: 'لوحة التحليلات', perms_users: 'إدارة المستخدمين',
    yes: 'متاح', no: 'غير متاح', read: 'قراءة فقط', full: 'كامل', members: 'الحسابات', change_role: 'تغيير الدور',
    delete: 'حذف', confirm_delete: 'تأكيد الحذف', attach: 'إرفاق', save: 'حفظ', cancel: 'إلغاء',
    no_text_layer: 'لا يوجد طبقة نص', ocr_running: 'جارٍ تشغيل OCR على الصفحات…', ocr_done: 'تم استخراج النص بالـ OCR',
    my_documents: 'مستنداتي', open: 'فتح', workspace_empty: 'مساحة العمل فارغة. ابدأ برفع مستند أو سؤال.',
    passwords_note: 'كلمة المرور محفوظة كتجزئة PBKDF2 مع ملح خاص لكل حساب، والجلسة على الخادم.',
  },
  en: {
    brandSub: 'Legal research workspace', nav_workspace: 'Workspace', nav_data: 'Data',
    assistant: 'Legal assistant', documents: 'Document analysis', search: 'Legal search', cases: 'Cases',
    clients: 'Clients', risk: 'Risk detection', analytics: 'Analytics', users: 'Users', corpus: 'Corpus',
    account: 'Account', signout: 'Sign out',
    signin_title: 'Sign in', signup_title: 'Create account', signin_lead: 'Sign in to your legal workspace.',
    signup_lead: 'Create your account and start with an empty workspace of your own.',
    email: 'Email', password: 'Password', name: 'Name', signin_btn: 'Sign in', signup_btn: 'Create account',
    to_signup: 'No account? Create one', to_signin: 'Already have an account? Sign in',
    err_invalid_email: 'That email address is not valid', err_weak: 'Password must be at least 8 characters', err_taken: 'That email is already registered',
    err_creds: 'Wrong email or password', err_missing_name: 'Enter your name', err_generic: 'Something went wrong, try again', err_disabled: 'This account is disabled. Contact the platform admin.',
    role_admin: 'Administrator', role_lawyer: 'Lawyer', role_researcher: 'Legal researcher', role_owner: 'Owner', role_viewer: 'Viewer (read only)',
    auth_h2: 'Search Egyptian law, and cite the article and the page.',
    auth_lead: 'Publicly published legal texts, with every answer tied to its source: document, article and page.',
    auth_p1: 'Answers limited to sources', auth_p1b: 'Every sentence is tied to an article in the corpus.',
    auth_p2: 'Contract and document analysis', auth_p2b: 'Text extraction, summary, and high-risk clauses.',
    auth_p3: 'Cases and documents in one place', auth_p3b: 'Clients, status, dates and documents kept in your account.',
    ask_ph: 'Ask a legal question… e.g. What notice period applies to end an indefinite employment contract?',
    ask_btn: 'Ask', ask_thinking: 'Searching the corpus…',
    sources: 'Cited provisions', mode_ai: 'Answer generated by a language model, restricted to sources',
    mode_ext: 'Answer extracted directly from the source text', mode_none: 'No matching text in the corpus',
    mode_open: 'General answer from the model, not drawn from the corpus',
    open_note: 'A general answer from the model: it is not drawn from the corpus and carries no article numbers. For a cited answer use the grounded mode.',
    seg_grounded: 'Grounded', seg_open: 'General answer',
    fields_title: 'Extracted fields', fields_hint: 'Each value is tied to the clause it came from. Edit, then save.',
    field_party: 'Party', field_term: 'Term', field_amount: 'Amount', field_notice: 'Notice period',
    field_renewal: 'Renewal', field_governing_law: 'Governing law', field_date: 'Date',
    clause_link: 'Clause', save_fields: 'Save fields', fields_saved: 'Fields saved',
    add_to_case: 'Add to case', added_to_case: 'Fields added to the case notes',
    hint_grounded: 'Answers are built only from retrieved provisions', hint_open: 'General answer, no sources and no article numbers',
    no_source_note: 'The assistant answers only from the bundled sources, and does not guess.', suggestions: 'Try asking:',
    answer_label: 'Answer', citation: 'Source', article: 'Article', page: 'Page', open_source: 'Open original text',
    search_ph: 'Search the statutory text…', all_categories: 'All categories', all_docs: 'All documents',
    results: 'results', no_results: 'No matches. Try fewer or broader words.',
    filter_cat: 'Category', filter_doc: 'Document', year: 'Year',
    upload_title: 'Upload a document to analyse', upload_hint: 'PDF, DOCX, TXT or an image — text is extracted in your browser, then analysed and saved to your account.',
    pick_template: 'Or start from a contract template:', analyze: 'Analyse document', analyzing: 'Analysing…',
    summary: 'Summary', clauses: 'Clauses', words: 'words', chars: 'characters',
    entities: 'Extracted data', dates: 'Dates', amounts: 'Amounts', parties: 'Parties', emails: 'Email', phones: 'Phones', ids: 'National IDs', percents: 'Percentages',
    risk_high: 'High risk', risk_medium: 'Medium risk', risk_low: 'Low risk', flags: 'Findings',
    questions_for_lawyer: 'Questions worth raising with a lawyer', add_to_case: 'Add to a case', saved: 'Saved',
    cases_title: 'Cases', new_case: 'New case', client: 'Client', status: 'Status', opened: 'Opened', due: 'Next date',
    tasks: 'Tasks', documents_attached: 'Documents', timeline: 'Timeline', no_cases: 'No cases yet. Create the first one.',
    status_open: 'Open', status_active: 'In progress', status_closed: 'Closed', case_title_ph: 'Case title',
    new_client: 'New client', no_clients: 'No clients yet.', client_name: 'Client name', phone: 'Phone', notes: 'Notes',
    analytics_title: 'Numbers from your account', top_topics: 'Most searched', by_status: 'Cases by status',
    by_severity: 'Findings by severity', activity: 'Activity, last 7 days', processed: 'Documents analysed', avg_time: 'Average analysis time',
    corpus_docs: 'Corpus documents', articles: 'articles', source: 'Source',
    users_lead: 'Roles decide what the interface shows, and every account sees only its own data.',
    permission: 'Capability', not_advice: 'A research and productivity tool, not legal advice.',
    footer_note: 'Legal texts come from publicly published sources, listed with every provision.',
    severity: 'Severity', clause_n: 'Clause', no_doc: 'No document analysed yet', templates: 'Contract templates',
    model_label: 'Model', retrieved: 'candidate articles', pages: 'pages', jurisdiction: 'Jurisdiction',
    ask_again: 'Ask again', total: 'Total', role: 'Role', perms_assistant: 'Legal assistant',
    perms_docs: 'Document analysis', perms_search: 'Legal search', perms_cases: 'Case management',
    perms_risk: 'Risk detection', perms_analytics: 'Analytics', perms_users: 'User management',
    yes: 'Yes', no: 'No', read: 'Read only', full: 'Full', members: 'Accounts', change_role: 'Change role',
    delete: 'Delete', confirm_delete: 'Confirm delete', attach: 'Attach', save: 'Save', cancel: 'Cancel',
    no_text_layer: 'No text layer', ocr_running: 'Running OCR on the pages…', ocr_done: 'Text extracted with OCR',
    my_documents: 'My documents', open: 'Open', workspace_empty: 'Your workspace is empty. Start with a document or a question.',
    passwords_note: 'Passwords are stored as PBKDF2 hashes with a per-account salt; the session lives on the server.',
  },
};
let LANG = localStorage.getItem('lm.lang') || 'ar';
const t = (k) => (I[LANG] && I[LANG][k]) || I.ar[k] || k;
const isAR = () => LANG === 'ar';
const pick = (ar, en) => (isAR() ? ar : en);
const roleLabel = (r) => t('role_' + r);
let ASK_MODE = 'grounded';

/* ------------------------------------------------------------------ theme */
const PORTFOLIO = 'https://mahmoud-elmeligy.awel-shoghlana.workers.dev';
function applyTheme(mode) { document.documentElement.dataset.theme = mode === 'dark' ? 'dark' : 'light'; }
function initTheme() {
  let saved = null;
  try { saved = localStorage.getItem('lm.theme'); } catch (e) {}
  const sys = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  applyTheme(saved || sys);
}
function toggleTheme() {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('lm.theme', next); } catch (e) {}
  applyTheme(next);
  render();
}

/* ------------------------------------------------------------------ state */
let ME = null;
let WS = { clients: [], cases: [], documents: [], searches: [], tasks: [] };
let ANA = null;
let META = null;

async function api(path, opts = {}) {
  const res = await fetch(path, {
    credentials: 'same-origin',
    headers: opts.body ? { 'content-type': 'application/json' } : {},
    ...opts,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  if (res.status === 401) { ME = null; throw new Error('unauthorized'); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || 'http-' + res.status), { code: data.error });
  return data;
}
async function refreshWorkspace() {
  const data = await api('/api/workspace');
  ME = data.user;
  WS = { clients: data.clients, cases: data.cases, documents: data.documents, searches: data.searches, tasks: data.tasks, ws_role: data.ws_role || null };
  return WS;
}
async function ensureMeta() {
  if (!META) META = await api('/api/meta');
  return META;
}

/* ------------------------------------------------------------------ icons */
const ICON = {
  assistant: '<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v9A1.5 1.5 0 0 1 18.5 16H9l-4 3.5V16H5.5A1.5 1.5 0 0 1 4 14.5z"/>',
  documents: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v5h5"/>',
  search: '<circle cx="11" cy="11" r="6"/><path d="M16 16l4 4"/>',
  cases: '<path d="M4 8h16v12H4z"/><path d="M9 8V5h6v3"/>',
  clients: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5"/><path d="M16 4.5a3 3 0 0 1 0 6"/>',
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
  { key: 'memos', roles: ['admin', 'lawyer', 'researcher'], group: 'workspace' },
  { key: 'cases', roles: ['admin', 'lawyer'], group: 'workspace' },
  { key: 'clients', roles: ['admin', 'lawyer'], group: 'workspace' },
  { key: 'risk', roles: ['admin', 'lawyer', 'researcher'], group: 'workspace' },
  { key: 'team', roles: ['admin', 'lawyer', 'researcher'], group: 'data' },
  { key: 'audit', roles: ['admin', 'lawyer', 'researcher'], group: 'data' },
  { key: 'analytics', roles: ['admin', 'lawyer'], group: 'data' },
  { key: 'corpus', roles: ['admin', 'lawyer', 'researcher'], group: 'data' },
  { key: 'users', roles: ['admin'], group: 'data' },
];
let ROUTE = (location.hash || '#/assistant').replace('#/', '') || 'assistant';
function go(route) { ROUTE = route; location.hash = '#/' + route; render(); }

function subtitle(route) {
  const map = {
    assistant: ['إجابات مقيّدة بالمصادر مع المادة والصفحة', 'Source-bound answers with article and page'],
    documents: ['استخراج النص، تلخيص، وكشف البنود عالية الخطورة', 'Text extraction, summary and risky-clause detection'],
    search: ['بحث في نصوص القوانين المضمّنة', 'Search across the bundled statutory texts'],
    cases: ['قضايا ومواعيد ومهام', 'Cases, dates and tasks'],
    clients: ['العملاء وبيانات التواصل', 'Clients and contact details'],
    risk: ['تقييم البنود ودرجة الخطورة وسببها', 'Clause scoring, severity and the reason'],
    analytics: ['مؤشرات محسوبة من بيانات حسابك', 'Indicators computed from your own data'],
    corpus: ['المستندات القانونية المضمّنة ومصادرها', 'Bundled legal texts and their sources'],
    users: ['الأدوار والصلاحيات', 'Roles and capabilities'],
  };
  return pick(...(map[route] || ['', '']));
}
function toast(msg) {
  let wrap = $('.toast-wrap');
  if (!wrap) { wrap = document.createElement('div'); wrap.className = 'toast-wrap'; document.body.appendChild(wrap); }
  const el = document.createElement('div'); el.className = 'toast'; el.textContent = msg; wrap.appendChild(el);
  setTimeout(() => el.remove(), 2600);
}

function renderShell(inner) {
  document.documentElement.dir = isAR() ? 'rtl' : 'ltr';
  document.documentElement.lang = LANG;
  document.title = `LegalMind AI — ${t(ROUTE)}`;
  const nav = NAV.filter((n) => n.roles.includes(ME.role));
  $('#app').className = 'app-shell';
  $('#app').innerHTML = `
    <aside class="sidebar" id="sidebar">
      <div class="brand">
        <div class="brand-mark">${icon('risk')}</div>
        <div><div class="brand-name">LegalMind AI</div><div class="brand-sub">${t('brandSub')}</div></div>
      </div>
      ${['workspace', 'data'].map((g) => `
        <div>
          <div class="nav-label">${t('nav_' + g)}</div>
          <nav class="nav">
            ${nav.filter((n) => n.group === g).map((n) => `
              <button class="nav-item ${ROUTE === n.key ? 'active' : ''}" data-nav="${n.key}">
                ${icon(n.key)}<span>${t(n.key)}</span>
                ${n.key === 'cases' ? `<span class="badge-count">${num(WS.cases.length)}</span>` : ''}
                ${n.key === 'documents' ? `<span class="badge-count">${num(WS.documents.length)}</span>` : ''}
              </button>`).join('')}
          </nav>
        </div>`).join('')}
      <div class="side-foot"><strong>LegalMind AI</strong><br>${t('not_advice')}<div class="row" style="margin-top:10px;gap:6px;flex-wrap:wrap"><button class="btn ghost sm" id="privacyBtn">${pick('الخصوصية والبيانات','Privacy & data')}</button><button class="btn ghost sm" id="deleteAccount">${pick('حذف حسابي','Delete my account')}</button></div><div class="credit">${pick('تطوير <a href="' + PORTFOLIO + '" target="_blank" rel="noopener">المهندس محمود المليجي</a>', 'Developed by <a href="' + PORTFOLIO + '" target="_blank" rel="noopener">Eng. Mahmoud Elmeligy</a>')}</div></div>
    </aside>
    <div class="main">
      <div class="top-strip">${pick('تطوير <a href="' + PORTFOLIO + '" target="_blank" rel="noopener">المهندس محمود المليجي</a>', 'Developed by <a href="' + PORTFOLIO + '" target="_blank" rel="noopener">Eng. Mahmoud Elmeligy</a>')}</div>
      <header class="topbar">
        <button class="menu-btn" id="menuBtn">${icon('menu')}</button>
        <div><h1>${t(ROUTE)}</h1><div class="sub">${subtitle(ROUTE)}</div></div>
        <div class="topbar-spacer"></div>
        <button class="theme-btn" id="themeBtn" title="${pick('الوضع الليلي', 'Dark mode')}" aria-label="${pick('تبديل الوضع الليلي', 'Toggle dark mode')}">${document.documentElement.dataset.theme === 'dark' ? '☀' : '☾'}</button>
        <div class="lang-switch">
          <button class="${isAR() ? 'on' : ''}" data-lang="ar">ع</button>
          <button class="${isAR() ? '' : 'on'}" data-lang="en">EN</button>
        </div>
        <div class="user-chip">
          <div class="avatar">${esc((ME.name || ME.email).slice(0, 1))}</div>
          <div><div class="nm">${esc(ME.name)}</div><div class="rl">${pick('صلاحية','Access')}: ${roleLabel(WS.ws_role || ME.role)}</div></div>
          <button class="btn ghost sm" id="signout">${t('signout')}</button>
        </div>
      </header>
      <div class="content" id="view">${inner}</div>
    </div>`;
  $$('[data-nav]').forEach((b) => b.addEventListener('click', () => { go(b.dataset.nav); $('#sidebar')?.classList.remove('open'); }));
  $$('[data-lang]').forEach((b) => b.addEventListener('click', () => { LANG = b.dataset.lang; localStorage.setItem('lm.lang', LANG); render(); }));
  $('#signout').addEventListener('click', async () => {
    await api('/api/auth/signout', { method: 'POST' }).catch(() => {});
    ME = null; WS = { clients: [], cases: [], documents: [], searches: [], tasks: [] }; ANA = null; render();
  });
  $('#menuBtn').addEventListener('click', () => $('#sidebar').classList.toggle('open'));
  $('#themeBtn')?.addEventListener('click', toggleTheme);
  $('#privacyBtn').addEventListener('click', showPrivacy);
  $('#deleteAccount').addEventListener('click', deleteAccount);
}

/* ------------------------------------------------------------------ privacy + account deletion */
function showPrivacy() {
  const rows = isAR() ? [
    ['أين يُقرأ الملف', 'يُفتح الملف ويُستخرج نصه داخل متصفحك، بما في ذلك OCR للصور والملفات الممسوحة. لا يُرفع الملف الأصلي إلى أي خادم.'],
    ['ما يُحفظ', 'النص المستخرج فقط، ويُحفظ في قاعدة بيانات Cloudflare D1 المرتبطة بحسابك حتى تستطيع فتح المستند لاحقًا.'],
    ['ما يُرسل إلى النموذج', 'عند التحليل أو السؤال يُرسل نص المستند أو سؤالك إلى Cloudflare Workers AI لتوليد الملخص والإجابة.'],
    ['سياسة المزوّد', 'تذكر Cloudflare أن المحتوى المرسل إلى Workers AI لا يُستخدم لتدريب النماذج، ولا تحتفظ بالمدخلات أو المخرجات بعد تنفيذ الطلب.'],
    ['لا تتبّع', 'لا توجد أدوات تحليلات أو تتبّع خارجية في هذا الموقع.'],
    ['الحذف', 'يمكنك حذف أي مستند، أو حذف حسابك بالكامل، فتُمحى صفوفك من قاعدة البيانات.'],
  ] : [
    ['Where the file is read', 'Your file is opened and its text extracted inside your browser, including OCR for images and scans. The original file is never uploaded to a server.'],
    ['What is stored', 'Only the extracted text, in the Cloudflare D1 database tied to your account, so you can reopen the document later.'],
    ['What goes to the model', 'For an analysis or a question, the document text or your question is sent to Cloudflare Workers AI to produce the summary or answer.'],
    ['Provider policy', 'Cloudflare states that content sent to Workers AI is not used to train models, and that inputs and outputs are not retained after the request completes.'],
    ['No tracking', 'There are no third-party analytics or tracking scripts on this site.'],
    ['Deletion', 'You can delete any document, or your whole account, and your rows are removed from the database.'],
  ];
  const el = document.createElement('div');
  el.className = 'modal-back';
  el.innerHTML = `<div class="card card-pad stack" style="max-width:640px;margin:auto">
    <div class="row"><h2 style="font-size:16px">${pick('الخصوصية والبيانات', 'Privacy & data')}</h2><span class="spacer"></span><button class="btn ghost sm" id="closePriv">x</button></div>
    ${rows.map(([h, b]) => `<div><div class="eyebrow">${esc(h)}</div><div class="small" style="margin-top:3px">${esc(b)}</div></div>`).join('')}
    <div class="row" style="gap:8px"><button class="btn sm" id="openDataPage">${pick('صفحة كاملة عن معالجة البيانات', 'Full data-handling page')}</button></div>
    <div class="tiny muted">Workers AI data usage: developers.cloudflare.com/workers-ai/platform/data-usage/</div>
  </div>`;
  document.body.appendChild(el);
  el.addEventListener('click', (e) => { if (e.target === el || e.target.id === 'closePriv') el.remove(); });
  el.querySelector('#openDataPage').addEventListener('click', () => { el.remove(); location.hash = '#/privacy'; render(); });
}

async function deleteAccount() {
  if (!confirm(pick('سيُحذف حسابك وكل عملائه وقضاياه ومستنداته نهائيًا. هل تريد المتابعة؟',
                    'This permanently deletes your account, its clients, cases and documents. Continue?'))) return;
  try {
    await api('/api/me', { method: 'DELETE' });
    ME = null; WS = { clients: [], cases: [], documents: [], searches: [], tasks: [] }; ANA = null;
    toast(pick('تم حذف الحساب', 'Account deleted'));
    render();
  } catch (e) {
    toast(pick('تعذر حذف الحساب: ', 'Could not delete the account: ') + e.message);
  }
}

/* ------------------------------------------------------------------ auth screen */
let AUTH_MODE = 'signin';
function renderAuth() {
  document.documentElement.dir = isAR() ? 'rtl' : 'ltr';
  document.documentElement.lang = LANG;
  const su = AUTH_MODE === 'signup';
  $('#app').className = 'auth-root';
  $('#app').innerHTML = `
    <div class="top-strip">${pick('تطوير <a href="' + PORTFOLIO + '" target="_blank" rel="noopener">المهندس محمود المليجي</a>', 'Developed by <a href="' + PORTFOLIO + '" target="_blank" rel="noopener">Eng. Mahmoud Elmeligy</a>')}</div>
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
            <div class="eyebrow">LegalMind AI</div>
            <h2 style="font-size:20px;margin-top:6px">${su ? t('signup_title') : t('signin_title')}</h2>
            <p class="small muted" style="margin-top:6px">${su ? t('signup_lead') : t('signin_lead')}</p>
          </div>
          <div class="stack" style="gap:10px">
            ${su ? `<div class="field"><label>${t('name')}</label><input class="input" id="aName" autocomplete="name"></div>` : ''}
            <div class="field"><label>${t('email')}</label><input class="input" id="aEmail" type="email" autocomplete="email" dir="ltr"></div>
            <div class="field"><label>${t('password')}</label><input class="input" id="aPass" type="password" autocomplete="${su ? 'new-password' : 'current-password'}" dir="ltr"></div>
          </div>
          <button class="btn primary" id="aGo" style="justify-content:center">${su ? t('signup_btn') : t('signin_btn')}</button>
          <button class="btn ghost" id="aSwitch" style="justify-content:center">${su ? t('to_signin') : t('to_signup')}</button>
          <div class="tiny muted" style="text-align:center">${t('passwords_note')}</div>
          <div class="tiny muted" style="text-align:center">${t('not_advice')}</div>
          <div class="auth-credit">${pick('تطوير <a href="' + PORTFOLIO + '" target="_blank" rel="noopener">المهندس محمود المليجي</a>', 'Developed by <a href="' + PORTFOLIO + '" target="_blank" rel="noopener">Eng. Mahmoud Elmeligy</a>')}</div>
        </div>
      </section>
    </div>`;
  $$('[data-lang]').forEach((b) => b.addEventListener('click', () => { LANG = b.dataset.lang; localStorage.setItem('lm.lang', LANG); renderAuth(); }));
  $('#aSwitch').addEventListener('click', () => { AUTH_MODE = su ? 'signin' : 'signup'; renderAuth(); });
  const submit = async () => {
    const email = $('#aEmail').value.trim();
    const password = $('#aPass').value;
    const name = su ? $('#aName').value.trim() : '';
    $('#aGo').disabled = true;
    try {
      const data = await api(su ? '/api/auth/signup' : '/api/auth/signin', { method: 'POST', body: su ? { email, password, name } : { email, password } });
      ME = data.user;
      await refreshWorkspace();
      ROUTE = NAV.find((n) => n.roles.includes(ME.role))?.key || 'assistant';
      render();
    } catch (e) {
      const map = { 'invalid-email': 'err_invalid_email', 'weak-password': 'err_weak', 'email-taken': 'err_taken', 'bad-credentials': 'err_creds', 'missing-name': 'err_missing_name', 'account-disabled': 'err_disabled' };
      toast(t(map[e.code] || 'err_generic'));
      $('#aGo').disabled = false;
    }
  };
  $('#aGo').addEventListener('click', submit);
  $$('#aPass,#aEmail,#aName').forEach((el) => el && el.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); }));
}

/* ------------------------------------------------------------------ assistant */
const SUGGESTIONS = [
  ['ما مدة الإخطار اللازمة لإنهاء عقد العمل غير محدد المدة؟', 'What notice period applies to end an indefinite employment contract?'],
  ['ما عقوبة الغش في المعاملات التجارية؟', 'What is the penalty for fraud in commercial dealings?'],
  ['هل يجوز للمالك زيادة الأجرة سنويًا؟', 'May a landlord increase the rent every year?'],
  ['ما حقوق العامل في الإجازة السنوية؟', 'What are the worker’s annual leave rights?'],
];
async function renderAssistant() {
  renderShell(`
    <div class="stack">
      <div class="card">
        <div class="card-head">
          <div><div class="eyebrow">LegalMind</div><h2 style="margin-top:4px">${pick('اسأل سؤالك', 'Ask your question')}</h2></div>
          <div class="hint">${ASK_MODE === 'open' ? t('hint_open') : t('hint_grounded')}</div>
        </div>
        <div class="card-pad stack">
          <div class="seg" id="askMode">
            <button data-mode="grounded" class="${ASK_MODE === 'grounded' ? 'on' : ''}">${t('seg_grounded')}</button>
            <button data-mode="open" class="${ASK_MODE === 'open' ? 'on' : ''}">${t('seg_open')}</button>
          </div>
          <div class="ask-box">
            <textarea class="textarea" id="q" placeholder="${t('ask_ph')}"></textarea>
            <button class="btn primary" id="askBtn" style="min-height:74px">${t('ask_btn')}</button>
          </div>
          <div class="sugg">${SUGGESTIONS.map((s, i) => `<button data-sugg="${i}">${esc(pick(s[0], s[1]))}</button>`).join('')}</div>
          <div class="mode-note"><span>ⓘ</span><div>${ASK_MODE === 'open'
            ? pick('إجابة عامة من معرفة النموذج، بلا مصادر وبلا أرقام مواد. للاستشهاد استخدم الوضع المستند إلى النصوص.', 'A general answer from the model, with no sources and no article numbers. For citations use the grounded mode.')
            : pick('الإجابات تُولَّد من نموذج لغوي على Cloudflare، مقيّد بالمواد المسترجعة من المجموعة: كل جملة تحمل رقم مصدرها. عند تعذر النموذج تُعرض إجابة مستخرجة من النص مباشرة.', 'Answers are produced by a language model on Cloudflare, restricted to provisions retrieved from the corpus: every sentence carries its source number. If the model is unavailable, the answer is extracted straight from the source text.')}</div></div>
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
      const res = await api('/api/ask', { method: 'POST', body: { question: q, lang: LANG, mode: ASK_MODE } });
      renderAnswer(res);
    } catch (e) {
      $('#answerArea').innerHTML = `<div class="card card-pad"><p class="muted">${pick('تعذر الوصول إلى الخدمة. جرّب مرة أخرى.', 'Could not reach the service. Try again.')}</p></div>`;
    }
  };
  $$('[data-sugg]').forEach((b) => b.addEventListener('click', () => { const s = SUGGESTIONS[+b.dataset.sugg]; ask(pick(s[0], s[1])); }));
  $('#askMode').addEventListener('click', (e) => {
    const b = e.target.closest('[data-mode]');
    if (!b) return;
    ASK_MODE = b.dataset.mode;
    const keep = $('#q').value;
    renderAssistant().then(() => { const q = $('#q'); if (q) q.value = keep; });
  });
  $('#askBtn').addEventListener('click', () => ask());
  $('#q').addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) ask(); });
}
function answerHtml(answer) {
  return esc(answer).replace(/\[(\d+)\]/g, '<span class="cite">$1</span>')
    .split('\n').filter(Boolean).map((p) => `<p style="margin-bottom:10px">${p}</p>`).join('');
}
function renderAnswer(res) {
  const badge = res.mode === 'open' ? `<span class="chip ext">${t('mode_open')}</span>`
    : res.mode === 'ai' ? `<span class="chip ai">${t('mode_ai')}</span>`
    : res.mode === 'extractive' ? `<span class="chip ext">${t('mode_ext')}</span>` : `<span class="chip high">${t('mode_none')}</span>`;
  const cites = res.citations || [];
  $('#answerArea').innerHTML = `
    <div class="stack">
      <div class="card">
        <div class="card-head"><h2>${t('answer_label')}</h2><div class="hint">${badge}</div></div>
        <div class="card-pad stack">
          <div class="answer">${answerHtml(res.answer || '')}</div>
          ${res.mode === 'no-source' ? `<div class="mode-note"><span>ⓘ</span><div>${t('no_source_note')}</div></div>` : ''}
          ${res.mode === 'open' ? `<div class="mode-note"><span>ⓘ</span><div>${t('open_note')}</div></div>` : ''}
          <div class="row tiny muted">
            ${res.model ? `<span>${t('model_label')}: <span class="mono">${esc(res.model)}</span></span>` : ''}
            ${res.retrieved ? `<span>· ${num(res.retrieved)} ${t('retrieved')}</span>` : ''}
            <span class="spacer"></span><button class="btn sm" id="askAgain">${t('ask_again')}</button>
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
async function renderSearch() {
  const meta = await ensureMeta();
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
    $('#sres').innerHTML = `<div class="card card-pad stack"><div class="skel" style="width:40%"></div><div class="skel" style="width:85%"></div></div>`;
    const params = new URLSearchParams({ q: SEARCH_STATE.q, category: SEARCH_STATE.category, doc: SEARCH_STATE.doc, limit: String(SEARCH_STATE.limit), offset: String(SEARCH_STATE.offset) });
    const res = await api('/api/search?' + params.toString());
    api('/api/searches', { method: 'POST', body: { q: SEARCH_STATE.q, results: res.total } }).catch(() => {});
    if (!res.results.length) { $('#sres').innerHTML = `<div class="card"><div class="empty">${t('no_results')}</div></div>`; return; }
    $('#sres').innerHTML = `
      <div class="card">
        <div class="card-head"><h2>${num(res.total)} ${t('results')}</h2><div class="hint">${esc(SEARCH_STATE.q)}</div></div>
        <table class="tbl">
          <thead><tr><th style="width:38%">${t('citation')}</th><th>${pick('النص', 'Text')}</th><th style="width:90px">${t('page')}</th></tr></thead>
          <tbody>${res.results.map((r) => `
            <tr>
              <td>
                <div style="font-weight:600;font-size:13px">${esc(pick(r.title_ar, r.title_en))}</div>
                <div class="tiny muted">${esc(pick(r.ref_ar, r.ref_en))}</div>
                <div class="row" style="margin-top:5px;gap:5px"><span class="chip">${t('article')} ${num(r.article)}</span>
                  <a class="tiny" href="${esc(r.source_url)}" target="_blank" rel="noopener">↗</a></div>
              </td>
              <td><div class="legal-quote" style="font-size:15px">${esc(r.text.length > 300 ? r.text.slice(0, 300) + '…' : r.text)}</div></td>
              <td class="mono tiny">${num(r.page)}</td>
            </tr>`).join('')}</tbody>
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

/* ------------------------------------------------------------------ extraction (PDF / DOCX / images / OCR) */
async function extractPdfText(file) {
  const pdfjs = await import('/vendor/pdf.min.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = '/vendor/pdf.worker.min.mjs';
  const buf = await file.arrayBuffer();
  const doc = await pdfjs.getDocument({ data: buf }).promise;
  const pages = [];
  for (let p = 1; p <= Math.min(doc.numPages, 60); p++) {
    const page = await doc.getPage(p);
    const tc = await page.getTextContent();
    pages.push({ n: p, text: tc.items.map((i) => i.str).join(' ').trim(), page });
  }
  return { pages, doc };
}
async function extractDocxText(file) {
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
        data = new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(ds)).arrayBuffer());
      }
      const xml = new TextDecoder().decode(data);
      return xml.replace(/<w:p[ >]/g, '\n<w:p ').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\n{3,}/g, '\n\n').trim();
    }
    ptr += 46 + nameLen + extraLen + cmtLen;
  }
  throw new Error('no document.xml');
}

/* tesseract.js, served from this origin so no third-party request is made at OCR time */
let OCR_WORKER = null;
async function ocrWorker() {
  if (OCR_WORKER) return OCR_WORKER;
  const mod = await import('/vendor/tesseract/tesseract.esm.min.js');
  // the vendored bundle is a CommonJS build wrapped by the bundler: the API sits on `default`
  const T = typeof mod.createWorker === 'function' ? mod : (mod.default || {});
  if (typeof T.createWorker !== 'function') throw new Error('tesseract worker unavailable');
  OCR_WORKER = await T.createWorker(['ara', 'eng'], 1, {
    workerPath: '/vendor/tesseract/worker.min.js',
    corePath: '/vendor/tesseract/core',
    langPath: '/vendor/tesseract/lang',
    logger: () => {},
  });
  return OCR_WORKER;
}
async function ocrCanvas(canvas, onProgress) {
  const worker = await ocrWorker();
  const { data } = await worker.recognize(canvas);
  if (onProgress) onProgress();
  return (data && data.text ? data.text : '').replace(/[ \t]+/g, ' ').trim();
}
async function renderPdfPageToCanvas(page, scale = 2) {
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement('canvas');
  canvas.width = Math.min(2200, Math.floor(viewport.width));
  canvas.height = Math.floor(viewport.height * (canvas.width / viewport.width));
  const ctx = canvas.getContext('2d');
  await page.render({ canvasContext: ctx, viewport: page.getViewport({ scale: canvas.width / viewport.width }) }).promise;
  return canvas;
}

async function extractDocument(file, onStatus) {
  const name = (file.name || '').toLowerCase();
  if (name.endsWith('.pdf')) {
    const { pages, doc } = await extractPdfText(file);
    const text = pages.map((p) => p.text).join('\n\n');
    if (text.replace(/\s/g, '').length > 60) return { text, ocr: false, pages: pages.length };
    // no text layer: OCR every page (bounded)
    const limit = Math.min(pages.length, 12);
    const out = [];
    for (let i = 0; i < limit; i++) {
      if (onStatus) onStatus(i + 1, limit);
      const canvas = await renderPdfPageToCanvas(pages[i].page, 2);
      out.push(await ocrCanvas(canvas));
    }
    return { text: out.join('\n\n'), ocr: true, pages: pages.length };
  }
  if (name.endsWith('.docx')) return { text: await extractDocxText(file), ocr: false };
  if (/\.(png|jpe?g|webp|bmp|tiff?)$/.test(name)) {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = url; });
      const canvas = document.createElement('canvas');
      const scale = Math.min(2, 2400 / Math.max(img.width, img.height));
      canvas.width = img.width * scale; canvas.height = img.height * scale;
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      if (onStatus) onStatus(1, 1);
      return { text: await ocrCanvas(canvas), ocr: true, pages: 1 };
    } finally { URL.revokeObjectURL(url); }
  }
  return { text: await file.text(), ocr: false };
}

/* ------------------------------------------------------------------ analysis render */
function riskCardHtml(f) {
  return `
    <div class="risk-card ${f.severity}">
      <div class="row">
        <span class="chip ${f.severity}">${t('risk_' + f.severity)}</span>
        <h4>${esc(f.title)}</h4>
        <span class="spacer"></span>
        ${f.clause_index ? `<span class="tiny muted">${t('clause_n')} ${num(f.clause_index)}</span>` : ''}
      </div>
      <div class="why">${esc(f.reason)}</div>
      ${f.clause_text ? `<div class="legal-quote" style="margin-top:8px;font-size:14.5px;border-inline-start:2px solid var(--line-2);padding-inline-start:10px">${esc(f.clause_text.slice(0, 260))}${f.clause_text.length > 260 ? '…' : ''}</div>` : ''}
      ${f.questions && f.questions.length ? `<div class="tiny muted" style="margin-top:9px">${t('questions_for_lawyer')}</div><ul>${f.questions.map((q) => `<li>${esc(q)}</li>`).join('')}</ul>` : ''}
    </div>`;
}
function daysUntil(iso) {
  const d = new Date(iso + 'T00:00:00');
  if (Number.isNaN(d.getTime())) return '';
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const n = Math.round((d - today) / 86400000);
  if (n === 0) return pick('اليوم', 'today');
  if (n > 0) return pick('بعد ' + num(n) + ' يومًا', 'in ' + n + ' days');
  return pick('فات منذ ' + num(Math.abs(n)) + ' يومًا', Math.abs(n) + ' days ago');
}
function wireDeadlinesPanel(analysis) {
  const card = document.getElementById('deadlinesCard');
  if (!card) return;
  const stats = typeof analysis.stats === 'string' ? JSON.parse(analysis.stats || '{}') : (analysis.stats || {});
  const rows = (stats.deadlines && stats.deadlines.rows) || [];
  rows.forEach((d, i) => {
    const sel = document.getElementById('dlCase' + i);
    if (!sel) return;
    sel.addEventListener('change', async (e) => {
      const caseId = e.target.value;
      if (!caseId) return;
      const title = pick('موعد: ', 'Deadline: ') + d.date + (d.kind === 'inference' ? pick(' (استنتاج من مهلة الإخطار)', ' (inferred from the notice period)') : '');
      await api('/api/cases/' + caseId + '/tasks', { method: 'POST', body: { title: title.slice(0, 180), due_at: d.date } }).catch(() => {});
      await refreshWorkspace();
      toast(pick('أُضيف إلى مواعيد القضية', 'Added to the case deadlines'));
    });
  });
}

const DIFF_LABEL = { same: ['مطابق', 'same', 'chip low'], changed: ['متغير', 'changed', 'chip medium'], added: ['مضاف', 'added', 'chip'], removed: ['محذوف', 'removed', 'chip high'] };
function diffHtml(d) {
  if (!d || !d.rows) return '';
  const word = (w, sign, cls) => `<span class="chip ${cls}" style="font-family:var(--mono)">${sign}${esc(w)}</span>`;
  const row = (r) => {
    const [ar, en, cls] = DIFF_LABEL[r.status] || ['', '', 'chip'];
    const nums = [r.clause_index ? `${r.label ? pick('البند', 'clause') + ' ' + esc(r.label) : pick('بند', 'clause') + ' ' + num(r.clause_index)}` : '', r.other_clause_index ? `${r.other_label ? pick('البند', 'clause') + ' ' + esc(r.other_label) : pick('بند', 'clause') + ' ' + num(r.other_clause_index)}` : ''].filter(Boolean).join(' ← ');
    return `<div class="field-row">
      <div class="row" style="gap:8px;align-items:center;flex-wrap:wrap">
        <span class="${cls}">${pick(ar, en)}</span>
        ${nums ? `<span class="chip">${nums}</span>` : ''}
      </div>
      ${r.status === 'same' ? '' : `<div class="tiny muted" style="margin-top:6px">${pick('هذا المستند: ', 'This document: ')}${esc(r.text || '—')}</div>
      <div class="cmp-box">${pick('النسخة الأخرى: ', 'The other version: ')}${esc(r.other_text || '—')}</div>`}
      ${(r.removed && r.removed.length) ? `<div class="row" style="gap:6px;flex-wrap:wrap;margin-top:6px">${r.removed.map((w) => word(w, '−', 'high')).join('')}</div>` : ''}
      ${(r.added && r.added.length) ? `<div class="row" style="gap:6px;flex-wrap:wrap;margin-top:4px">${r.added.map((w) => word(w, '+', 'low')).join('')}</div>` : ''}
    </div>`;
  };
  return `<div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:8px">
      <span class="chip low">${pick('مطابق', 'same')} ${num(d.counts.same)}</span>
      <span class="chip medium">${pick('متغير', 'changed')} ${num(d.counts.changed)}</span>
      <span class="chip">${pick('مضاف', 'added')} ${num(d.counts.added)}</span>
      <span class="chip high">${pick('محذوف', 'removed')} ${num(d.counts.removed)}</span>
    </div>
    ${d.rows.map(row).join('')}
    <div class="tiny muted" style="margin-top:10px">${esc(pick(d.note_ar, d.note_en))}</div>`;
}
function wireDiffPanel(analysis) {
  const card = document.getElementById('diffCard');
  if (!card) return;
  const out = document.getElementById('diffOut');
  const stats = typeof analysis.stats === 'string' ? JSON.parse(analysis.stats || '{}') : (analysis.stats || {});
  if (stats.diff && out) out.innerHTML = diffHtml(stats.diff);
  const btn = document.getElementById('runDiff');
  const picker = document.getElementById('diffPick');
  if (!btn || !picker) return;
  btn.addEventListener('click', async () => {
    if (!picker.value) { toast(pick('اختر النسخة الأخرى أولًا', 'Choose the other version first')); return; }
    btn.disabled = true;
    out.innerHTML = `<div class="tiny muted">${pick('جارٍ المقارنة…', 'Comparing…')}</div>`;
    try {
      const r = await api('/api/documents/' + analysis.document_id + '/diff', { method: 'POST', body: { other_id: picker.value } });
      out.innerHTML = diffHtml(r.diff);
    } catch (e) {
      out.innerHTML = `<div class="tiny muted">${pick('تعذرت المقارنة.', 'Could not compare.')}</div>`;
    }
    btn.disabled = false;
  });
}

const CMP_LABEL = { present: ['موجود', 'present', 'chip low'], altered: ['مختلف', 'different', 'chip medium'], missing: ['غير موجود', 'missing', 'chip high'] };
function compareHtml(cmp) {
  if (!cmp || !cmp.rows) return '';
  const row = (r) => {
    const [ar, en, cls] = CMP_LABEL[r.status] || ['', '', 'chip'];
    return `<div class="field-row">
      <div class="row" style="gap:8px;align-items:center;flex-wrap:wrap">
        <span class="${cls}">${pick(ar, en)}</span>
        <strong style="font-size:14px">${esc(pick(r.heading, r.heading_en || r.heading))}</strong>
        ${r.clause_index ? `<span class="chip">${t('clause_link')} ${num(r.clause_index)}</span>` : ''}
      </div>
      ${r.clause_text ? `<div class="tiny muted" style="margin-top:6px">${pick('في مستندك: ', 'In your document: ')}${esc(r.clause_text)}</div>` : ''}
      ${r.status !== 'present' ? `<div class="cmp-box">${pick('في النموذج: ', 'In the template: ')}${esc(r.template_text)}</div>` : ''}
    </div>`;
  };
  const extra = (cmp.extra || []).map((e) => `<div class="field-row"><div class="row" style="gap:8px;align-items:center"><span class="chip">${pick('بند إضافي', 'extra')}</span><span class="chip">${t('clause_link')} ${num(e.clause_index)}</span></div><div class="tiny muted" style="margin-top:6px">${esc(e.clause_text)}</div></div>`).join('');
  return `<div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:8px">
      <span class="chip low">${pick('موجود', 'present')} ${num(cmp.counts.present)}</span>
      <span class="chip medium">${pick('مختلف', 'different')} ${num(cmp.counts.altered)}</span>
      <span class="chip high">${pick('غير موجود', 'missing')} ${num(cmp.counts.missing)}</span>
      <span class="chip">${pick('إضافي', 'extra')} ${num(cmp.counts.extra)}</span>
    </div>
    ${cmp.rows.map(row).join('')}
    ${extra ? `<div class="eyebrow" style="margin-top:12px">${pick('بنود في مستندك ليست في النموذج', 'Clauses in your document but not in the template')}</div>${extra}` : ''}
    <div class="tiny muted" style="margin-top:10px">${esc(pick(cmp.note_ar, cmp.note_en))}</div>`;
}
function wireComparePanel(analysis) {
  const card = document.getElementById('compareCard');
  if (!card) return;
  const out = document.getElementById('compareOut');
  const stats = typeof analysis.stats === 'string' ? JSON.parse(analysis.stats || '{}') : (analysis.stats || {});
  if (stats.compare && out) out.innerHTML = compareHtml(stats.compare);
  const btn = document.getElementById('runCompare');
  const picker = document.getElementById('tplPick');
  if (!btn || !picker) return;
  btn.addEventListener('click', async () => {
    if (!picker.value) { toast(pick('اختر نموذجًا أولًا', 'Choose a template first')); return; }
    btn.disabled = true;
    out.innerHTML = `<div class="tiny muted">${pick('جارٍ المقارنة…', 'Comparing…')}</div>`;
    try {
      const r = await api('/api/documents/' + analysis.document_id + '/compare', { method: 'POST', body: { template_id: picker.value } });
      out.innerHTML = compareHtml(r.compare);
    } catch (e) {
      out.innerHTML = `<div class="tiny muted">${pick('تعذرت المقارنة.', 'Could not compare.')}</div>`;
    }
    btn.disabled = false;
  });
}

const BASIS_AR = {
  'party named in the clause': 'الطرف المذكور في البند',
  'clause states a term or duration': 'البند يحدد مدة أو أجلاً',
  'money figure in the clause': 'مبلغ مالي ورد في البند',
  'clause describes renewal': 'البند يصف التجديد',
  'clause names the governing law or forum': 'البند يحدد القانون الواجب التطبيق أو المحكمة المختصة',
  'date written in the clause': 'تاريخ مكتوب في البند',
  'clause mentions a notice requirement': 'البند يشير إلى شرط إخطار',
};
function basisText(basis) {
  if (!basis) return '';
  return pick(BASIS_AR[basis] || basis, basis);
}

function wireFieldsPanel(analysis) {
  const card = document.getElementById('fieldsCard');
  if (!card) return;
  const stats = typeof analysis.stats === 'string' ? JSON.parse(analysis.stats || '{}') : (analysis.stats || {});
  const fields = stats.fields || [];
  const docId = analysis.document_id;
  card.querySelectorAll('[data-clause]').forEach((b) => b.addEventListener('click', () => {
    const t2 = card.querySelector('[data-clause-text="' + b.dataset.clause + '"]');
    if (t2) t2.hidden = !t2.hidden;
  }));
  const save = document.getElementById('saveFields');
  if (save) save.addEventListener('click', async () => {
    const next = fields.map((f, i) => Object.assign({}, f, { value: (card.querySelector('[data-field-input="' + i + '"]') || {}).value || f.value }));
    await api('/api/documents/' + docId + '/fields', { method: 'PATCH', body: { fields: next } }).catch(() => {});
    toast(t('fields_saved'));
  });
  const picker = document.getElementById('fieldCase');
  if (picker) picker.addEventListener('change', async (e) => {
    const caseId = e.target.value;
    if (!caseId) return;
    const next = fields.map((f, i) => Object.assign({}, f, { value: (card.querySelector('[data-field-input="' + i + '"]') || {}).value || f.value }));
    const c = WS.cases.find((x) => x.id === caseId) || {};
    const block = next.map((f) => '- ' + (t('field_' + f.field) || f.field) + ': ' + f.value + (f.clause_index ? ' (' + t('clause_link') + ' ' + num(f.clause_index) + ')' : '')).join('\n');
    const stamp = pick('الحقول المستخرجة من مستند:', 'Fields extracted from a document:');
    const notes = ((c.notes || '') + '\n\n' + stamp + '\n' + block).trim().slice(0, 3900);
    await api('/api/cases/' + caseId, { method: 'PATCH', body: { notes } }).catch(() => {});
    await refreshWorkspace();
    toast(t('added_to_case'));
  });
}

function analysisHtml(analysis, findings, name) {
  const c = { high: analysis.high || 0, medium: analysis.medium || 0, low: analysis.low || 0 };
  const total = c.high + c.medium + c.low || 1;
  const ents = typeof analysis.entities === 'string' ? JSON.parse(analysis.entities || '{}') : (analysis.entities || {});
  const stats = typeof analysis.stats === 'string' ? JSON.parse(analysis.stats || '{}') : (analysis.stats || {});
  const row = (label, arr) => (arr && arr.length ? `<div class="row" style="gap:6px;margin-bottom:6px"><span class="tiny muted" style="min-width:74px">${label}</span><div class="tag-list">${arr.map((x) => `<span class="chip">${esc(x)}</span>`).join('')}</div></div>` : '');
  return `
    <div class="stack">
      <div class="grid g4">
        <div class="card kpi"><div class="v">${num(analysis.clauses)}</div><div class="l">${t('clauses')}</div></div>
        <div class="card kpi"><div class="v">${num(stats.words || 0)}</div><div class="l">${t('words')}</div></div>
        <div class="card kpi"><div class="v" style="color:var(--danger)">${num(c.high)}</div><div class="l">${t('risk_high')}</div></div>
        <div class="card kpi"><div class="v" style="color:var(--warn)">${num(c.medium + c.low)}</div><div class="l">${pick('متوسطة ومنخفضة', 'Medium & low')}</div></div>
      </div>
      <div class="card">
        <div class="card-head"><h2>${t('summary')}</h2>
          <div class="hint">${analysis.summary_mode === 'ai' ? `<span class="chip ai">${pick('ملخص بنموذج لغوي', 'Model summary')}</span>` : `<span class="chip ext">${t('mode_ext')}</span>`}</div></div>
        <div class="card-pad">
          <p class="answer">${esc(analysis.summary || '')}</p>
          <div class="row tiny muted" style="margin-top:12px"><span>${esc(name || '')}</span><span>·</span>
            <span>${num(stats.chars || 0)} ${t('chars')}</span><span>·</span>
            <span>${pick('زمن التحليل', 'analysis time')} ${num(stats.ms || 0)} ms</span></div>
        </div>
      </div>
      ${(stats.fields && stats.fields.length) ? `
      <div class="card" id="fieldsCard">
        <div class="card-head"><h2>${t('fields_title')}</h2><div class="hint">${t('fields_hint')}</div></div>
        <div class="card-pad stack" style="gap:10px">
          ${stats.fields.map((f, i) => `
            <div class="field-row" data-idx="${i}">
              <div class="row" style="gap:8px;align-items:center">
                <span class="chip">${t('field_' + f.field) || esc(f.field)}</span>
                <input class="input" style="flex:1" value="${esc(f.value)}" data-field-input="${i}">
                ${f.clause_index ? `<button class="btn ghost sm" data-clause="${i}">${t('clause_link')} ${num(f.clause_index)}</button>` : ''}
              </div>
              ${f.clause_text ? `<div class="legal-quote" hidden data-clause-text="${i}" style="font-size:13px;margin-top:6px">${esc(f.clause_text)}</div>` : ''}
              <div class="tiny muted" style="margin-top:4px">${esc(basisText(f.basis))}</div>
            </div>`).join('')}
          <div class="row" style="gap:8px;flex-wrap:wrap">
            <button class="btn primary sm" id="saveFields">${t('save_fields')}</button>
            ${WS.cases.length ? `<select class="select" id="fieldCase" style="width:auto"><option value="">${t('add_to_case')}</option>${WS.cases.map((c) => `<option value="${c.id}">${esc(c.title)}</option>`).join('')}</select>` : ''}
          </div>
        </div>
      </div>` : ''}
      <div class="card" id="compareCard">
        <div class="card-head"><h2>${pick('مقارنة بنموذج عقد', 'Compare with a template')}</h2>
          <div class="hint">${pick('اختر نموذجًا لمعرفة البنود الغائبة أو المختلفة في مستندك.', 'Pick a template to see which clauses are missing or different in your document.')}</div></div>
        <div class="card-pad stack" style="gap:12px">
          <div class="row" style="gap:8px;flex-wrap:wrap">
            <select class="select" id="tplPick" style="width:auto"><option value="">${pick('اختر نموذجًا', 'Choose a template')}</option>${((META && META.templates) || []).map((tp) => `<option value="${tp.id}">${esc(pick(tp.title_ar, tp.title_en))}</option>`).join('')}</select>
            <button class="btn primary sm" id="runCompare">${pick('قارن', 'Compare')}</button>
          </div>
          <div id="compareOut"></div>
        </div>
      </div>
      <div class="card">
        <div class="card-head"><h2>${t('flags')}</h2><div class="hint">${num(c.high + c.medium + c.low)} ${pick('ملاحظة', 'findings')}</div></div>
        <div class="card-pad stack" style="gap:10px">
          <div class="bar"><span style="width:${(c.high / total) * 100}%;background:var(--danger)"></span><span style="width:${(c.medium / total) * 100}%;background:var(--warn)"></span><span style="width:${(c.low / total) * 100}%;background:var(--ok)"></span></div>
          ${(findings || []).map(riskCardHtml).join('') || `<div class="empty">${pick('لا ملاحظات مطابقة.', 'No findings.')}</div>`}
        </div>
      </div>
      <div class="card">
        <div class="card-head"><h2>${t('entities')}</h2></div>
        <div class="card-pad">
          ${row(t('parties'), ents.parties)}${row(t('dates'), ents.dates)}${row(t('amounts'), ents.amounts)}
          ${row(t('percents'), ents.percents)}${row(t('ids'), ents.national_ids)}${row(t('emails'), ents.emails)}${row(t('phones'), ents.phones)}
          ${!(ents.parties || []).length && !(ents.dates || []).length && !(ents.amounts || []).length ? `<div class="tiny muted">${pick('لم يتم العثور على بيانات قابلة للاستخراج.', 'No extractable data found.')}</div>` : ''}
        </div>
      </div>
      <div class="card" id="diffCard">
        <div class="card-head"><h2>${pick('مقارنة بنسخة أخرى', 'Compare with another version')}</h2>
          <div class="hint">${pick('اختر مستندًا آخر من حسابك لمعرفة ما تغير بين النسختين.', 'Pick another document in your account to see what changed between the two versions.')}</div></div>
        <div class="card-pad stack" style="gap:12px">
          <div class="row" style="gap:8px;flex-wrap:wrap">
            <select class="select" id="diffPick" style="width:auto"><option value="">${pick('اختر النسخة الأخرى', 'Choose the other version')}</option>${((WS && WS.documents) || []).filter((d) => d.id !== analysis.document_id).map((d) => `<option value="${d.id}">${esc(d.name)}</option>`).join('')}</select>
            <button class="btn primary sm" id="runDiff">${pick('قارن النسختين', 'Compare versions')}</button>
          </div>
          <div id="diffOut"></div>
        </div>
      </div>
      <div class="card" id="deadlinesCard">
        <div class="card-head"><h2>${pick('المواعيد والتنبيهات', 'Deadlines and alerts')}</h2>
          <div class="hint">${pick('مواعيد مأخوذة من نص المستند، والاستنتاج منها معلَّم بوضوح.', 'Dates taken from the document text; anything inferred is marked as such.')}</div></div>
        <div class="card-pad stack" style="gap:10px">
          ${(stats.deadlines && stats.deadlines.rows && stats.deadlines.rows.length) ? `
            ${stats.deadlines.rows.map((d, i2) => `
              <div class="field-row">
                <div class="row" style="gap:8px;align-items:center;flex-wrap:wrap">
                  <span class="chip ${d.kind === 'inference' ? 'medium' : 'low'}">${d.kind === 'inference' ? pick('استنتاج', 'inferred') : pick('من المستند', 'from the document')}</span>
                  <strong style="font-size:15px;font-family:var(--mono)">${esc(d.date)}</strong>
                  <span class="chip">${esc(String(daysUntil(d.date)))}</span>
                  ${d.clause_index ? `<span class="chip">${pick('بند', 'clause')} ${num(d.clause_index)}</span>` : ''}
                  ${WS.cases.length ? `<select class="select" id="dlCase${i2}" style="width:auto"><option value="">${pick('أضف إلى مواعيد قضية', 'Add to a case deadline')}</option>${WS.cases.map((c) => `<option value="${c.id}">${esc(c.title)}</option>`).join('')}</select>` : ''}
                </div>
                <div class="tiny muted" style="margin-top:6px">${esc(pick(d.label_ar, d.label_en))} · ${esc(d.clause_text)}</div>
              </div>`).join('')}
            <div class="tiny muted">${esc(pick(stats.deadlines.note_ar, stats.deadlines.note_en))}</div>` : `<div class="tiny muted">${pick('لم نجد تاريخًا مكتوبًا صراحة في هذا المستند.', 'No date written explicitly in this document was found.')}</div>`}
        </div>
      </div>
    </div>`;
}

/* ------------------------------------------------------------------ documents view */
let LAST_ANALYSIS = null;
let LAST_DOC_RESULT = '';
function setDocResult(html) { LAST_DOC_RESULT = html; const el = document.getElementById('docResult'); if (el) el.innerHTML = html; }
async function renderDocuments() {
  const meta = await ensureMeta();
  renderShell(`
    <div class="stack">
      <div class="card">
        <div class="card-head"><h2>${t('upload_title')}</h2><div class="hint">${t('upload_hint')}</div></div>
        <div class="card-pad stack">
          <div class="drop" id="drop">
            <div class="ico">⤒</div>
            <p style="margin-top:6px">${pick('اسحب الملف هنا أو اضغط للاختيار', 'Drop a file here or click to choose')}</p>
            <p class="tiny muted">PDF · DOCX · TXT · PNG · JPG</p>
            <input type="file" id="file" accept=".pdf,.docx,.txt,.md,.png,.jpg,.jpeg,.webp" class="sr-file" aria-label="choose file">
          </div>
          <div class="row"><span class="tiny muted">${t('pick_template')}</span>
            ${meta.templates.map((tp) => `<button class="btn sm" data-tpl="${tp.id}">${esc(pick(tp.title_ar, tp.title_en))}</button>`).join('')}</div>
          <div id="statusLine" class="tiny muted"></div>
        </div>
      </div>
      <div id="docResult"></div>
      <div class="card">
        <div class="card-head"><h2>${t('my_documents')}</h2><div class="hint">${num(WS.documents.length)} ${pick('مستند', 'documents')}</div></div>
        <table class="tbl">
          <thead><tr><th>${pick('المستند', 'Document')}</th><th>${t('flags')}</th><th>${t('opened')}</th><th>${t('cases')}</th><th></th></tr></thead>
          <tbody>${WS.documents.map((d) => {
            const a = d.analysis || {};
            const cs = WS.cases.find((x) => x.id === d.case_id);
            return `<tr>
              <td>${esc(d.name)}</td>
              <td><span class="chip high">${num(a.high || 0)}</span> <span class="chip medium">${num(a.medium || 0)}</span> <span class="chip low">${num(a.low || 0)}</span></td>
              <td class="tiny muted">${esc(dstr(d.created_at))}</td>
              <td class="tiny">${cs ? esc(cs.title) : '—'}</td>
              <td><button class="btn ghost sm" data-doc="${d.id}">${t('open')}</button> <button class="btn ghost sm" data-del-doc="${d.id}">${pick('حذف','Delete')}</button></td>
            </tr>`;
          }).join('') || `<tr><td colspan="5" class="empty">${t('no_doc')}</td></tr>`}</tbody>
        </table>
      </div>
    </div>`);
  if (LAST_DOC_RESULT) { const el = document.getElementById('docResult'); if (el) el.innerHTML = LAST_DOC_RESULT; }
  if (LAST_ANALYSIS && document.getElementById('fieldsCard')) wireFieldsPanel(LAST_ANALYSIS);
  if (LAST_ANALYSIS && document.getElementById('compareCard')) wireComparePanel(LAST_ANALYSIS);
  if (LAST_ANALYSIS && document.getElementById('diffCard')) wireDiffPanel(LAST_ANALYSIS);
  if (LAST_ANALYSIS && document.getElementById('deadlinesCard')) wireDeadlinesPanel(LAST_ANALYSIS);
  const analyze = async (text, name, mime, ocr) => {
    setDocResult(`<div class="card card-pad stack"><div class="skel" style="width:45%"></div><div class="skel" style="width:88%"></div><div class="tiny muted">${t('analyzing')}</div></div>`);
    try {
      const res = await api('/api/documents', { method: 'POST', body: { name, mime, text, lang: LANG } });
      await refreshWorkspace();
      setDocResult(`
        <div class="card card-pad row" style="justify-content:space-between">
          <div><div class="eyebrow">${t('saved')}${ocr ? ' · OCR' : ''}</div><div style="font-weight:600">${esc(name)}</div></div>
          <div class="row"><select class="select" id="attachCase" style="width:auto"><option value="">${t('add_to_case')}</option>${WS.cases.map((c) => `<option value="${c.id}">${esc(c.title)}</option>`).join('')}</select></div>
        </div>
        ${analysisHtml({ ...res.analysis, document_id: res.document.id }, res.analysis.flags || [], name)}`);
      LAST_ANALYSIS = { ...res.analysis, document_id: res.document.id };
      wireFieldsPanel(LAST_ANALYSIS);
      wireComparePanel(LAST_ANALYSIS);
      wireDiffPanel(LAST_ANALYSIS);
      wireDeadlinesPanel(LAST_ANALYSIS);
      $('#attachCase').addEventListener('change', async (e) => {
        if (!e.target.value) return;
        await api('/api/documents/' + res.document.id, { method: 'PATCH', body: { case_id: e.target.value } }).catch(async () => {
          // no PATCH route for documents: re-analyse under the case instead
          await api('/api/documents', { method: 'POST', body: { name, mime, text, case_id: e.target.value, lang: LANG } });
        });
        await refreshWorkspace(); toast(t('saved'));
      });
      renderDocuments();
    } catch (e) {
      setDocResult(`<div class="card card-pad"><p class="muted">${pick('تعذر تحليل المستند.', 'Could not analyse the document.')}</p></div>`);
    }
  };
  const handleFile = async (file) => {
    if (!file) return;
    const st = $('#statusLine');
    try {
      st.textContent = pick('جارٍ استخراج النص…', 'Extracting text…');
      const res = await extractDocument(file, (i, n) => { st.textContent = `${t('ocr_running')} ${i}/${n}`; });
      if (!res.text || res.text.trim().length < 60) {
        setDocResult(`<div class="card card-pad stack">
          <div class="row"><span class="chip medium">${t('no_text_layer')}</span><h3 style="font-size:15px">${esc(file.name)}</h3></div>
          <p class="small muted">${pick('لم يُستخرج نص كافٍ من الملف حتى بعد OCR. جرّب ملفًا أوضح أو صورة أعلى دقة.', 'Not enough text could be extracted even after OCR. Try a clearer file or a higher-resolution image.')}</p></div>`);
        st.textContent = '';
        return;
      }
      st.textContent = res.ocr ? t('ocr_done') : '';
      analyze(res.text, file.name, file.type || '', res.ocr);
    } catch (e) {
      st.textContent = '';
      toast(pick('تعذر قراءة الملف: ', 'Could not read the file: ') + e.message);
    }
  };
  $('#drop').addEventListener('click', () => $('#file').click());
  $('#file').addEventListener('change', (e) => handleFile(e.target.files[0]));
  ['dragenter', 'dragover'].forEach((ev) => $('#drop').addEventListener(ev, (e) => { e.preventDefault(); $('#drop').classList.add('over'); }));
  ['dragleave', 'drop'].forEach((ev) => $('#drop').addEventListener(ev, (e) => { e.preventDefault(); $('#drop').classList.remove('over'); }));
  $('#drop').addEventListener('drop', (e) => handleFile(e.dataTransfer.files[0]));
  $$('[data-tpl]').forEach((b) => b.addEventListener('click', async () => {
    const tp = await api('/api/template?id=' + b.dataset.tpl);
    analyze(tp.text, pick(tp.title_ar, tp.title_en), 'text/plain', false);
  }));
  $$('[data-del-doc]').forEach((b) => b.addEventListener('click', async () => {
    if (!confirm(pick('حذف المستند وتحليله نهائيًا؟', 'Delete this document and its analysis permanently?'))) return;
    await api('/api/documents/' + b.dataset.delDoc, { method: 'DELETE' }).catch(() => {});
    LAST_DOC_RESULT = '';
    await refreshWorkspace();
    toast(pick('تم حذف المستند', 'Document deleted'));
    renderDocuments();
  }));
  $$('[data-doc]').forEach((b) => b.addEventListener('click', async () => {
    const res = await api('/api/documents/' + b.dataset.doc);
    const findings = (res.findings || []).map((f) => ({ ...f, questions: JSON.parse(f.questions || '[]') }));
    const a = { ...(res.analysis || {}), document_id: res.document.id };
    $('#docResult').innerHTML = analysisHtml(a, findings, res.document.name);
    if (res.viewer) {
      ['fieldsCard', 'compareCard', 'diffCard'].forEach((id) => { const el = document.getElementById(id); if (el) el.remove(); });
      $('#docResult').insertAdjacentHTML('afterbegin', `<div class="card card-pad"><div class="tiny muted">${pick('صلاحيتك مطّلع: ترى الملخص والملاحظات فقط. نص المستند مخفي ولا يمكن تنزيله أو مشاركته.', 'You are a viewer: you can read the summary and findings only. Document text is hidden and cannot be downloaded or shared.')}</div></div>`);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    LAST_ANALYSIS = a;
    wireFieldsPanel(a);
    wireComparePanel(a);
    wireDiffPanel(a);
    wireDeadlinesPanel(a);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }));
}

/* ------------------------------------------------------------------ cases */
let OPEN_CASE = null;
let OPEN_MEMO = null;
async function renderMemos() {
  await refreshWorkspace();
  const data = await api('/api/memos');
  const memos = data.memos || [];
  const caseTitle = (id) => (WS.cases.find((c) => c.id === id) || {}).title || '';
  const editor = OPEN_MEMO ? `
    <div class="card card-pad stack" style="gap:12px">
      <div class="row" style="justify-content:space-between;align-items:center">
        <div class="eyebrow">${OPEN_MEMO.id ? pick('تعديل مذكرة', 'Edit memo') : pick('مذكرة جديدة', 'New memo')}</div>
        <button class="btn ghost sm" id="memoClose">${pick('إغلاق', 'Close')}</button>
      </div>
      <input class="input" id="memoTitle" placeholder="${pick('عنوان المذكرة', 'Memo title')}" value="${esc(OPEN_MEMO.title || '')}">
      <select class="select" id="memoCase">
        <option value="">${pick('بدون ربط بقضية', 'Not linked to a case')}</option>
        ${WS.cases.map((c) => `<option value="${c.id}" ${OPEN_MEMO.case_id === c.id ? 'selected' : ''}>${esc(c.title)}</option>`).join('')}
      </select>
      <textarea class="input" id="memoBody" rows="12" placeholder="${pick('نص المذكرة…', 'Memo text…')}" style="font-family:var(--serif);line-height:1.9;min-height:220px">${esc(OPEN_MEMO.body || '')}</textarea>
      <div class="row" style="gap:8px;flex-wrap:wrap">
        <button class="btn primary" id="memoSave">${pick('حفظ المذكرة', 'Save memo')}</button>
        ${OPEN_MEMO.id ? `<button class="btn ghost" id="memoDelete">${pick('حذف', 'Delete')}</button>` : ''}
        <span class="tiny muted">${pick('نص المذكرة مشفَّر بمفتاح حسابك، مثل نص المستندات.', 'Memo text is encrypted with your account key, like document text.')}</span>
      </div>
    </div>` : '';
  renderShell(`
    <div class="stack">
      ${editor}
      <div class="card">
        <div class="card-head">
          <h2>${pick('المذكرات', 'Memos')}</h2>
          <div class="row" style="gap:8px">
            <span class="hint">${num(memos.length)} ${pick('مذكرة', 'memos')}</span>
            ${OPEN_MEMO ? '' : `<button class="btn primary sm" id="memoNew">${pick('+ مذكرة جديدة', '+ New memo')}</button>`}
          </div>
        </div>
        <div class="table-wrap"><table>
          <thead><tr><th>${pick('العنوان', 'Title')}</th><th>${pick('القضية', 'Case')}</th><th>${pick('آخر تحديث', 'Updated')}</th><th></th></tr></thead>
          <tbody>${memos.map((m) => `<tr>
            <td>${esc(m.title)}</td>
            <td class="tiny">${esc(caseTitle(m.case_id) || '—')}</td>
            <td class="tiny muted">${esc(String(m.updated_at || '').replace('T', ' ').slice(0, 16))}</td>
            <td><button class="btn ghost sm" data-memo="${m.id}">${pick('فتح', 'Open')}</button></td>
          </tr>`).join('') || `<tr><td colspan="4" class="empty">${pick('لا مذكرات بعد.', 'No memos yet.')}</td></tr>`}</tbody>
        </table></div>
      </div>
    </div>`);
  const newBtn = document.getElementById('memoNew');
  if (newBtn) newBtn.addEventListener('click', () => { OPEN_MEMO = { title: '', body: '', case_id: '' }; renderMemos(); });
  const closeBtn = document.getElementById('memoClose');
  if (closeBtn) closeBtn.addEventListener('click', () => { OPEN_MEMO = null; renderMemos(); });
  $$('[data-memo]').forEach((b) => b.addEventListener('click', async () => {
    const r = await api('/api/memos/' + b.dataset.memo);
    OPEN_MEMO = r.memo;
    renderMemos();
  }));
  const save = document.getElementById('memoSave');
  if (save) save.addEventListener('click', async () => {
    const title = document.getElementById('memoTitle').value.trim();
    const body = document.getElementById('memoBody').value;
    const caseId = document.getElementById('memoCase').value || null;
    if (!title) { toast(pick('اكتب عنوانًا للمذكرة', 'Give the memo a title')); return; }
    if (OPEN_MEMO.id) await api('/api/memos/' + OPEN_MEMO.id, { method: 'PATCH', body: { title, body, case_id: caseId } });
    else { const r = await api('/api/memos', { method: 'POST', body: { title, body, case_id: caseId } }); OPEN_MEMO = { ...OPEN_MEMO, id: r.memo.id }; }
    OPEN_MEMO = null;
    toast(pick('تم حفظ المذكرة', 'Memo saved'));
    renderMemos();
  });
  const del = document.getElementById('memoDelete');
  if (del) del.addEventListener('click', async () => {
    if (!confirm(pick('حذف المذكرة نهائيًا؟', 'Delete this memo permanently?'))) return;
    await api('/api/memos/' + OPEN_MEMO.id, { method: 'DELETE' }).catch(() => {});
    OPEN_MEMO = null;
    toast(pick('تم حذف المذكرة', 'Memo deleted'));
    renderMemos();
  });
}

async function renderCases() {
  if (OPEN_CASE) return renderCaseDetail(OPEN_CASE);
  const clientName = (id) => (WS.clients.find((c) => c.id === id) || {}).name || '—';
  renderShell(`
    <div class="stack">
      <div class="card">
        <div class="card-head"><h2>${t('cases_title')}</h2><div class="hint">${num(WS.cases.length)} ${pick('قضية', 'cases')}</div>
          <button class="btn primary sm" id="newCase" style="margin-inline-start:12px">+ ${t('new_case')}</button></div>
        <table class="tbl">
          <thead><tr><th>${pick('القضية', 'Case')}</th><th>${t('client')}</th><th>${t('status')}</th><th>${t('due')}</th><th>${t('documents_attached')}</th></tr></thead>
          <tbody>${WS.cases.map((c) => `
            <tr class="case-row" data-case="${c.id}">
              <td style="font-weight:600">${esc(c.title)}</td>
              <td>${esc(clientName(c.client_id))}</td>
              <td><span class="status ${c.status}">${t('status_' + c.status)}</span></td>
              <td class="tiny mono">${esc(c.due_at || '—')}</td>
              <td class="tiny">${num(WS.documents.filter((d) => d.case_id === c.id).length)}</td>
            </tr>`).join('') || `<tr><td colspan="5" class="empty">${t('no_cases')}</td></tr>`}</tbody>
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
          <div class="field"><label>${t('client')}</label><input class="input" id="cClient" list="clientList" placeholder="${pick('اكتب اسم العميل أو اختر', 'Type the client name or pick one')}" autocomplete="off"><datalist id="clientList">${WS.clients.map((c) => `<option value="${esc(c.name)}"></option>`).join('')}</datalist></div>
          <div class="field"><label>${t('status')}</label><select class="select" id="cStatus"><option value="open">${t('status_open')}</option><option value="active">${t('status_active')}</option><option value="closed">${t('status_closed')}</option></select></div>
          <div class="field"><label>${t('due')}</label><input class="input" id="cDue" type="date"></div>
        </div>
        <div class="row"><button class="btn primary" id="saveCase">${t('save')}</button></div>
      </div>`;
    $('#saveCase').addEventListener('click', async () => {
      const title = $('#cTitle').value.trim();
      if (!title) { toast(t('case_title_ph')); return; }
      const typed = ($('#cClient').value || '').trim();
      let clientId = null;
      if (typed) {
        const found = WS.clients.find((c) => (c.name || '').trim().toLowerCase() === typed.toLowerCase());
        if (found) clientId = found.id;
        else {
          const created = await api('/api/clients', { method: 'POST', body: { name: typed } });
          clientId = created.client && created.client.id;
        }
      }
      await api('/api/cases', { method: 'POST', body: { title, client_id: clientId, status: $('#cStatus').value, due_at: $('#cDue').value || null } });
      await refreshWorkspace(); toast(t('saved')); renderCases();
    });
  });
  $$('[data-case]').forEach((r) => r.addEventListener('click', () => { OPEN_CASE = r.dataset.case; renderCases(); }));
}
async function renderCaseDetail(id) {
  const c = WS.cases.find((x) => x.id === id);
  if (!c) { OPEN_CASE = null; return renderCases(); }
  const docs = WS.documents.filter((d) => d.case_id === c.id);
  const tasks = c.tasks || [];
  renderShell(`
    <div class="stack">
      <div class="card">
        <div class="card-head">
          <button class="btn ghost sm" id="back">‹ ${t('cases_title')}</button>
          <div><h2>${esc(c.title)}</h2><div class="tiny muted">${esc((WS.clients.find((x) => x.id === c.client_id) || {}).name || '')}</div></div>
          <div class="spacer"></div>
          <select class="select" id="cStatus" style="width:auto">${['open', 'active', 'closed'].map((s) => `<option value="${s}" ${c.status === s ? 'selected' : ''}>${t('status_' + s)}</option>`).join('')}</select>
          <button class="btn ghost sm" id="delCase">${t('delete')}</button>
        </div>
        <div class="card-pad grid g4">
          <div><div class="tiny muted">${t('opened')}</div><div class="mono">${esc(dstr(c.opened_at))}</div></div>
          <div><div class="tiny muted">${t('due')}</div><div class="mono">${esc(c.due_at || '—')}</div></div>
          <div><div class="tiny muted">${t('documents_attached')}</div><div class="mono">${num(docs.length)}</div></div>
          <div><div class="tiny muted">${t('tasks')}</div><div class="mono">${num(tasks.filter((x) => !x.done).length)} / ${num(tasks.length)}</div></div>
        </div>
      </div>
      <div class="grid g2">
        <div class="card">
          <div class="card-head"><h2>${t('tasks')}</h2></div>
          <div class="card-pad stack" style="gap:8px">
            ${tasks.map((task) => `<label class="row" style="gap:9px"><input type="checkbox" data-task="${task.id}" ${task.done ? 'checked' : ''} style="accent-color:#2E6B4F"><span style="${task.done ? 'text-decoration:line-through;color:var(--muted)' : ''}">${esc(task.title)}</span></label>`).join('') || `<div class="tiny muted">—</div>`}
            <div class="row"><input class="input" id="newTask" placeholder="${pick('مهمة جديدة', 'New task')}" style="flex:1"><button class="btn sm" id="addTask">+</button></div>
          </div>
        </div>
        <div class="card">
          <div class="card-head"><h2>${t('documents_attached')}</h2></div>
          <div class="card-pad stack" style="gap:8px">
            ${docs.map((d) => `<div class="row" style="justify-content:space-between"><span>${esc(d.name)}</span><span class="chip high">${num((d.analysis || {}).high || 0)}</span></div>`).join('') || `<div class="tiny muted">—</div>`}
          </div>
        </div>
      </div>
      <div class="card" id="shareCard">
        <div class="card-head"><h2>${pick('رابط مشاركة للعميل', 'Client share link')}</h2>
          <div class="hint">${pick('قراءة فقط، لصلاحية محددة، ويمكن إلغاؤه فورًا.', 'Read-only, expires on a set date, and revocable immediately.')}</div></div>
        <div class="card-pad stack" style="gap:10px">
          <div class="row" style="gap:8px;flex-wrap:wrap">
            <select class="select" id="shareHours" style="width:auto">
              <option value="24">${pick('٢٤ ساعة', '24 hours')}</option>
              <option value="72" selected>${pick('٣ أيام', '3 days')}</option>
              <option value="168">${pick('أسبوع', '1 week')}</option>
              <option value="720">${pick('٣٠ يومًا', '30 days')}</option>
            </select>
            <button class="btn primary sm" id="shareCreate">${pick('إنشاء رابط', 'Create link')}</button>
            <span class="tiny muted">${pick('يعرض بيانات القضية فقط: لا نصوص مستندات ولا أسماء ملفات ولا قضايا أخرى.', 'Shows case details only: no document text, no file names, no other cases.')}</span>
          </div>
          <div id="shareOut" class="stack" style="gap:8px"></div>
        </div>
      </div>
      <div class="card">
        <div class="card-head"><h2>${t('timeline')}</h2></div>
        <div class="card-pad timeline">
          <div class="tl-item"><div class="tl-dot"></div><div><div style="font-size:13.5px">${pick('فتح القضية', 'Case opened')}</div><div class="tiny muted">${esc(dstr(c.opened_at))}</div></div></div>
          ${docs.map((d) => `<div class="tl-item"><div class="tl-dot"></div><div><div style="font-size:13.5px">${pick('تحليل مستند', 'Document analysed')}: ${esc(d.name)}</div><div class="tiny muted">${esc(dstr(d.created_at))}</div></div></div>`).join('')}
          ${c.due_at ? `<div class="tl-item"><div class="tl-dot" style="background:var(--warn)"></div><div><div style="font-size:13.5px">${pick('موعد قادم', 'Upcoming date')}</div><div class="tiny muted mono">${esc(c.due_at)}</div></div></div>` : ''}
        </div>
      </div>
    </div>`);
  $('#back').addEventListener('click', () => { OPEN_CASE = null; renderCases(); });
  $('#cStatus').addEventListener('change', async (e) => { await api('/api/cases/' + id, { method: 'PATCH', body: { status: e.target.value } }); await refreshWorkspace(); renderCaseDetail(id); });
  $('#delCase').addEventListener('click', async () => { if (!confirm(t('confirm_delete'))) return; await api('/api/cases/' + id, { method: 'DELETE' }); await refreshWorkspace(); OPEN_CASE = null; renderCases(); });
  $$('[data-task]').forEach((cb) => cb.addEventListener('change', async () => { await api('/api/tasks/' + cb.dataset.task, { method: 'PATCH', body: { done: cb.checked } }); await refreshWorkspace(); renderCaseDetail(id); }));
  const shareOut = document.getElementById('shareOut');
  const shareRow = (sh) => `<div class="row" style="justify-content:space-between;gap:8px;flex-wrap:wrap;border-top:1px solid var(--line);padding-top:8px">
      <span class="tiny">${esc(pick('ينتهي', 'expires'))} <span class="mono">${esc(String(sh.expires_at || '').replace('T', ' ').slice(0, 16))}</span> · ${num(sh.visits || 0)} ${pick('زيارة', 'visits')}</span>
      <span class="row" style="gap:6px">
        ${sh.revoked_at ? `<span class="chip high">${pick('ملغى', 'revoked')}</span>` : `<button class="btn ghost sm" data-revoke="${sh.id}">${pick('إلغاء', 'Revoke')}</button>`}
      </span>
    </div>`;
  const loadShares = async () => {
    if (!shareOut) return;
    const data = await api('/api/shares');
    const mine = (data.shares || []).filter((sh) => sh.case_id === id);
    shareOut.innerHTML = mine.map(shareRow).join('') || `<div class="tiny muted">${pick('لا روابط لهذه القضية بعد.', 'No links for this case yet.')}</div>`;
    $$('[data-revoke]').forEach((b) => b.addEventListener('click', async () => {
      await api('/api/shares/' + b.dataset.revoke, { method: 'DELETE' }).catch(() => {});
      toast(pick('أُلغي الرابط', 'Link revoked'));
      loadShares();
    }));
  };
  loadShares();
  const shareCreate = document.getElementById('shareCreate');
  if (shareCreate) shareCreate.addEventListener('click', async () => {
    const hours = Number(document.getElementById('shareHours').value || 72);
    const r = await api('/api/cases/' + id + '/shares', { method: 'POST', body: { hours } });
    const url = r.share.url;
    try { await navigator.clipboard.writeText(url); } catch (e) { /* clipboard may be blocked */ }
    shareOut.insertAdjacentHTML('afterbegin', `<div class="card" style="background:var(--paper-2);padding:10px 12px"><div class="tiny">${pick('الرابط (نُسخ إن أمكن):', 'Link (copied if allowed):')}</div><div class="mono tiny" style="word-break:break-all">${esc(url)}</div></div>`);
    toast(pick('أُنشئ الرابط', 'Link created'));
    loadShares();
  });
  $('#addTask').addEventListener('click', async () => {
    const v = $('#newTask').value.trim(); if (!v) return;
    await api(`/api/cases/${id}/tasks`, { method: 'POST', body: { title: v } }); await refreshWorkspace(); renderCaseDetail(id);
  });
}

/* ------------------------------------------------------------------ clients */
async function renderClients() {
  renderShell(`
    <div class="stack">
      <div class="card">
        <div class="card-head"><h2>${t('clients')}</h2><div class="hint">${num(WS.clients.length)}</div>
          <button class="btn primary sm" id="newClient" style="margin-inline-start:12px">+ ${t('new_client')}</button></div>
        <table class="tbl">
          <thead><tr><th>${t('client_name')}</th><th>${t('email')}</th><th>${t('phone')}</th><th>${t('cases')}</th><th></th></tr></thead>
          <tbody>${WS.clients.map((c) => `<tr>
            <td style="font-weight:600">${esc(c.name)}</td>
            <td class="tiny" dir="ltr">${esc(c.email || '—')}</td>
            <td class="tiny mono" dir="ltr">${esc(c.phone || '—')}</td>
            <td class="tiny">${num(WS.cases.filter((x) => x.client_id === c.id).length)}</td>
            <td><button class="btn ghost sm" data-delclient="${c.id}">${t('delete')}</button></td>
          </tr>`).join('') || `<tr><td colspan="5" class="empty">${t('no_clients')}</td></tr>`}</tbody>
        </table>
      </div>
      <div id="clientForm"></div>
    </div>`);
  $('#newClient').addEventListener('click', () => {
    $('#clientForm').innerHTML = `<div class="card card-pad stack">
      <h2 style="font-size:15px">${t('new_client')}</h2>
      <div class="grid g2">
        <div class="field"><label>${t('client_name')}</label><input class="input" id="clName"></div>
        <div class="field"><label>${t('email')}</label><input class="input" id="clEmail" type="email" dir="ltr"></div>
        <div class="field"><label>${t('phone')}</label><input class="input" id="clPhone" dir="ltr"></div>
        <div class="field"><label>${t('notes')}</label><input class="input" id="clNotes"></div>
      </div>
      <div class="row"><button class="btn primary" id="saveClient">${t('save')}</button></div>
    </div>`;
    $('#saveClient').addEventListener('click', async () => {
      const name = $('#clName').value.trim();
      if (!name) { toast(t('client_name')); return; }
      await api('/api/clients', { method: 'POST', body: { name, email: $('#clEmail').value.trim(), phone: $('#clPhone').value.trim(), notes: $('#clNotes').value.trim() } });
      await refreshWorkspace(); toast(t('saved')); renderClients();
    });
  });
  $$('[data-delclient]').forEach((b) => b.addEventListener('click', async () => {
    if (!confirm(t('confirm_delete'))) return;
    await api('/api/clients/' + b.dataset.delclient, { method: 'DELETE' }); await refreshWorkspace(); renderClients();
  }));
}

/* ------------------------------------------------------------------ risk */
async function renderRisk() {
  const meta = await ensureMeta();
  renderShell(`
    <div class="stack">
      <div class="card">
        <div class="card-head"><h2>${pick('اختر نموذجًا أو الصق نص عقد', 'Pick a template or paste contract text')}</h2>
          <div class="hint">${pick('القواعد تعمل على النص نفسه، والسبب مذكور مع كل ملاحظة', 'Rules run on the text itself; every finding carries its reason')}</div></div>
        <div class="card-pad stack">
          <div class="row">${meta.templates.map((tp) => `<button class="btn sm" data-rtpl="${tp.id}">${esc(pick(tp.title_ar, tp.title_en))}</button>`).join('')}</div>
          <textarea class="textarea" id="riskText" placeholder="${pick('الصق نص العقد هنا…', 'Paste the contract text here…')}" style="min-height:130px"></textarea>
          <div class="row"><button class="btn primary" id="riskGo">${t('analyze')}</button>
            <span class="tiny muted">${pick('التحليل يصف البنود ولا يقرر مصير العقد.', 'The analysis describes clauses; it does not decide the contract’s fate.')}</span></div>
        </div>
      </div>
      <div id="riskOut"></div>
    </div>`);
  const run = async (text, name) => {
    if (!text || text.trim().length < 80) { toast(pick('النص قصير جدًا', 'The text is too short')); return; }
    $('#riskOut').innerHTML = `<div class="card card-pad stack"><div class="skel" style="width:40%"></div><div class="skel" style="width:80%"></div></div>`;
    const res = await api('/api/documents', { method: 'POST', body: { name: name || pick('تحليل عقد', 'Contract analysis'), mime: 'text/plain', text, lang: LANG } });
    await refreshWorkspace();
    const a = res.analysis;
    $('#riskOut').innerHTML = `
      <div class="stack">
        <div class="grid g3">
          <div class="card kpi"><div class="v" style="color:var(--danger)">${num(a.counts.high)}</div><div class="l">${t('risk_high')}</div></div>
          <div class="card kpi"><div class="v" style="color:var(--warn)">${num(a.counts.medium)}</div><div class="l">${t('risk_medium')}</div></div>
          <div class="card kpi"><div class="v" style="color:var(--ok)">${num(a.counts.low)}</div><div class="l">${t('risk_low')}</div></div>
        </div>
        <div class="card">
          <div class="card-head"><h2>${t('flags')}</h2><div class="hint">${esc(name || '')}</div></div>
          <div class="card-pad stack" style="gap:10px">${(a.flags || []).map(riskCardHtml).join('') || `<div class="empty">${pick('لا ملاحظات.', 'No findings.')}</div>`}</div>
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

/* ------------------------------------------------------------------ analytics */
function barChart(items, color = 'var(--brass)') {
  const max = Math.max(1, ...items.map((i) => i.v));
  return `<div class="stack" style="gap:9px">${items.map((i) => `<div>
      <div class="row tiny" style="justify-content:space-between"><span>${esc(i.k)}</span><span class="mono muted">${num(i.v)}</span></div>
      <div class="bar" style="margin-top:4px"><span style="width:${(i.v / max) * 100}%;background:${i.c || color}"></span></div></div>`).join('')}</div>`;
}
function lineChart(points) {
  const w = 560, h = 130, pad = 12;
  const max = Math.max(1, ...points.map((p) => p.v));
  const step = (w - pad * 2) / Math.max(1, points.length - 1);
  const path = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${pad + i * step},${h - pad - (p.v / max) * (h - pad * 2)}`).join(' ');
  const area = `${path} L${pad + (points.length - 1) * step},${h - pad} L${pad},${h - pad} Z`;
  return `<svg viewBox="0 0 ${w} ${h}" style="width:100%;height:130px" preserveAspectRatio="none">
    <defs><linearGradient id="g1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#C79A5B" stop-opacity=".35"/><stop offset="100%" stop-color="#C79A5B" stop-opacity="0"/></linearGradient></defs>
    <path d="${area}" fill="url(#g1)"/><path d="${path}" fill="none" stroke="#A9743A" stroke-width="2"/>
    ${points.map((p, i) => `<circle cx="${pad + i * step}" cy="${h - pad - (p.v / max) * (h - pad * 2)}" r="2.6" fill="#0E2A24"/>`).join('')}
  </svg><div class="row tiny muted" style="justify-content:space-between">${points.map((p) => `<span>${esc(p.k)}</span>`).join('')}</div>`;
}
const AUDIT_LABEL = {
  'account.create': ['إنشاء الحساب', 'Account created'],
  'account.delete': ['حذف الحساب', 'Account deleted'],
  'auth.signin': ['تسجيل دخول', 'Signed in'],
  'auth.signout': ['تسجيل خروج', 'Signed out'],
  'document.create': ['رفع مستند وتحليله', 'Document uploaded and analysed'],
  'document.view': ['فتح مستند (فك تشفير النص)', 'Document opened (text decrypted)'],
  'document.delete': ['حذف مستند', 'Document deleted'],
  'document.fields': ['تعديل الحقول المستخرجة', 'Extracted fields edited'],
  'case.create': ['إنشاء قضية', 'Case created'],
  'case.update': ['تعديل قضية', 'Case updated'],
};
const ROLE_LABEL = { owner: ['المالك', 'Owner'], admin: ['مدير', 'Admin'], lawyer: ['محامٍ', 'Lawyer'], viewer: ['مطّلع (قراءة فقط)', 'Viewer (read only)'] };
async function renderTeam() {
  const data = await api('/api/team');
  const rot = data.rotation || {};
  const me = data.me || {};
  const canManage = me.role === 'owner' || me.role === 'admin';
  renderShell(`
    <div class="stack">
      ${rot.state === 'rotating' ? `<div class="card card-pad" style="border-color:var(--warn)">
        <div class="eyebrow">${pick('جارٍ تغيير مفتاح المساحة', 'Re-keying the workspace')}</div>
        <p class="tiny muted" style="margin-top:8px">${pick('تم إخراج العضو وفقد صلاحية الوصول فورًا. المستندات تُعاد تشفيرها بمفتاح جديد على دفعات، ولا يكتمل الإخراج قبل انتهاء آخر دفعة.', 'The member was removed and lost access immediately. Documents are being re-encrypted under a new key in batches; the removal is not complete until the last batch lands.')}</p>
        <div class="row" style="gap:10px;margin-top:10px"><span class="chip medium" id="rotState">${num(rot.total || 0)}</span><button class="btn primary sm" id="rotStep">${pick('متابعة التغيير', 'Continue re-keying')}</button></div>
      </div>` : ''}
      ${rot.state && rot.state.startsWith('failed') ? `<div class="card card-pad" style="border-color:var(--high)"><div class="eyebrow">${pick('تعذر إكمال تغيير المفتاح', 'Re-keying did not finish')}</div><p class="tiny muted">${esc(rot.state)}</p></div>` : ''}
      <div class="card">
        <div class="card-head"><h2>${pick('أعضاء المساحة', 'Workspace members')}</h2><div class="hint">${esc((data.workspace || {}).name || '')}</div></div>
        <div class="table-wrap"><table>
          <thead><tr><th>${pick('الاسم', 'Name')}</th><th>${pick('البريد', 'Email')}</th><th>${pick('الدور', 'Role')}</th><th>${pick('المفتاح', 'Key')}</th><th></th></tr></thead>
          <tbody>${(data.members || []).map((m) => `<tr>
            <td>${esc(m.name)}</td>
            <td class="tiny muted">${esc(m.email)}</td>
            <td>${canManage && m.role !== 'owner' ? `<select class="select" data-role-for="${m.user_id}" style="width:auto">${['admin', 'lawyer', 'viewer'].map((r) => `<option value="${r}" ${m.role === r ? 'selected' : ''}>${pick(ROLE_LABEL[r][0], ROLE_LABEL[r][1])}</option>`).join('')}</select>` : pick((ROLE_LABEL[m.role] || ['', ''])[0], (ROLE_LABEL[m.role] || ['', ''])[1])}</td>
            <td class="tiny">${m.key_ready ? `<span class="chip low">${pick('جاهز', 'ready')}</span>` : `<span class="chip">${pick('قيد التسليم', 'pending')}</span>`}</td>
            <td>${canManage && m.role !== 'owner' ? `<button class="btn ghost sm" data-remove="${m.user_id}">${pick('إخراج', 'Remove')}</button>` : ''}</td>
          </tr>`).join('')}</tbody>
        </table></div>
        <div class="card-pad tiny muted">${pick('إخراج عضو يلغي وصوله فورًا، ثم يعيد تشفير مستندات المساحة بمفتاح جديد على دفعات. لا يكتمل الإخراج قبل انتهاء آخر دفعة، وإن فشل مستند يظهر ذلك هنا بدلًا من اعتباره ناجحًا.', 'Removing a member cuts their access immediately, then re-encrypts the workspace documents under a new key in batches. The removal is not complete until the last batch lands, and a failed document is shown here rather than counted as success.')}</div>
      </div>
      ${canManage ? `<div class="card">
        <div class="card-head"><h2>${pick('دعوة عضو', 'Invite a member')}</h2><div class="hint">${pick('الرابط صالح سبعة أيام ويُقبل من البريد نفسه فقط.', 'The link is valid for seven days and only from the same email.')}</div></div>
        <div class="card-pad stack" style="gap:10px">
          <div class="row" style="gap:8px;flex-wrap:wrap">
            <input class="input" id="invEmail" placeholder="${pick('بريد العضو', 'Member email')}" style="flex:1;min-width:220px">
            <select class="select" id="invRole" style="width:auto">${['viewer', 'lawyer', 'admin'].map((r) => `<option value="${r}">${pick(ROLE_LABEL[r][0], ROLE_LABEL[r][1])}</option>`).join('')}</select>
            <button class="btn primary sm" id="invSend">${pick('إنشاء دعوة', 'Create invite')}</button>
          </div>
          <div id="invOut" class="stack" style="gap:8px"></div>
          ${(data.invites || []).length ? `<div class="eyebrow" style="margin-top:6px">${pick('دعوات سابقة', 'Earlier invites')}</div>${(data.invites || []).map((i) => `<div class="row" style="justify-content:space-between;border-top:1px solid var(--line);padding-top:6px"><span class="tiny">${esc(i.email)} · ${pick((ROLE_LABEL[i.role] || ['', ''])[0], (ROLE_LABEL[i.role] || ['', ''])[1])}</span><span class="tiny muted">${i.accepted_at ? pick('مقبولة', 'accepted') : pick('تنتهي', 'expires') + ' ' + esc(String(i.expires_at || '').slice(0, 10))}</span></div>`).join('')}` : ''}
        </div>
      </div>` : ''}
    </div>`);
  const step = document.getElementById('rotStep');
  if (step) step.addEventListener('click', async () => {
    let again = true;
    while (again) {
      const r = await api('/api/team/rotation/step', { method: 'POST' });
      const st = (r.rotation || {}).state;
      if (st === 'done') { toast(pick('اكتمل تغيير المفتاح', 'Re-keying finished')); again = false; }
      else if (st !== 'rotating') { toast(pick('توقف تغيير المفتاح', 'Re-keying stopped')); again = false; }
      else { const el = document.getElementById('rotState'); if (el) el.textContent = String((r.rotation.done || 0)) + ' / ' + String((r.rotation.total || 0)); }
    }
    renderTeam();
  });
  $$('[data-role-for]').forEach((sel) => sel.addEventListener('change', async () => {
    await api('/api/team/members/' + sel.dataset.roleFor, { method: 'PATCH', body: { role: sel.value } }).catch(() => {});
    toast(pick('تغيّر الدور', 'Role changed'));
    renderTeam();
  }));
  $$('[data-remove]').forEach((b) => b.addEventListener('click', async () => {
    if (!confirm(pick('إخراج العضو؟ سيفقد الوصول فورًا وتبدأ إعادة تشفير المستندات بمفتاح جديد.', 'Remove this member? They lose access immediately and the documents start re-encrypting under a new key.'))) return;
    const r = await api('/api/team/members/' + b.dataset.remove, { method: 'DELETE' }).catch((e) => ({ error: e.message }));
    toast(r && r.rotation ? pick('أُخرج العضو، ويجري تغيير المفتاح', 'Member removed, re-keying running') : pick('تم', 'Done'));
    renderTeam();
  }));
  const invSend = document.getElementById('invSend');
  if (invSend) invSend.addEventListener('click', async () => {
    const email = document.getElementById('invEmail').value.trim();
    const role = document.getElementById('invRole').value;
    if (!email) { toast(pick('اكتب بريدًا', 'Enter an email')); return; }
    const r = await api('/api/team/invites', { method: 'POST', body: { email, role } }).catch((e) => ({ error: e.message }));
    if (r.error) { toast(r.error); return; }
    const out = document.getElementById('invOut');
    out.insertAdjacentHTML('afterbegin', `<div class="card" style="background:var(--paper-2);padding:10px 12px"><div class="tiny">${pick('أرسل هذا الرابط للعضو:', 'Send this link to the member:')}</div><div class="mono tiny" style="word-break:break-all">${esc(r.invite.url)}</div></div>`);
    toast(pick('أُنشئت الدعوة', 'Invite created'));
  });
}

async function renderAudit() {
  const data = await api('/api/audit?limit=100');
  const rows = data.events || [];
  renderShell(`
    <div class="stack">
      <div class="card card-pad">
        <div class="eyebrow">${pick('ما يُسجَّل وما لا يُسجَّل', 'What is and is not logged')}</div>
        <p class="tiny muted" style="margin-top:8px;line-height:1.9">
          ${pick('نسجل الأحداث التي تهم حسابك: تسجيل الدخول والخروج، رفع المستندات وفتحها وحذفها، تعديل الحقول، والقضايا. لا نسجل نص مستنداتك ولا نص أسئلتك في هذا السجل، ولا نحتفظ بسجل لكل طلب يمر على الخادم.',
                 'We record the events that matter to your account: sign in and out, documents uploaded, opened and deleted, field edits, and cases. We do not record your document text or your questions in this log, and we keep no log of every request that reaches the server.')}
        </p>
      </div>
      <div class="card">
        <div class="card-head"><h2>${pick('آخر الأحداث', 'Recent events')}</h2><div class="hint">${num(rows.length)} ${pick('حدث', 'events')}</div></div>
        <div class="table-wrap"><table>
          <thead><tr><th>${pick('الحدث', 'Event')}</th><th>${pick('التفصيل', 'Detail')}</th><th>${pick('الوقت', 'When')}</th></tr></thead>
          <tbody>${rows.map((e) => {
            const lab = AUDIT_LABEL[e.action] || [e.action, e.action];
            return `<tr><td>${esc(pick(lab[0], lab[1]))}</td><td class="tiny muted">${esc(e.meta || e.target_id || '—')}</td><td class="tiny muted" style="font-family:var(--mono)">${esc(String(e.ts || '').replace('T', ' ').slice(0, 16))}</td></tr>`;
          }).join('') || `<tr><td colspan="3" class="empty">${pick('لا أحداث بعد.', 'No events yet.')}</td></tr>`}</tbody>
        </table></div>
      </div>
    </div>`);
}

async function renderAnalytics() {
  const meta = await ensureMeta();
  const a = await api('/api/analytics');
  const statusMap = { open: t('status_open'), active: t('status_active'), closed: t('status_closed') };
  const days = [...Array(7)].map((_, i) => {
    const d = new Date(Date.now() - (6 - i) * 864e5);
    const key = d.toISOString().slice(0, 10);
    const hit = (a.by_day || []).find((x) => x.day === key);
    return { k: d.toLocaleDateString(isAR() ? 'ar-EG' : 'en-GB', { weekday: 'short' }), v: hit ? hit.n : 0 };
  });
  renderShell(`
    <div class="stack">
      <div class="grid g4">
        <div class="card kpi"><div class="v">${num(meta.totals.articles)}</div><div class="l">${t('articles')} · ${t('corpus_docs')}</div><div class="d">${num(meta.totals.docs)} ${pick('مستند قانوني', 'statutes')}</div></div>
        <div class="card kpi"><div class="v">${num(a.documents)}</div><div class="l">${t('processed')}</div><div class="d">${num(a.searches)} ${pick('بحث', 'searches')}</div></div>
        <div class="card kpi"><div class="v">${num(a.cases)}</div><div class="l">${t('cases_title')}</div><div class="d">${num(a.open_cases)} ${pick('مفتوحة', 'open')}</div></div>
        <div class="card kpi"><div class="v">${num(a.findings.high)}</div><div class="l">${t('risk_high')}</div><div class="d" style="color:var(--warn)">${num(a.findings.medium)} ${pick('متوسطة', 'medium')}</div></div>
      </div>
      <div class="grid g2">
        <div class="card"><div class="card-head"><h2>${t('activity')}</h2></div><div class="card-pad">${lineChart(days)}</div></div>
        <div class="card"><div class="card-head"><h2>${t('top_topics')}</h2></div><div class="card-pad">${(a.top_topics || []).length ? barChart(a.top_topics.map((x) => ({ k: x.q, v: x.n }))) : `<div class="empty">${pick('لا بحث بعد.', 'No searches yet.')}</div>`}</div></div>
        <div class="card"><div class="card-head"><h2>${t('by_status')}</h2></div><div class="card-pad">${barChart((a.by_status || []).map((x) => ({ k: statusMap[x.status] || x.status, v: x.n })), 'var(--deep)')}</div></div>
        <div class="card"><div class="card-head"><h2>${t('by_severity')}</h2></div><div class="card-pad">${barChart([
          { k: t('risk_high'), v: a.findings.high, c: 'var(--danger)' },
          { k: t('risk_medium'), v: a.findings.medium, c: 'var(--warn)' },
          { k: t('risk_low'), v: a.findings.low, c: 'var(--ok)' }])}</div></div>
      </div>
      <div class="tiny muted">${t('footer_note')}</div>
    </div>`);
}

/* ------------------------------------------------------------------ corpus */
async function renderCorpus() {
  const meta = await ensureMeta();
  renderShell(`
    <div class="stack">
      <div class="card">
        <div class="card-head"><h2>${t('corpus_docs')}</h2><div class="hint">${num(meta.totals.articles)} ${t('articles')} · ${num(meta.totals.docs)} ${pick('مستند', 'documents')}</div></div>
        <table class="tbl">
          <thead><tr><th>${pick('المستند', 'Document')}</th><th>${t('filter_cat')}</th><th>${t('year')}</th><th>${t('articles')}</th><th>${t('pages')}</th><th>${t('source')}</th></tr></thead>
          <tbody>${meta.docs.map((d) => `<tr>
            <td><div style="font-weight:600">${esc(pick(d.title_ar, d.title_en))}</div><div class="tiny muted">${esc(pick(d.ref_ar, d.ref_en))}</div></td>
            <td><span class="chip">${esc(pick(d.category_ar, d.category_en))}</span></td>
            <td class="mono tiny">${d.year}</td>
            <td class="mono">${num(d.articles)}</td>
            <td class="mono tiny">${num(d.pages)}</td>
            <td><a class="tiny" href="${esc(d.source_url)}" target="_blank" rel="noopener">${esc(pick(d.source_name_ar, d.source_name_en))} ↗</a></td>
          </tr>`).join('')}</tbody>
        </table>
      </div>
      <div class="card card-pad">
        <div class="eyebrow">${pick('ملاحظة على الاستشهاد', 'A note on citations')}</div>
        <p class="small muted" style="margin-top:6px">${pick(meta.note_ar, meta.note_en)}</p>
        <p class="small muted" style="margin-top:6px">${pick('أرقام المواد كما وردت في النص المنشور. لا يُخترع رقم مادة: كل استشهاد يُقرأ من المجموعة مباشرة.', 'Article numbers are those of the published text. No article number is invented: every citation is read straight from the corpus.')}</p>
      </div>
    </div>`);
}

/* ------------------------------------------------------------------ users (admin) */
let ADMIN_Q = '';
let ADMIN_SORT = 'desc';
const countryName = (c) => {
  if (!c) return '';
  try { return new Intl.DisplayNames([isAR() ? 'ar' : 'en'], { type: 'region' }).of(String(c).toUpperCase()) || c; } catch (e) { return c; }
};
const place = (city, country) => {
  const parts = [city, countryName(country)].filter((x) => x && String(x).trim());
  return parts.length ? parts.join(' · ') : '—';
};
async function renderUsers() {
  const data = await api('/api/admin/users');
  const all = data.users || [];
  const totals = data.totals || {};
  const q = ADMIN_Q.trim().toLowerCase();
  const rows = all
    .filter((u) => !q || String(u.email || '').toLowerCase().includes(q) || String(u.name || '').toLowerCase().includes(q))
    .sort((a, b) => (ADMIN_SORT === 'desc' ? String(b.created_at || '').localeCompare(String(a.created_at || '')) : String(a.created_at || '').localeCompare(String(b.created_at || ''))));
  const kpi = (v, l) => `<div class="card kpi"><div class="v">${num(v)}</div><div class="l">${l}</div></div>`;
  renderShell(`
    <div class="stack">
      <div class="card"><div class="card-pad stack" style="gap:8px">
        <span class="muted small">${pick('كل حساب مسجَّل، ودوره، وعدده من المستندات والقضايا والمذكرات والأعضاء، ومساحة العمل التي ينتمي إليها.', 'Every registered account with its role, its counts of documents, cases, memos and members, and the workspace it belongs to.')}</span>
        <span class="tiny muted">${pick('حدود هذه الصفحة: المشرف يرى الحسابات والأدوار والأعداد وأماكن التسجيل فقط. لا يظهر نص أي مستند، ولا أي تحليل، ولا بيانات أي عميل.', 'Boundary of this page: the admin sees accounts, roles, counts and sign-up places only. No document text, no analysis and no client details are ever shown here.')}</span>
        <span class="tiny muted">${pick('يُسجَّل بلد ومدينة التسجيل وآخر دخول من ترويسات الشبكة التي يرسلها مزوّد الخدمة. لا نحفظ عنوان IP، ولا تظهر هذه البيانات لأحد غير المشرف.', 'Country and city are recorded at sign-up and at each sign-in from the network headers the provider sends. No IP address is stored, and this data is shown to no one but the admin.')}</span>
      </div></div>
      <div class="grid g4">
        ${kpi(totals.accounts, pick('الحسابات', 'Accounts'))}
        ${kpi(totals.workspaces, pick('مساحات العمل', 'Workspaces'))}
        ${kpi(totals.documents, pick('المستندات', 'Documents'))}
        ${kpi(totals.cases, pick('القضايا', 'Cases'))}
      </div>
      <div class="card">
        <div class="card-head">
          <h2>${t('members')}</h2>
          <div class="row" style="gap:8px;align-items:center">
            <input class="input" id="adminQ" placeholder="${pick('ابحث بالبريد أو الاسم', 'Search by email or name')}" value="${esc(ADMIN_Q)}" style="width:220px">
            <button class="btn ghost sm" id="adminSort">${ADMIN_SORT === 'desc' ? pick('الأحدث أولًا', 'Newest first') : pick('الأقدم أولًا', 'Oldest first')}</button>
            <span class="hint">${num(rows.length)} / ${num(all.length)}</span>
          </div>
        </div>
        <div class="admin-scroll">
        <table class="tbl admin-tbl">
          <thead><tr>
            <th>${t('name')}</th><th>${t('email')}</th><th>${t('role')}</th>
            <th>${pick('التسجيل', 'Signed up')}</th><th>${pick('آخر دخول', 'Last sign-in')}</th>
            <th>${pick('مساحة العمل', 'Workspace')}</th>
            <th>${pick('مستندات', 'Docs')}</th><th>${pick('قضايا', 'Cases')}</th><th>${pick('مذكرات', 'Memos')}</th><th>${pick('أعضاء', 'Members')}</th>
            <th>${pick('الحالة', 'Status')}</th><th>${pick('إجراء', 'Action')}</th>
          </tr></thead>
          <tbody>${rows.map((u) => `<tr class="${u.disabled_at ? 'off' : ''}">
            <td class="nm">${esc(u.name)}</td>
            <td class="tiny em" dir="ltr">${esc(u.email)}</td>
            <td><select class="select" data-user="${u.id}" style="width:auto">${['admin', 'lawyer', 'researcher'].map((r) => `<option value="${r}" ${u.role === r ? 'selected' : ''}>${roleLabel(r)}</option>`).join('')}</select></td>
            <td class="tiny muted">${esc(dstr(u.created_at))}<br><span class="tiny">${esc(place(u.signup_city, u.signup_country))}</span></td>
            <td class="tiny muted">${esc(u.last_login_at ? String(u.last_login_at).slice(0, 16).replace('T', ' ') : '—')}<br><span class="tiny">${esc(u.last_login_at ? place(u.last_city, u.last_country) : '—')}</span></td>
            <td class="tiny">${esc(u.workspace_name || '—')}</td>
            <td class="num">${num(u.documents)}</td>
            <td class="num">${num(u.cases)}</td>
            <td class="num">${num(u.memos)}</td>
            <td class="num">${num(u.workspace_count)}</td>
            <td>${u.disabled_at ? `<span class="chip">${pick('موقوف', 'Disabled')}</span>` : `<span class="chip low">${pick('نشط', 'Active')}</span>`}</td>
            <td>${u.id === (ME && ME.id) ? `<span class="tiny muted">${pick('حسابك', 'Your account')}</span>` : (u.disabled_at
              ? `<button class="btn ghost sm" data-enable="${u.id}">${pick('إعادة تفعيل', 'Re-enable')}</button>`
              : `<button class="btn ghost sm" data-disable="${u.id}">${pick('إيقاف', 'Disable')}</button>`)}</td>
          </tr>`).join('')}</tbody>
        </table>
        </div>
      </div>
    </div>`);
  const qEl = $('#adminQ');
  if (qEl) {
    qEl.addEventListener('input', () => { ADMIN_Q = qEl.value; renderUsers(); });
    qEl.focus();
    qEl.setSelectionRange(qEl.value.length, qEl.value.length);
  }
  const sortBtn = $('#adminSort');
  if (sortBtn) sortBtn.addEventListener('click', () => { ADMIN_SORT = ADMIN_SORT === 'desc' ? 'asc' : 'desc'; renderUsers(); });
  $$('[data-user]').forEach((sel) => sel.addEventListener('change', async () => {
    await api('/api/admin/users/' + sel.dataset.user, { method: 'PATCH', body: { role: sel.value } });
    toast(t('saved')); renderUsers();
  }));
  $$('[data-disable]').forEach((b) => b.addEventListener('click', async () => {
    if (!confirm(pick('إيقاف هذا الحساب؟ لن يستطيع تسجيل الدخول، وبياناته تبقى كما هي.', 'Disable this account? It will not be able to sign in, and its data stays untouched.'))) return;
    const r = await api('/api/admin/users/' + b.dataset.disable + '/disable', { method: 'POST', body: {} }).catch((e) => ({ error: String(e.message || e) }));
    toast(r && r.error ? pick('تعذّر الإيقاف: ', 'Could not disable: ') + r.error : pick('تم إيقاف الحساب', 'Account disabled'));
    renderUsers();
  }));
  $$('[data-enable]').forEach((b) => b.addEventListener('click', async () => {
    await api('/api/admin/users/' + b.dataset.enable + '/enable', { method: 'POST', body: {} }).catch(() => {});
    toast(pick('تمت إعادة التفعيل', 'Account re-enabled'));
    renderUsers();
  }));
}

/* ------------------------------------------------------------------ data handling page (public) */
function renderPrivacyPage() {
  document.documentElement.dir = isAR() ? 'rtl' : 'ltr';
  document.documentElement.lang = LANG;
  document.title = `LegalMind AI - ${pick('كيف تُعالج بياناتك', 'How your data is handled')}`;
  const S = isAR() ? [
    ['ما يُخزَّن', 'النص المستخرج من مستنداتك فقط، مع اسم المستند وعدد الكلمات. الملف الأصلي لا يُرفع إلى أي خادم: التحويل إلى نص وOCR يحدثان داخل متصفحك.'],
    ['أين يُخزَّن', 'في قاعدة بيانات Cloudflare D1 مرتبطة بحسابك، ونص المستند مشفّر بمفتاح AES-256-GCM خاص بحسابك. المفتاح نفسه محفوظ مشفّرًا مرتين: مرة بمفتاح مشتق من كلمة مرورك، ومرة بمفتاح مشتق من جلسة الدخول الحالية.'],
    ['من يمكنه قراءته', 'أنت فقط أثناء جلوسك على حسابك. لا يقرأه مدير النظام: لوحة المستخدمين تعرض الحسابات والأدوار فقط. ومن يملك نسخة من قاعدة البيانات دون كلمة مرورك أو جلستك لا يستطيع فك التشفير.'],
    ['ما يُرسل إلى مزوّد النموذج', 'عند التحليل أو السؤال يُرسل نص المستند أو سؤالك إلى Cloudflare Workers AI لتوليد الملخص أو الإجابة. تذكر Cloudflare عدم الاحتفاظ بالمدخلات أو المخرجات بعد تنفيذ الطلب، وعدم استخدام المحتوى لتدريب النماذج.'],
    ['ما لا نفعله', 'لا توجد أدوات تحليلات أو تتبّع خارجية، ولا سجلات للطلبات تحتوي نصًا.'],
    ['الحذف', 'حذف المستند يمحو نصه وتحليله وملاحظاته فورًا. وحذف الحساب يمحو كل صفوفك: العملاء والقضايا والمهام والمستندات والتحليلات والبحث.'],
    ['حدود هذه المرحلة', 'المنصة في مرحلة تجريبية ولا توجد اتفاقية معالجة بيانات رسمية. الملخصات والملاحظات المشتقة من التحليل ما زالت مخزّنة غير مشفّرة. لذلك: احجب أو استبدل بيانات العملاء الحقيقية قبل الرفع، ولا ترفع ملفات لا يجوز لك مشاركتها.'],
  ] : [
    ['What is stored', 'Only the text extracted from your documents, with the document name and word count. The original file is never uploaded: parsing and OCR happen inside your browser.'],
    ['Where it is stored', 'In a Cloudflare D1 database tied to your account, with the document text encrypted using an AES-256-GCM key unique to your account. That key is itself stored encrypted twice: once under a key derived from your password, once under a key derived from your current session.'],
    ['Who can read it', 'Only you, while signed in. The administrator cannot: the users page shows accounts and roles only. Anyone holding a copy of the database without your password or your session cannot decrypt it.'],
    ['What goes to the model provider', 'For an analysis or a question, the document text or your question is sent to Cloudflare Workers AI to produce the summary or answer. Cloudflare states that inputs and outputs are not retained after the request completes and that content is not used to train models.'],
    ['What we do not do', 'No third-party analytics or tracking, and no request logs containing your text.'],
    ['Deletion', 'Deleting a document erases its text, analysis and findings immediately. Deleting your account erases every row you own: clients, cases, tasks, documents, analyses and searches.'],
    ['Limits of this stage', 'This is a demo-stage platform with no formal data processing agreement. The summaries and findings derived from an analysis are still stored unencrypted. So: redact or replace real client details before uploading, and do not upload files you are not entitled to share.'],
  ];
  $('#app').className = 'auth-root';
  $('#app').innerHTML = `
    <div class="top-strip">${pick('تطوير <a href="' + PORTFOLIO + '" target="_blank" rel="noopener">المهندس محمود المليجي</a>', 'Developed by <a href="' + PORTFOLIO + '" target="_blank" rel="noopener">Eng. Mahmoud Elmeligy</a>')}</div>
    <div class="privacy-page">
      <div class="row" style="justify-content:space-between;align-items:center">
        <div class="brand"><div class="brand-mark">${icon('risk')}</div><div><div class="brand-name">LegalMind AI</div><div class="brand-sub">${t('brandSub')}</div></div></div>
        <div class="row"><button class="theme-btn" id="themeBtn">${document.documentElement.dataset.theme === 'dark' ? '☀' : '☾'}</button>
        <button class="btn ghost sm" id="backHome">${pick('رجوع', 'Back')}</button></div>
      </div>
      <h1>${pick('كيف تُعالج بياناتك', 'How your data is handled')}</h1>
      <div class="stack" style="gap:14px;margin-top:14px">
        ${S.map(([h, b]) => `<div class="card card-pad"><div class="eyebrow">${esc(h)}</div><p class="small" style="margin-top:6px">${esc(b)}</p></div>`).join('')}
      </div>
      <div class="tiny muted" style="margin-top:14px">${pick('أداة بحث وإنتاجية، وليست استشارة قانونية.', 'A research and productivity tool, not legal advice.')}</div>
    </div>`;
  $('#themeBtn').addEventListener('click', toggleTheme);
  $('#backHome').addEventListener('click', () => { location.hash = '#/assistant'; render(); });
}

/* ------------------------------------------------------------------ router + boot */
async function render() {
  if ((location.hash || '').replace('#/', '') === 'privacy') return renderPrivacyPage();
  if (!ME) {
    try { const me = await api('/api/me'); ME = me.user; await refreshWorkspace(); }
    catch (e) { ME = null; return renderAuth(); }
  }
  const allowed = NAV.find((n) => n.key === ROUTE);
  if (!allowed || !allowed.roles.includes(ME.role)) ROUTE = NAV.find((n) => n.roles.includes(ME.role)).key;
  try {
    if (ROUTE === 'assistant') return renderAssistant();
    if (ROUTE === 'documents') return renderDocuments();
    if (ROUTE === 'search') return renderSearch();
    if (ROUTE === 'memos') return renderMemos();
    if (ROUTE === 'cases') return renderCases();
    if (ROUTE === 'clients') return renderClients();
    if (ROUTE === 'risk') return renderRisk();
    if (ROUTE === 'team') return renderTeam();
    if (ROUTE === 'audit') return renderAudit();
    if (ROUTE === 'analytics') return renderAnalytics();
    if (ROUTE === 'corpus') return renderCorpus();
    if (ROUTE === 'users') return renderUsers();
  } catch (e) {
    if (String(e.message) === 'unauthorized') { ME = null; return renderAuth(); }
    renderShell(`<div class="card card-pad"><p class="muted">${pick('حدث خطأ في تحميل القسم.', 'Something went wrong loading this section.')} <code class="tiny">${esc(e.message)}</code></p></div>`);
  }
}
window.addEventListener('hashchange', () => { ROUTE = location.hash.replace('#/', '') || 'assistant'; render(); });
initTheme();
render();

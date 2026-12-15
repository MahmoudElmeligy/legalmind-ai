import fs from 'node:fs';
const RAW1 = JSON.parse(fs.readFileSync('/tmp/corpus_raw/batch1.json', 'utf8'));
const RAW2 = JSON.parse(fs.readFileSync('/tmp/corpus_raw/batch2.json', 'utf8'));
const RAW3 = fs.existsSync('/tmp/corpus_raw/batch3.json') ? JSON.parse(fs.readFileSync('/tmp/corpus_raw/batch3.json', 'utf8')) : [];
const CHARS_PER_PAGE = 1700;
const UNITS = {'الأولى':1,'الأول':1,'الحادية':1,'الحادي':1,'الثانية':2,'الثاني':2,'الثالثة':3,'الثالث':3,'الرابعة':4,'الرابع':4,'الخامسة':5,'الخامس':5,'السادسة':6,'السادس':6,'السابعة':7,'السابع':7,'الثامنة':8,'الثامن':8,'التاسعة':9,'التاسع':9,'العاشرة':10,'العاشر':10,'العشرون':20,'العشرين':20,'الثلاثون':30,'الثلاثين':30,'الأربعون':40,'الأربعين':40,'الخمسون':50,'الخمسين':50,'الستون':60,'الستين':60,'السبعون':70,'السبعين':70,'الثمانون':80,'الثمانين':80,'التسعون':90,'التسعين':90,'المائة':100,'مائة':100,'المائتان':200,'المائتين':200,'الثلاثمائة':300,'الألف':1000,'عشرة':10,'عشر':10,'الحادى':1,'الثانى':2,'الثالث':3};
const ORD_WORDS = Object.keys(UNITS).sort((a,b)=>b.length-a.length);
function ordinalToInt(phrase){
  const parts = phrase.split(/\s+و\s*|\s+وال/).map(s=>s.trim()).filter(Boolean);
  let t=0; for(const p of parts){ if(UNITS[p]==null) return null; t+=UNITS[p]; } return t||null;
}
const ORD_ALT = ORD_WORDS.join('|');
const RE_ART = new RegExp(
  '(?:^|[\\s>(])مادة\\s*\\[\\s*([0-9\u0660-\u0669]+)\\s*\\]' +
  '|(?:^|[\\s>(])المادة\\s*[([\\s]?\\s*([0-9\u0660-\u0669]+|' + ORD_ALT + '(?:\\s+و\\s*(?:' + ORD_ALT + '))*)' +
  '|(?:^|[\\s>(])مادة\\s+([0-9\u0660-\u0669]+)\\s*(?:[-–—:]|$)',
  'g');
function clean(raw){
  let t=raw.replace(/\r/g,'');
  t=t.replace(/!\[[^\]]*\]\([^)]*\)/g,' ');
  t=t.replace(/\[([^\]]*)\]\([^)]*\)/g,'$1');
  t=t.replace(/^\s*\|.*$/gm,' ');
  t=t.replace(/^.*ويكي مصدر\s*$/gm,' ');
  t=t.replace(/^\s*-{3,}\s*$/gm,' ');
  t=t.replace(/[ \t\u00a0]+/g,' ');
  t=t.replace(/\n{2,}/g,'\n');
  return t.trim();
}
function stripHeads(b){return b.split('\n').filter(l=>!/^\s*#{1,6}/.test(l)).join(' ').replace(/\s+/g,' ').trim();}
const arDigits = s => s.replace(/[\u0660-\u0669]/g, d => String('\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669'.indexOf(d)));
function parseNum(label){
  const t=String(label).trim();
  const m=t.match(/[0-9\u0660-\u0669]+/);
  if(m) return parseInt(arDigits(m[0]),10);
  return ordinalToInt(t);
}
function splitByHeadings(text){
  const lines=text.split('\n');
  const out=[]; let cur=null;
  for(const line of lines){
    const h=line.match(/^#{1,6}\s*(.*)$/);
    if(h && /مادة/.test(h[1])){
      if(cur) out.push(cur);
      const num=parseNum(h[1]);
      cur={n:num, x:/مكرر/.test(h[1])?'مكرر':undefined, buf:[]};
    } else if(cur){
      cur.buf.push(line);
    }
  }
  if(cur) out.push(cur);
  return out.filter(a=>a.n!=null).map(a=>({n:a.n,x:a.x,t:stripHeads(a.buf.join(' '))})).filter(a=>a.t.length>30);
}
function splitInline(text){
  const marks=[]; let m; RE_ART.lastIndex=0;
  while((m=RE_ART.exec(text))){
    const label=m[1]||m[2]||m[3];
    const num=parseNum(label);
    if(num==null) continue;
    marks.push({index:m.index,end:m.index+m[0].length,num});
  }
  const kept=[]; let last=0;
  for(let i=0;i<marks.length;i++){
    const mk=marks[i];
    const nextStart=i+1<marks.length?marks[i+1].index:text.length;
    const bodyLen=nextStart-mk.end;
    if(kept.length===0){
      if(mk.num===1 && bodyLen>35){ kept.push(mk); last=1; }
    } else if(mk.num===last+1 || (mk.num===1 && last>=1 && bodyLen>120)){
      kept.push(mk); last=mk.num;
    }
  }
  const out=[];
  for(let i=0;i<kept.length;i++){
    const stop=i+1<kept.length?kept[i+1].index:text.length;
    let body=text.slice(kept[i].end,stop).trim().replace(/^[\s:：\-–.]+/,'').trim();
    if(body.length<30) continue;
    out.push({n:kept[i].num,t:stripHeads(body)});
  }
  return out;
}
function splitLoose(text){
  const marks=[]; let m; RE_ART.lastIndex=0;
  while((m=RE_ART.exec(text))){
    const label=m[1]||m[2]||m[3];
    const num=parseNum(label);
    if(num==null) continue;
    const atLineStart = m.index===0 || /\n/.test(text.slice(Math.max(0,m.index-1), m.index));
    marks.push({index:m.index,end:m.index+m[0].length,num,atLineStart});
  }
  const kept=[]; const seen=new Set();
  for(const mk of marks){
    if(!mk.atLineStart && mk.num!==1) continue;
    if(seen.has(mk.num)) continue;
    seen.add(mk.num); kept.push(mk);
  }
  const out=[];
  for(let i=0;i<kept.length;i++){
    const stop=i+1<kept.length?kept[i+1].index:text.length;
    let body=text.slice(kept[i].end,stop).trim().replace(/^[\s:：\-–.]+/,'').trim();
    if(body.length<30) continue;
    out.push({n:kept[i].num,t:stripHeads(body)});
  }
  return out;
}
function splitArticles(text){
  const headingCount=(text.match(/^#{1,6}\s*[^\n]*مادة[^\n]*/gm)||[]).length;
  const primary = headingCount>=15 ? splitByHeadings(text) : splitInline(text);
  if(primary.length>=8) return primary;
  const loose = splitLoose(text);
  return loose.length>primary.length ? loose : primary;
}
function paginate(a){let page=1,used=0;for(const x of a){if(used>0&&used+x.t.length>CHARS_PER_PAGE){page+=1;used=0;}x.p=page;used+=x.t.length;}}
const DOCS=[
 {src:RAW2[0],id:'eg-penal-58-1937',title_ar:'قانون العقوبات المصري',title_en:'Egyptian Penal Code',ref_ar:'قانون رقم 58 لسنة 1937',ref_en:'Law No. 58 of 1937',category:'criminal',category_ar:'قانون جنائي',category_en:'Criminal law',year:1937,source_url:'https://ar.wikisource.org/wiki/نصوص_قانون_العقوبات_(eg)',source_name_ar:'ويكي مصدر — نصوص قانون العقوبات',source_name_en:'Arabic Wikisource — Penal Code'},
 {src:RAW1[1],id:'eg-labour-14-2025',title_ar:'قانون العمل',title_en:'Egyptian Labour Law',ref_ar:'قانون رقم 14 لسنة 2025',ref_en:'Law No. 14 of 2025',category:'labour',category_ar:'قانون العمل',category_en:'Labour law',year:2025,source_url:'https://ar.wikisource.org/wiki/قانون_العمل_14_لسنة_2025_-_مصر',source_name_ar:'ويكي مصدر — قانون العمل 14/2025',source_name_en:'Arabic Wikisource — Labour Law 14/2025'},
 {src:RAW1[2],id:'eg-rent-49-1977',title_ar:'قانون إيجار الأماكن',title_en:'Law on the Lease of Premises',ref_ar:'قانون رقم 49 لسنة 1977',ref_en:'Law No. 49 of 1977',category:'property',category_ar:'إيجار عقاري',category_en:'Property & rent',year:1977,source_url:'https://ar.wikisource.org/wiki/قانون_49_لسنة_1977_بشأن_إيجار_الأماكن/_مصر',source_name_ar:'ويكي مصدر — قانون إيجار الأماكن',source_name_en:'Arabic Wikisource — Lease Law'},
 {src:RAW1[3],id:'eg-constitution-2014',title_ar:'دستور جمهورية مصر العربية',title_en:'Constitution of the Arab Republic of Egypt',ref_ar:'دستور 2014',ref_en:'Constitution of 2014',category:'constitutional',category_ar:'قانون دستوري',category_en:'Constitutional law',year:2014,source_url:'https://ar.wikisource.org/wiki/دستور_جمهورية_مصر_العربية_(2014)',source_name_ar:'ويكي مصدر — دستور 2014',source_name_en:'Arabic Wikisource — Constitution 2014'},
 {src:RAW3[1],id:'eg-social-insurance-148-2019',title_ar:'قانون التأمينات الاجتماعية والمعاشات',title_en:'Social Insurance and Pensions Law',ref_ar:'قانون رقم 148 لسنة 2019',ref_en:'Law No. 148 of 2019',category:'labour',category_ar:'تأمينات اجتماعية',category_en:'Social insurance',year:2019,source_url:'https://ar.wikisource.org/wiki/قانون_148_لسنة_2019_قانون_التأمينات_الاجتماعية_والمعاشات_(مصر)',source_name_ar:'ويكي مصدر — قانون التأمينات 148/2019',source_name_en:'Arabic Wikisource — Social Insurance Law'},
 {src:RAW2[2],id:'eg-fraud-281-1994',title_ar:'قانون قمع الغش والتدليس',title_en:'Law on Suppression of Fraud and Deceit',ref_ar:'قانون رقم 281 لسنة 1994',ref_en:'Law No. 281 of 1994',category:'commercial',category_ar:'قانون تجاري',category_en:'Commercial law',year:1994,source_url:'https://ar.wikisource.org/wiki/قانون_رقم_281_لسنة_1994_بشأن_قمع_الغش_والتدليس_(مصر)',source_name_ar:'ويكي مصدر — قانون قمع الغش 281/1994',source_name_en:'Arabic Wikisource — Fraud Law'},
 {src:RAW3[2],id:'eg-building-119-2008',title_ar:'قانون البناء الموحد',title_en:'Unified Building Code',ref_ar:'قانون رقم 119 لسنة 2008',ref_en:'Law No. 119 of 2008',category:'property',category_ar:'تنظيم بناء',category_en:'Construction & zoning',year:2008,source_url:'https://ar.wikisource.org/wiki/قانون_البناء_الموحد_119_لسنة_2008_(مصر)',source_name_ar:'ويكي مصدر — قانون البناء الموحد',source_name_en:'Arabic Wikisource — Building Code'},
 {src:RAW2[3],id:'eg-economic-zones-82-2002',title_ar:'قانون المناطق الاقتصادية ذات الطبيعة الخاصة',title_en:'Special Economic Zones Law',ref_ar:'قانون رقم 82 لسنة 2002',ref_en:'Law No. 82 of 2002',category:'investment',category_ar:'استثمار',category_en:'Investment',year:2002,source_url:'https://ar.wikisource.org/wiki/قانون_82_لسنة_2002_-_مصر',source_name_ar:'ويكي مصدر — قانون 82 لسنة 2002',source_name_en:'Arabic Wikisource — Law 82/2002'},
 {src:RAW3[0],id:'eg-civil-procedure-13-1968',title_ar:'قانون المرافعات المدنية والتجارية',title_en:'Civil and Commercial Procedure Code',ref_ar:'قانون رقم 13 لسنة 1968',ref_en:'Law No. 13 of 1968',category:'procedure',category_ar:'قانون المرافعات',category_en:'Civil procedure',year:1968,source_url:'https://ar.wikisource.org/wiki/قانون_13_لسنة_1968_بإصدار_قانون_المرافعات_المدنية_والتجارية/_مصر',source_name_ar:'ويكي مصدر — قانون المرافعات 13/1968',source_name_en:'Arabic Wikisource — Civil Procedure Code'},
];
const docs=[],articles=[];
for(const cfg of DOCS){
  const text=clean(cfg.src.text||'');
  const arts=splitArticles(text);
  if(arts.length<8){console.error('SKIP (too few articles)',cfg.id,arts.length);continue;}
  const truncated=(cfg.src.text||'').length>=49990; if(truncated&&arts.length>3) arts.pop();
  paginate(arts);
  const docIndex=docs.length;
  for(const a of arts) articles.push(a.x?{d:docIndex,n:a.n,p:a.p,t:a.t,x:a.x}:{d:docIndex,n:a.n,p:a.p,t:a.t});
  docs.push({id:cfg.id,title_ar:cfg.title_ar,title_en:cfg.title_en,ref_ar:cfg.ref_ar,ref_en:cfg.ref_en,category:cfg.category,category_ar:cfg.category_ar,category_en:cfg.category_en,year:cfg.year,jurisdiction:'مصر',jurisdiction_en:'Egypt',source_url:cfg.source_url,source_name_ar:cfg.source_name_ar,source_name_en:cfg.source_name_en,articles:arts.length,pages:arts.length?arts[arts.length-1].p:0,chars:arts.reduce((s,a)=>s+a.t.length,0)});
  console.log(cfg.id.padEnd(30),'arts',String(arts.length).padStart(4),'pages',String(docs[docs.length-1].pages).padStart(3),'chars',docs[docs.length-1].chars);
}
const corpus={generated:new Date().toISOString().slice(0,10),note_ar:'نصوص قانونية منشورة علنًا (ويكي مصدر). أرقام الصفحات تشير إلى ترقيم النسخة المضمّنة في هذا العرض.',note_en:'Publicly published legal texts (Arabic Wikisource). Page numbers refer to the pagination of the bundled copy.',docs,articles};
fs.mkdirSync('/downloads/legalmind/public/data',{recursive:true});
fs.writeFileSync('/downloads/legalmind/public/data/corpus.json',JSON.stringify(corpus));
fs.mkdirSync('/downloads/legalmind/src',{recursive:true});
fs.writeFileSync('/downloads/legalmind/src/corpus.js','// generated by scripts/build-corpus.mjs - do not edit\nexport default '+JSON.stringify(corpus)+';\n');
console.log('TOTAL docs',docs.length,'articles',articles.length,'bytes',fs.statSync('/downloads/legalmind/public/data/corpus.json').size);
for(const idx of [0,20,120,300,420,600]) if(articles[idx]) console.log('SAMPLE',idx,JSON.stringify(articles[idx]).slice(0,200));

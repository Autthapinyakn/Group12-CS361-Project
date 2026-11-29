// Page script for program.html (moved out of the HTML so the Content-Security-Policy can forbid inline scripts).
import { initLayout } from '../layout.js';
import { apiGet, errorMessage, CURRICULA } from '../api.js';
import { h, icon, setStatus, formatCredits, formatDateTime, chipGroup } from '../ui.js';
import { openCourse } from '../courseInfo.js';

initLayout();
const $ = (id) => document.getElementById(id);
const SEM = { 1: 'ภาคเรียนที่ 1', 2: 'ภาคเรียนที่ 2', 3: 'ภาคฤดูร้อน' };
const params = new URLSearchParams(location.search);
const state = { curricula: [], code: null, plan: null, year: 'all', entries: [], courseById: new Map() };

function staleNotice(cachedAt) {
  setStatus($('stale-status'), 'warn', 'แสดงข้อมูลที่บันทึกไว้ล่าสุด',
    `ขณะนี้เชื่อมต่อระบบไม่ได้ ข้อมูลเป็นชุดที่โหลดไว้เมื่อ ${formatDateTime(new Date(cachedAt).toISOString())}`);
}

async function init() {
  const [cur, courses] = await Promise.allSettled([
    apiGet('/curricula', { cacheKey: 'curricula' }),
    apiGet('/courses', { cacheKey: 'courses' }),
  ]);
  if (cur.status === 'fulfilled') {
    state.curricula = cur.value.data;
    if (cur.value.stale) staleNotice(cur.value.cachedAt);
  } else {
    state.curricula = CURRICULA.map((c) => ({ ...c, plans: [] }));
    setStatus($('plan-status'), 'danger', 'โหลดรายชื่อหลักสูตรไม่สำเร็จ', errorMessage(cur.reason));
  }
  if (courses.status === 'fulfilled') courses.value.data.forEach((c) => state.courseById.set(c.id, c));
  const wanted = params.get('curriculum');
  state.code = state.curricula.some((c) => c.code === wanted) ? wanted : state.curricula[0]?.code;
  chipGroup($('curriculum-chips'), state.curricula.map((c) => ({ value: c.code, label: c.name })), state.code, (v) => {
    state.code = v;
    history.replaceState(null, '', `?curriculum=${v}`);
    loadCurriculum();
  }, 'หลักสูตร');
  chipGroup($('year-chips'), [{ value: 'all', label: 'ทุกชั้นปี' }, ...[1, 2, 3, 4].map((y) => ({ value: String(y), label: `ปี ${y}` }))],
    'all', (v) => { state.year = v; renderTerms(); }, 'ชั้นปี');
  await loadCurriculum();
}

async function loadCurriculum() {
  const cur = state.curricula.find((c) => c.code === state.code);
  const plans = cur?.plans ?? [];
  state.plan = plans.includes(state.plan) ? state.plan : plans[0] ?? null;
  $('plan').replaceChildren(...plans.map((p) => h('option', { value: p }, p)));
  if (state.plan) $('plan').value = state.plan;
  $('terms').replaceChildren(h('div', { class: 'card' }, h('div', { class: 'skeleton' })));
  $('plan-status').hidden = true;
  loadRequirements();
  try {
    const res = await apiGet(`/curriculum/${encodeURIComponent(state.code)}`, { cacheKey: `curriculum.${state.code}` });
    if (res.stale) staleNotice(res.cachedAt);
    state.entries = res.data;
  } catch (err) {
    state.entries = [];
    setStatus($('plan-status'), 'danger', 'โหลดแผนการเรียนไม่สำเร็จ', errorMessage(err));
  }
  renderTerms();
}

function renderTerms() {
  const rows = state.entries.filter((e) => e.plan === state.plan && (state.year === 'all' || String(e.year) === state.year));
  const terms = new Map();
  for (const e of rows) {
    const key = `${e.year}-${e.semester}`;
    if (!terms.has(key)) terms.set(key, { year: e.year, semester: e.semester, items: [] });
    terms.get(key).items.push(e);
  }
  // A choice slot counts once per term, so credits = non-choice courses + one course per slot.
  const termCredits = (items) => {
    const seen = new Set();
    return items.reduce((sum, e) => {
      if (e.choiceSlot === null) return sum + Number(e.course.credits);
      if (seen.has(e.choiceSlot)) return sum;
      seen.add(e.choiceSlot);
      return sum + Number(e.course.credits);
    }, 0);
  };
  const ordered = [...terms.values()].sort((a, b) => a.year - b.year || a.semester - b.semester);
  $('plan-total').textContent = ordered.length
    ? `รวม ${formatCredits(ordered.reduce((s, t) => s + termCredits(t.items), 0))} หน่วยกิต${state.year === 'all' ? ' ตลอดหลักสูตร' : ` ในปี ${state.year}`}`
    : '';
  if (!ordered.length) {
    $('terms').replaceChildren(h('div', { class: 'empty' }, icon('folder-open'), 'ไม่พบรายวิชาในแผนนี้'));
    return;
  }
  const termCard = (t) => h('article', { class: 'term-card' },
    h('div', { class: 'term-card__head' }, h('span', {}, `ปี ${t.year} · ${SEM[t.semester]}`), h('span', {}, `${formatCredits(termCredits(t.items))} หน่วยกิต`)),
    h('ul', {}, ...t.items
      .sort((a, b) => (a.choiceSlot ?? 0) - (b.choiceSlot ?? 0) || a.course.code.localeCompare(b.course.code))
      .map((e) => h('li', { class: e.choiceSlot ? 'is-choice' : null },
        h('button', { type: 'button', class: 'tree-toggle code', onclick: () => openCourse(e.course, state.courseById, [['ปี / ภาคในแผน', `ปี ${e.year} ${SEM[e.semester]}`]]) }, e.course.code),
        h('span', {}, e.course.nameTh, e.choiceSlot ? h('span', { class: 'small muted' }, ' (เลือก 1 วิชา)') : null),
        h('span', { class: 'small' }, formatCredits(e.course.credits))))));
  // One row per study year: two terms side by side, three when the year has a summer term.
  const years = [...new Set(ordered.map((t) => t.year))];
  $('terms').replaceChildren(...years.map((y) => {
    const terms = ordered.filter((t) => t.year === y);
    return h('div', { class: 'year-row', style: `--cols: ${Math.max(2, terms.length)}` }, ...terms.map(termCard));
  }));
}

// ---------- graduation requirements (FR1, public, no personal data) ----------
async function loadRequirements() {
  $('req-status').hidden = true;
  $('req-body').replaceChildren(h('div', { class: 'skeleton' }));
  try {
    const { data } = await apiGet(`/curriculum/${encodeURIComponent(state.code)}/requirements`, { cacheKey: `requirements.${state.code}` });
    renderRequirements(data);
    // Deep link from other pages (program.html#requirements) once the content has its height.
    if (location.hash === '#requirements' && !state.scrolled) {
      state.scrolled = true;
      $('requirements').scrollIntoView();
    }
  } catch (err) {
    $('req-body').replaceChildren();
    setStatus($('req-status'), 'danger', 'โหลดเงื่อนไขการสำเร็จการศึกษาไม่สำเร็จ', errorMessage(err));
  }
}

function ruleText(rule) {
  if (!rule) return [];
  const out = [];
  if (rule.minGrade) out.push(`ต้องได้เกรดไม่ต่ำกว่า ${rule.minGrade.grade} ในวิชา ${rule.minGrade.courses.join(', ')}`);
  if (rule.minAverage) out.push(`ค่าเฉลี่ยของ ${rule.minAverage.courses.length} วิชาไม่ต่ำกว่า ${Number(rule.minAverage.value).toFixed(2)}`);
  return out;
}

function renderRequirements(req) {
  if (!req.categories.length || req.minTotalCredits === null) {
    $('req-body').replaceChildren(h('div', { class: 'alert alert--info' }, icon('circle-info'),
      h('div', {}, h('strong', {}, 'ยังไม่มีเงื่อนไขการสำเร็จการศึกษาของหลักสูตรนี้ในระบบ'),
        h('div', {}, 'กรุณาสอบถามเงื่อนไขจากสาขาวิชาโดยตรง'))));
    return;
  }
  const rows = [];
  const walk = (cats, level) => {
    for (const c of cats) {
      const id = `req-${c.code.replace(/\./g, '-')}`;
      const notes = [
        ...ruleText(c.rule),
        c.plan ? `สำหรับแผน${c.plan}` : null,
        c.isOptional ? 'ไม่บังคับ (ต้องครบหน่วยกิตหากต้องการรับวิชาโท)' : null,
        c.isCatchAll ? 'นับจากรายวิชาที่ผ่านและไม่ได้ถูกนับในหมวดอื่น ยกเว้นวิชาศึกษาทั่วไประดับ 100' : null,
      ].filter(Boolean);
      const courseList = h('ul', { class: 'course-list', id, hidden: true },
        ...c.courses.map((x) => h('li', {}, h('span', { class: 'code' }, x.code), h('span', {}, x.nameTh), h('span', { class: 'credits' }, `${formatCredits(x.credits)} หน่วยกิต`))));
      rows.push(h('tr', { class: `lvl-${Math.min(level, 4)}` },
        h('td', { class: 'code' }, c.code),
        h('td', {},
          h('div', { class: 'tree-name' }, c.name),
          ...notes.map((n) => h('div', { class: 'small muted' }, n)),
          c.courses.length ? h('button', {
            type: 'button', class: 'tree-toggle', 'aria-expanded': 'false', 'aria-controls': id,
            onclick: (e) => {
              const open = courseList.hidden;
              courseList.hidden = !open;
              e.currentTarget.setAttribute('aria-expanded', String(open));
              e.currentTarget.textContent = open ? 'ซ่อนรายวิชา' : `ดูรายวิชา (${c.courses.length})`;
            },
          }, `ดูรายวิชา (${c.courses.length})`) : null,
          courseList),
        h('td', { class: 'num' }, c.isOptional && level === 1 ? '-' : formatCredits(c.minCredits))));
      walk(c.children ?? [], level + 1);
    }
  };
  walk(req.categories, 1);
  $('req-body').replaceChildren(
    h('div', { class: 'stat-grid' },
      ...[
        ['หน่วยกิตรวมขั้นต่ำ', `${req.minTotalCredits} หน่วยกิต`],
        ['ค่าระดับเฉลี่ยสะสมขั้นต่ำ', Number(req.minGpax).toFixed(2)],
        ['ระยะเวลาการศึกษาสูงสุด', `${req.maxRegularSemesters} ภาคการศึกษาปกติ`],
        ['เงื่อนไขอื่น', 'ไม่มีหนี้สินค้างชำระกับมหาวิทยาลัย'],
      ].map(([label, value]) => h('div', { class: 'stat-group' }, h('div', { class: 'stat__label' }, label), h('div', { class: 'stat__value' }, value)))),
    h('div', { class: 'table-wrap' }, h('table', { class: 'table tree' },
      h('thead', {}, h('tr', {},
        h('th', { scope: 'col' }, 'หมวด'), h('th', { scope: 'col' }, 'รายละเอียด'), h('th', { scope: 'col', class: 'num' }, 'หน่วยกิตขั้นต่ำ'))),
      h('tbody', {}, ...rows))),
    h('p', { class: 'small muted' }, `อ้างอิง: ${req.source ?? 'มคอ.2'} · แต่ละหมวดนับหน่วยกิตจากรายวิชาที่ผ่านในหมวดนั้น วิชาเดียวอาจนับได้มากกว่าหนึ่งหมวด นักศึกษาตรวจสอบสถานะของตนเองได้ที่หน้า "ตรวจสอบการสำเร็จการศึกษา" หลังเข้าสู่ระบบ`));
}

$('plan').addEventListener('change', () => { state.plan = $('plan').value; renderTerms(); });
init();

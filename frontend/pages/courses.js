// Page script for courses.html (moved out of the HTML so the Content-Security-Policy can forbid inline scripts).
import { initLayout } from '../layout.js';
import { apiGet, errorMessage, CURRICULA } from '../api.js';
import { h, icon, setStatus, loadingRows, formatCredits, formatDateTime, chipGroup, debounce } from '../ui.js';
import { openCourse } from '../courseInfo.js';

initLayout();
const $ = (id) => document.getElementById(id);
const SEM = { 1: '1', 2: '2', 3: 'ฤดูร้อน' };
const state = { curricula: [], entries: [], electives: [], courseById: new Map(), year: 'all', plan: null };
const params = new URLSearchParams(location.search);

function staleNotice(cachedAt) {
  setStatus($('stale-status'), 'warn', 'แสดงข้อมูลที่บันทึกไว้ล่าสุด',
    `ขณะนี้เชื่อมต่อระบบไม่ได้ ข้อมูลด้านล่างเป็นชุดที่โหลดไว้เมื่อ ${formatDateTime(new Date(cachedAt).toISOString())} อาจไม่เป็นปัจจุบัน`);
}

// Clickable rows must also work from the keyboard: the code cell holds a real button.
const courseButton = (course, extra) => h('button', {
  type: 'button', class: 'tree-toggle code', onclick: (e) => { e.stopPropagation(); openCourse(course, state.courseById, extra); },
}, course.code);

async function init() {
  try {
    const [cur, courses] = await Promise.all([
      apiGet('/curricula', { cacheKey: 'curricula' }),
      apiGet('/courses', { cacheKey: 'courses' }),
    ]);
    if (cur.stale || courses.stale) staleNotice(cur.cachedAt ?? courses.cachedAt);
    state.curricula = cur.data;
    courses.data.forEach((c) => state.courseById.set(c.id, c));
  } catch (err) {
    state.curricula = CURRICULA.map((c) => ({ ...c, plans: [] }));
    setStatus($('plan-status'), 'danger', 'โหลดข้อมูลไม่สำเร็จ', errorMessage(err));
  }
  $('curriculum').replaceChildren(...state.curricula.map((c) => h('option', { value: c.code }, `${c.name}${c.year ? ` (หลักสูตร ${c.year})` : ''}`)));
  const wanted = params.get('curriculum');
  if (wanted && state.curricula.some((c) => c.code === wanted)) $('curriculum').value = wanted;
  if (params.get('q')) $('search').value = params.get('q');
  chipGroup($('year-chips'), [{ value: 'all', label: 'ทุกชั้นปี' }, ...[1, 2, 3, 4].map((y) => ({ value: String(y), label: `ปี ${y}` }))],
    state.year, (v) => { state.year = v; render(); }, 'ชั้นปี');
  await loadCurriculum();
}

async function loadCurriculum() {
  const code = $('curriculum').value;
  const cur = state.curricula.find((c) => c.code === code);
  $('hero-lead').textContent = `หลักสูตรวิทยาศาสตรบัณฑิต สาขาวิชาวิทยาการคอมพิวเตอร์ — ${cur?.name ?? code}`;
  const plans = cur?.plans ?? [];
  state.plan = plans.includes(state.plan) ? state.plan : plans[0] ?? null;
  chipGroup($('plan-chips'), plans.map((p) => ({ value: p, label: p })), state.plan, (v) => { state.plan = v; render(); }, 'แผน');
  $('entries').replaceChildren(...loadingRows(5));
  $('electives').replaceChildren(...loadingRows(4, 2));
  $('plan-status').hidden = true;
  $('elective-status').hidden = true;
  const [plan, electives] = await Promise.allSettled([
    apiGet(`/curriculum/${encodeURIComponent(code)}`, { cacheKey: `curriculum.${code}` }),
    apiGet(`/curriculum/${encodeURIComponent(code)}/electives`, { cacheKey: `electives.${code}` }),
  ]);
  if (plan.status === 'fulfilled') {
    state.entries = plan.value.data;
    if (plan.value.stale) staleNotice(plan.value.cachedAt);
  } else {
    state.entries = [];
    setStatus($('plan-status'), 'danger', 'โหลดแผนการเรียนไม่สำเร็จ', errorMessage(plan.reason));
  }
  if (electives.status === 'fulfilled') {
    state.electives = electives.value.data;
  } else {
    state.electives = [];
    setStatus($('elective-status'), 'danger', 'โหลดวิชาโทและวิชาเลือกไม่สำเร็จ', errorMessage(electives.reason));
  }
  render();
}

const matches = (course, q) => !q || course.code.toLowerCase().includes(q) || course.nameTh.toLowerCase().includes(q) || course.nameEn.toLowerCase().includes(q);

function render() {
  const q = $('search').value.trim().toLowerCase();
  const rows = state.entries
    .filter((e) => (!state.plan || e.plan === state.plan) && (state.year === 'all' || String(e.year) === state.year) && matches(e.course, q))
    .sort((a, b) => a.year - b.year || a.semester - b.semester || a.course.code.localeCompare(b.course.code));
  $('count').textContent = `พบ ${rows.length} รายวิชา`;
  $('entries').replaceChildren(...(rows.length ? rows.map((e) => {
    const extra = [['ปี / ภาคในแผน', `ปี ${e.year} ภาค ${SEM[e.semester]}`]];
    return h('tr', { class: 'is-clickable', onclick: () => openCourse(e.course, state.courseById, extra) },
      h('td', {}, courseButton(e.course, extra)),
      h('td', {}, e.course.nameTh, h('div', { class: 'small muted' }, e.course.nameEn)),
      h('td', {}, e.category ?? '-', e.choiceSlot ? h('div', { class: 'small muted' }, 'เลือก 1 วิชาในกลุ่ม') : null),
      h('td', { class: 'nowrap' }, `ปี ${e.year} / ${SEM[e.semester]}`),
      h('td', { class: 'num' }, formatCredits(e.course.credits)));
  }) : [h('tr', {}, h('td', { colspan: 5 }, h('div', { class: 'empty' }, icon('folder-open'), 'ไม่พบรายวิชาที่ตรงกับเงื่อนไขที่เลือก')))]));

  const electives = state.electives.filter((e) => matches(e.course, q))
    .sort((a, b) => a.group.localeCompare(b.group, 'th') || a.course.code.localeCompare(b.course.code));
  $('electives').replaceChildren(...(electives.length ? electives.map((e) => h('tr', { class: 'is-clickable', onclick: () => openCourse(e.course, state.courseById) },
    h('td', {}, courseButton(e.course)),
    h('td', {}, e.course.nameTh, h('div', { class: 'small muted' }, e.course.nameEn)),
    h('td', {}, e.group),
    h('td', { class: 'num' }, formatCredits(e.course.credits)))) : [h('tr', {}, h('td', { colspan: 4 }, h('div', { class: 'empty' }, 'ไม่พบวิชาโทหรือวิชาเลือกที่ตรงกับคำค้น')))]));
}

$('curriculum').addEventListener('change', () => {
  history.replaceState(null, '', `?curriculum=${$('curriculum').value}`);
  loadCurriculum();
});
$('search').addEventListener('input', debounce(render, 150));
init();

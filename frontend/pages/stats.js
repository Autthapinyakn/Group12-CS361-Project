// FR9 usage statistics page (coordinator, staff). Data: GET /stats/summary?days=N.
import { initLayout, guard } from '../layout.js';
import { apiGet, errorMessage, curriculumName } from '../api.js';
import { h, icon, setStatus, chipGroup, formatDateTime, formatNumber } from '../ui.js';
import { ROLE_LABELS } from '../auth.js';

const EVENT_LABELS = {
  catalog_view: ['เปิดดูแผนการเรียน', 'route'],
  requirements_view: ['เปิดดูเงื่อนไขการจบ', 'list-check'],
  qa_search: ['ค้นหาคำตอบ (Q&A)', 'magnifying-glass'],
  question_submitted: ['ส่งคำถามถึงสาขา', 'paper-plane'],
  graduation_check: ['ตรวจสอบการสำเร็จการศึกษา', 'user-check'],
};
const VERDICT_LABELS = { ELIGIBLE: 'ผ่านเงื่อนไข', NOT_ELIGIBLE: 'ยังไม่ผ่าน', INCOMPLETE_DATA: 'ข้อมูลไม่ครบ' };

initLayout();
const main = document.getElementById('main');
const $ = (id) => document.getElementById(id);

/** Horizontal bars; widths go through the CSSOM so a strict CSP needs no inline styles. */
function bars(list, rows, { blue = false } = {}) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  if (!rows.length) {
    list.replaceChildren(h('li', { class: 'muted' }, 'ยังไม่มีข้อมูลในช่วงนี้'));
    return;
  }
  list.replaceChildren(...rows.map((r) => {
    const fill = h('span');
    fill.style.width = `${(100 * r.count) / max}%`;
    return h('li', {}, h('span', {}, r.label), h('span', { class: `bar${blue ? ' bar--blue' : ''}`, role: 'img', 'aria-label': `${r.label} ${r.count}` }, fill),
      h('span', { class: 'count' }, formatNumber(r.count)));
  }));
}

async function load(days) {
  $('status').hidden = true;
  try {
    const { data } = await apiGet(`/stats/summary?days=${days}`, { auth: true, retries: 1 });
    $('generated').textContent = `ข้อมูล ${days} วันล่าสุด · สร้างเมื่อ ${formatDateTime(data.generatedAt)}`;
    $('totals').replaceChildren(...Object.entries(EVENT_LABELS).map(([type, [label, ic]]) =>
      h('div', { class: 'stat-group' }, h('div', { class: 'stat-group__title' }, icon(ic), label),
        h('div', { class: 'stat-big' }, formatNumber(data.totals[type] ?? 0)))));

    const perDay = new Map();
    for (const r of data.byDay) perDay.set(r.day, (perDay.get(r.day) ?? 0) + r.count);
    bars($('by-day'), [...perDay.entries()].map(([day, count]) => ({ label: day, count })));
    bars($('by-role'), data.byRole.map((r) => ({ label: ROLE_LABELS[r.role] ?? 'ผู้ใช้ทั่วไป', count: r.count })), { blue: true });
    bars($('verdicts'), data.verdicts.map((r) => ({ label: VERDICT_LABELS[r.verdict] ?? r.verdict, count: r.count })));
    bars($('curricula'), data.curricula.map((r) => ({ label: curriculumName(r.curriculum), count: r.count })), { blue: true });

    $('queries').replaceChildren(...(data.topQueries.length
      ? data.topQueries.map((q, i) => h('tr', {}, h('td', { class: 'num' }, String(i + 1)), h('td', {}, q.query), h('td', { class: 'num' }, formatNumber(q.count))))
      : [h('tr', {}, h('td', { colspan: 3 }, h('div', { class: 'empty' }, 'ยังไม่มีการค้นหาในช่วงนี้')))]));

    const r = data.registrarData;
    if (!r) setStatus($('freshness'), 'warn', 'ยังไม่มีข้อมูลจากสำนักทะเบียน', 'นักศึกษายังตรวจสอบการสำเร็จการศึกษาไม่ได้จนกว่าจะนำเข้าข้อมูล');
    else setStatus($('freshness'), r.ageDays > 180 ? 'warn' : 'info', `ข้อมูลสำนักทะเบียนล่าสุด: ภาค ${r.asOfTerm}`,
      `นำเข้าเมื่อ ${formatDateTime(r.importedAt)} (${r.ageDays} วันที่แล้ว)${r.ageDays > 180 ? ' · ข้อมูลเก่ากว่า 1 ภาคการศึกษา ควรนำเข้าชุดใหม่' : ''}`);
  } catch (err) {
    setStatus($('status'), 'danger', 'โหลดสถิติไม่สำเร็จ', errorMessage(err));
  }
}

if (guard(main, ['coordinator', 'staff'])) {
  chipGroup($('range'), [{ value: 7, label: '7 วัน' }, { value: 30, label: '30 วัน' }, { value: 90, label: '90 วัน' }], 30, load, 'ช่วงเวลา');
  load(30);
}

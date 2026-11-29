// Page script for curriculum-edit.html (moved out of the HTML so the Content-Security-Policy can forbid inline scripts).
import { initLayout, guard } from '../layout.js';
import { apiGet, apiSend, errorMessage, ApiError } from '../api.js';
import { h, icon, setStatus, loadingRows, formatDateTime, formatCredits, openModal, badge, debounce } from '../ui.js';
import { ROLE_LABELS } from '../auth.js';

initLayout();
const main = document.getElementById('main');
if (guard(main, ['coordinator'])) {
  const $ = (id) => document.getElementById(id);
  const SEM = { 1: '1', 2: '2', 3: 'ฤดูร้อน' };
  const FIELD_LABELS = {
    year: 'ชั้นปี', semester: 'ภาค', plan: 'แผน', category: 'ประเภท', choice_slot: 'กลุ่มเลือก',
    name_th: 'ชื่อไทย', name_en: 'ชื่ออังกฤษ', credits: 'หน่วยกิต', code: 'รหัสวิชา', description: 'คำอธิบาย',
  };
  const state = { curricula: [], entries: [], catalog: new Map(), editing: null, deleting: null, historyCursor: null };

  // ---------- data loading ----------
  async function init() {
    try {
      const [{ data: curricula }, { data: courses }] = await Promise.all([
        // ?fresh=1: the editor must see its own changes, not a cached copy (V6 cache).
        apiGet('/curricula?fresh=1'),
        apiGet('/courses?fresh=1'),
      ]);
      state.curricula = curricula;
      courses.forEach((c) => state.catalog.set(c.code, c));
      $('course-codes').replaceChildren(...courses.map((c) => h('option', { value: c.code }, c.nameTh)));
      $('curriculum').replaceChildren(...curricula.map((c) => h('option', { value: c.code }, `${c.name} (${c.year})`)));
      const fromUrl = new URLSearchParams(location.search).get('curriculum');
      if (fromUrl && curricula.some((c) => c.code === fromUrl)) $('curriculum').value = fromUrl;
      fillPlans();
      await Promise.all([loadEntries(), loadHistory(true)]);
    } catch (err) {
      setStatus($('plan-status'), 'danger', 'โหลดข้อมูลหลักสูตรไม่สำเร็จ', errorMessage(err));
    }
  }

  const currentCurriculum = () => state.curricula.find((c) => c.code === $('curriculum').value);

  function fillPlans() {
    const plans = currentCurriculum()?.plans ?? [];
    const opts = () => plans.map((p) => h('option', { value: p }, p));
    const keep = $('plan').value;
    // Default "all plans", so an entry is never hidden just because it belongs to another plan.
    $('plan').replaceChildren(h('option', { value: '' }, 'ทุกแผน'), ...opts());
    $('plan').value = plans.includes(keep) ? keep : '';
    $('f-plan').replaceChildren(...opts());
  }

  async function loadEntries() {
    $('entries').replaceChildren(...loadingRows(8));
    $('plan-status').hidden = true;
    try {
      const { data } = await apiGet(`/curriculum/${encodeURIComponent($('curriculum').value)}?fresh=1`, { retries: 1 });
      state.entries = data;
      $('categories').replaceChildren(...[...new Set(data.map((e) => e.category).filter(Boolean))].map((c) => h('option', { value: c })));
      renderEntries();
    } catch (err) {
      $('entries').replaceChildren();
      setStatus($('plan-status'), 'danger', 'โหลดแผนการเรียนไม่สำเร็จ', errorMessage(err));
    }
  }

  function renderEntries() {
    const plan = $('plan').value;
    const year = $('year-filter').value;
    const q = $('filter').value.trim().toLowerCase();
    const rows = state.entries
      .filter((e) => (!plan || e.plan === plan) && (!year || String(e.year) === year))
      .filter((e) => !q || e.course.code.toLowerCase().includes(q) || e.course.nameTh.toLowerCase().includes(q) || e.course.nameEn.toLowerCase().includes(q))
      .sort((a, b) => a.plan.localeCompare(b.plan, 'th') || a.year - b.year || a.semester - b.semester || (a.choiceSlot ?? 0) - (b.choiceSlot ?? 0) || a.course.code.localeCompare(b.course.code));
    if (!rows.length) {
      $('entries').replaceChildren(h('tr', {}, h('td', { colspan: 8 }, h('div', { class: 'empty' }, icon('folder-open'), 'ไม่มีรายวิชาที่ตรงกับตัวกรอง'))));
      return;
    }
    const key = (e) => `${e.course.code}|${e.plan}|${e.year}|${e.semester}`;
    $('entries').replaceChildren(...rows.map((e) => h('tr', { class: key(e) === state.highlight ? 'is-highlight' : null },
      h('td', { class: 'nowrap' }, e.plan),
      h('td', { class: 'nowrap' }, `ปี ${e.year} / ${SEM[e.semester]}`),
      h('td', { class: 'code' }, e.course.code),
      h('td', {}, e.course.nameTh, h('div', { class: 'small muted' }, e.course.nameEn)),
      h('td', { class: 'num' }, formatCredits(e.course.credits)),
      h('td', {}, e.category ?? '-'),
      h('td', { class: 'num' }, e.choiceSlot ?? '-'),
      h('td', { class: 'num nowrap' },
        h('button', { type: 'button', class: 'btn btn-secondary btn-sm', 'aria-label': `แก้ไข ${e.course.code}`, onclick: () => openEditor(e) }, icon('pen'), 'แก้ไข'),
        ' ',
        h('button', { type: 'button', class: 'btn btn-danger btn-sm', 'aria-label': `ลบ ${e.course.code}`, onclick: () => openDelete(e) }, icon('trash'))),
    )));
  }

  // ---------- add / edit ----------
  function openEditor(entry = null) {
    state.editing = entry;
    $('form-status').hidden = true;
    $('entry-modal-title').textContent = entry ? `แก้ไข ${entry.course.code}` : 'เพิ่มรายวิชาในแผน';
    $('f-code').value = entry?.course.code ?? '';
    $('f-code').readOnly = !!entry;
    $('f-code-hint').hidden = !!entry;
    $('f-name-th').value = entry?.course.nameTh ?? '';
    $('f-name-en').value = entry?.course.nameEn ?? '';
    $('f-credits').value = entry?.course.credits ?? 3;
    $('f-year').value = String(entry?.year ?? ($('year-filter').value || 1));
    $('f-semester').value = String(entry?.semester ?? 1);
    $('f-plan').value = entry?.plan ?? ($('plan').value || currentCurriculum()?.plans[0] || '');
    $('f-category').value = entry?.category ?? '';
    $('f-slot').value = entry?.choiceSlot ?? '';
    $('course-note').textContent = entry
      ? 'การแก้ชื่อวิชาหรือหน่วยกิตจะมีผลกับรายวิชานี้ในทุกหลักสูตร'
      : '';
    syncCourseFields();
    openModal($('entry-modal'));
  }

  // When adding, a code from the catalogue fills the course details (read-only); a new code needs them.
  function syncCourseFields() {
    if (state.editing) {
      ['f-name-th', 'f-name-en', 'f-credits'].forEach((id) => ($(id).readOnly = false));
      return;
    }
    const code = $('f-code').value.trim().toUpperCase();
    const known = state.catalog.get(code);
    ['f-name-th', 'f-name-en', 'f-credits'].forEach((id) => ($(id).readOnly = !!known));
    if (known) {
      $('f-name-th').value = known.nameTh;
      $('f-name-en').value = known.nameEn;
      $('f-credits').value = known.credits;
      $('course-note').textContent = 'รายวิชานี้มีอยู่ในคลังรายวิชาแล้ว';
    } else {
      $('course-note').textContent = code ? 'รหัสวิชาใหม่: ระบบจะสร้างรายวิชานี้ในคลังรายวิชาด้วย' : '';
    }
  }
  $('f-code').addEventListener('input', syncCourseFields);

  function readForm() {
    const errors = [];
    const code = $('f-code').value.trim().toUpperCase().replace(/\s+/g, '');
    if (!/^[A-Z]{2,6}\d{3}$/.test(code)) errors.push('รหัสวิชาต้องอยู่ในรูปแบบตัวอักษรตามด้วยตัวเลข 3 หลัก เช่น CS361');
    const nameTh = $('f-name-th').value.trim();
    const nameEn = $('f-name-en').value.trim();
    if (!nameTh || !nameEn) errors.push('กรุณากรอกชื่อวิชาทั้งภาษาไทยและภาษาอังกฤษ');
    const credits = Number($('f-credits').value);
    if ($('f-credits').value === '' || Number.isNaN(credits) || credits < 0 || credits > 12) errors.push('หน่วยกิตต้องอยู่ระหว่าง 0 ถึง 12');
    const slot = $('f-slot').value === '' ? null : Number($('f-slot').value);
    if (slot !== null && (!Number.isInteger(slot) || slot < 1 || slot > 99)) errors.push('กลุ่มเลือกต้องเป็นตัวเลข 1–99');
    return {
      errors, code, course: { nameTh, nameEn, credits },
      fields: {
        year: Number($('f-year').value), semester: Number($('f-semester').value), plan: $('f-plan').value,
        category: $('f-category').value.trim() || null, choiceSlot: slot,
      },
    };
  }

  $('entry-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const { errors, code, course, fields } = readForm();
    if (errors.length) {
      setStatus($('form-status'), 'danger', 'กรุณาตรวจสอบข้อมูล', ...errors);
      return;
    }
    const btn = $('save-btn');
    btn.disabled = true;
    const curriculum = encodeURIComponent($('curriculum').value);
    const entry = state.editing;
    try {
      if (entry) {
        const c = entry.course;
        const courseChanged = c.nameTh !== course.nameTh || c.nameEn !== course.nameEn || Number(c.credits) !== course.credits;
        await apiSend('PUT', `/curriculum/${curriculum}/entries`, {
          courseId: c.id,
          original: { year: entry.year, semester: entry.semester, plan: entry.plan },
          version: entry.version,
          ...fields,
          course: courseChanged ? { ...course, version: c.version } : undefined,
        });
      } else {
        await apiSend('POST', `/curriculum/${curriculum}/entries`, {
          courseCode: code,
          ...fields,
          newCourse: state.catalog.has(code) ? undefined : course,
        });
      }
      $('entry-modal').querySelector('[data-close]').click();
      setStatus($('plan-status'), 'ok', 'บันทึกแล้ว', `${code} ถูก${entry ? 'แก้ไข' : 'เพิ่มในแผน'}เรียบร้อย และบันทึกในประวัติการแก้ไขแล้ว`);
      if (!entry && !state.catalog.has(code)) state.catalog.set(code, { code, ...course });
      // Show the saved row even if the filters were set to another plan or year.
      state.highlight = `${code}|${fields.plan}|${fields.year}|${fields.semester}`;
      $('plan').value = fields.plan;
      $('year-filter').value = '';
      $('filter').value = code;
      await Promise.all([loadEntries(), loadHistory(true)]);
      document.querySelector('#entries tr.is-highlight')?.scrollIntoView({ block: 'center' });
    } catch (err) {
      const conflict = err instanceof ApiError && err.code === 'version_conflict';
      setStatus($('form-status'), conflict ? 'warn' : 'danger', conflict ? 'ข้อมูลถูกแก้ไขโดยผู้อื่น' : 'บันทึกไม่สำเร็จ', errorMessage(err),
        conflict ? h('button', { type: 'button', class: 'btn btn-secondary btn-sm', onclick: async () => {
          $('entry-modal').querySelector('[data-close]').click();
          await Promise.all([loadEntries(), loadHistory(true)]);
        } }, 'โหลดข้อมูลล่าสุด') : null);
    } finally {
      btn.disabled = false;
    }
  });

  // ---------- delete ----------
  function openDelete(entry) {
    state.deleting = entry;
    $('delete-status').hidden = true;
    $('delete-text').textContent = `ลบ ${entry.course.code} ${entry.course.nameTh} ออกจากแผน "${entry.plan}" ปี ${entry.year} ภาค ${SEM[entry.semester]} ใช่หรือไม่`;
    openModal($('delete-modal'));
  }
  $('confirm-delete').addEventListener('click', async () => {
    const e = state.deleting;
    const params = new URLSearchParams({ courseId: e.course.id, year: e.year, semester: e.semester, plan: e.plan, version: e.version });
    $('confirm-delete').disabled = true;
    try {
      await apiSend('DELETE', `/curriculum/${encodeURIComponent($('curriculum').value)}/entries?${params}`);
      $('delete-modal').querySelector('[data-close]').click();
      setStatus($('plan-status'), 'ok', 'ลบแล้ว', `${e.course.code} ถูกนำออกจากแผนการเรียน`);
      await Promise.all([loadEntries(), loadHistory(true)]);
    } catch (err) {
      setStatus($('delete-status'), 'danger', 'ลบไม่สำเร็จ', errorMessage(err));
    } finally {
      $('confirm-delete').disabled = false;
    }
  });

  // ---------- history (FR8) ----------
  const fmt = (v) => (v === null || v === undefined || v === '' ? '—' : String(v));
  async function loadHistory(reset) {
    if (reset) {
      state.historyCursor = null;
      $('history').replaceChildren(...loadingRows(4, 2));
    }
    $('history-status').hidden = true;
    const params = new URLSearchParams({ curriculum: $('curriculum').value, limit: '20' });
    if ($('source-filter').value) params.set('source', $('source-filter').value);
    if ($('group-filter').value) params.set('group', $('group-filter').value);
    if (state.historyCursor) params.set('before', state.historyCursor);
    try {
      const { data } = await apiGet(`/audit/curriculum-changes?${params}`, { auth: true, retries: 1 });
      const rows = data.map((c) => h('tr', {},
        h('td', { class: 'nowrap' }, formatDateTime(c.changedAt)),
        h('td', {}, c.actorEmail ?? 'ไม่ทราบ', h('div', { class: 'small muted' },
          c.source === 'db' ? 'แก้ตรงในฐานข้อมูล' : (ROLE_LABELS[c.actorRole] ?? c.actorRole ?? ''))),
        h('td', {}, badge(c.changeType === 'DELETE' ? 'danger' : c.changeType === 'INSERT' ? 'ok' : 'info',
          { INSERT: 'เพิ่ม', UPDATE: 'แก้ไข', DELETE: 'ลบ' }[c.changeType] ?? c.changeType),
          h('div', { class: 'small' }, c.summary ?? c.entityType)),
        h('td', { class: 'small' }, c.changeType === 'UPDATE'
          ? h('ul', {}, ...c.changedFields.map((f) => h('li', {}, `${FIELD_LABELS[f.field] ?? f.field}: ${fmt(f.before)} → ${fmt(f.after)}`)))
          : '—')));
      if (reset) $('history').replaceChildren(...rows);
      else $('history').append(...rows);
      if (reset && !data.length) $('history').replaceChildren(h('tr', {}, h('td', { colspan: 4 }, h('div', { class: 'empty' }, 'ยังไม่มีประวัติการแก้ไขของหลักสูตรนี้'))));
      state.historyCursor = data.length ? data[data.length - 1].id : null;
      $('more-history').hidden = data.length < 20;
    } catch (err) {
      if (reset) $('history').replaceChildren();
      setStatus($('history-status'), 'danger', 'โหลดประวัติไม่สำเร็จ', errorMessage(err));
    }
  }

  // ---------- events ----------
  $('curriculum').addEventListener('change', () => {
    history.replaceState(null, '', `?curriculum=${$('curriculum').value}`);
    fillPlans();
    loadEntries();
    loadHistory(true);
  });
  const clearHighlight = () => { state.highlight = null; renderEntries(); };
  $('plan').addEventListener('change', clearHighlight);
  $('year-filter').addEventListener('change', renderEntries);
  $('filter').addEventListener('input', debounce(renderEntries, 150));
  $('source-filter').addEventListener('change', () => loadHistory(true));
  $('group-filter').addEventListener('change', () => loadHistory(true));
  $('more-history').addEventListener('click', () => loadHistory(false));
  $('add-btn').addEventListener('click', () => openEditor());

  init();
}

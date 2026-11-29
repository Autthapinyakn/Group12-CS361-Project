// Page script for qa.html (moved out of the HTML so the Content-Security-Policy can forbid inline scripts).
import { initLayout } from '../layout.js';
import { apiGet, apiSend, errorMessage } from '../api.js';
import { h, icon, setStatus, formatCredits } from '../ui.js';

const user = initLayout();
const $ = (id) => document.getElementById(id);

// FAQ links point to pages of this site only (they are curated, but never trusted as arbitrary URLs).
const safeLink = (link) => (link && /^[a-z-]+\.html(#[\w-]+)?(\?[\w=&-]+)?$/i.test(link) ? link : null);

function faqItem(f, open = false) {
  const link = safeLink(f.link);
  return h('details', { class: 'faq', open },
    h('summary', {}, f.question),
    h('div', { class: 'faq__answer' }, h('p', {}, f.answer),
      link ? h('a', { href: link }, 'ดูข้อมูลเพิ่มเติม ', icon('arrow-right')) : null));
}

async function loadFaqs() {
  try {
    const { data } = await apiGet('/qa/search', { cacheKey: 'faqs' });
    $('faqs').replaceChildren(...data.faqs.map((f) => faqItem(f)));
  } catch (err) {
    setStatus($('faq-status'), 'danger', 'โหลดคำถามที่พบบ่อยไม่สำเร็จ', errorMessage(err));
  }
}

async function search(q) {
  $('search-status').hidden = true;
  $('results').replaceChildren(h('div', { class: 'skeleton' }));
  try {
    const { data } = await apiGet(`/qa/search?q=${encodeURIComponent(q)}`, { retries: 1 });
    const parts = [];
    if (data.faqs.length) {
      parts.push(h('h3', {}, 'คำตอบที่เกี่ยวข้อง'), ...data.faqs.map((f, i) => faqItem(f, i === 0)));
    }
    if (data.courses.length) {
      parts.push(h('h3', {}, 'รายวิชาที่เกี่ยวข้อง'), h('div', { class: 'table-wrap' }, h('table', { class: 'table' },
        h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'รหัสวิชา'), h('th', { scope: 'col' }, 'ชื่อวิชา'), h('th', { scope: 'col', class: 'num' }, 'หน่วยกิต'))),
        h('tbody', {}, ...data.courses.map((c) => h('tr', {},
          h('td', { class: 'code' }, h('a', { href: `courses.html?q=${encodeURIComponent(c.code)}` }, c.code)),
          h('td', {}, c.nameTh, h('div', { class: 'small muted' }, c.nameEn)),
          h('td', { class: 'num' }, formatCredits(c.credits))))))));
    }
    if (!parts.length) {
      parts.push(h('div', { class: 'empty' }, icon('magnifying-glass'), 'ไม่พบคำตอบที่ตรงกับคำถามนี้',
        h('div', {}, h('a', { href: '#submit', onclick: () => { $('question').value = q; updateCount(); $('question').focus(); } }, 'ส่งคำถามนี้ถึงสาขาวิชา'))));
    }
    $('results').replaceChildren(...parts);
  } catch (err) {
    $('results').replaceChildren();
    setStatus($('search-status'), 'danger', 'ค้นหาไม่สำเร็จ', errorMessage(err));
  }
}

const updateCount = () => ($('question-count').textContent = String($('question').value.length));
$('question').addEventListener('input', updateCount);

$('ask-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const q = $('q').value.trim();
  if (q) {
    history.replaceState(null, '', `?q=${encodeURIComponent(q)}`);
    search(q);
  }
});

$('submit-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const question = $('question').value.trim();
  const contact = $('contact').value.trim();
  if (question.length < 3) {
    setStatus($('submit-status'), 'danger', 'กรุณาพิมพ์คำถามอย่างน้อย 3 ตัวอักษร');
    return;
  }
  if (contact && !$('contact').checkValidity()) {
    setStatus($('submit-status'), 'danger', 'รูปแบบอีเมลไม่ถูกต้อง');
    return;
  }
  $('submit-btn').disabled = true;
  try {
    // Signed-in users send their token so the question is linked to their account.
    await apiSend('POST', '/qa/questions', { question, contactEmail: contact || null }, { auth: !!user });
    setStatus($('submit-status'), 'ok', 'ส่งคำถามแล้ว', 'ขอบคุณสำหรับคำถาม สาขาวิชาจะนำไปปรับปรุงข้อมูลคำถามที่พบบ่อย');
    $('submit-form').reset();
    updateCount();
  } catch (err) {
    setStatus($('submit-status'), 'danger', 'ส่งคำถามไม่สำเร็จ', errorMessage(err));
  } finally {
    $('submit-btn').disabled = false;
  }
});

loadFaqs();
const initial = new URLSearchParams(location.search).get('q');
if (initial) {
  $('q').value = initial;
  search(initial);
}

// Page script for login.html (moved out of the HTML so the Content-Security-Policy can forbid inline scripts).
import { initLayout } from '../layout.js';
import { login, handleCallback, getRoles, homeFor, takeReturn, isDevAuth, devLogin, ROLE_LABELS } from '../auth.js';
import { h, setStatus } from '../ui.js';

initLayout();
const msg = document.getElementById('login-message');
const goHome = () => window.location.replace(takeReturn() ?? homeFor(getRoles()));

document.getElementById('login-btn').addEventListener('click', async () => {
  try {
    await login();
  } catch (e) {
    setStatus(msg, 'danger', 'เข้าสู่ระบบไม่ได้', e.message);
  }
});

try {
  if (await handleCallback()) {
    setStatus(msg, 'ok', 'เข้าสู่ระบบสำเร็จ', 'กำลังพาไปยังหน้าของคุณ');
    setTimeout(goHome, 600);
  }
} catch (e) {
  setStatus(msg, 'danger', 'เข้าสู่ระบบไม่สำเร็จ', e.message);
}

if (isDevAuth()) {
  // Sample accounts match the emails in db/sample-registrar/registrar_2569-1.csv.
  const users = [
    { email: 's6609650011@student.example.ac.th', name: 'นายกิตติ ครบถ้วน (ผ่านทุกเงื่อนไข)', roles: ['student'] },
    { email: 's6609650012@student.example.ac.th', name: 'นางสาวขวัญ ยังไม่ครบ (ขาดหน่วยกิต)', roles: ['student'] },
    { email: 's6609650016@student.example.ac.th', name: 'นางสาวดารา ข้อมูลขาด (TC2)', roles: ['student'] },
    { email: 's6609650017@student.example.ac.th', name: 'นายธนา ค้างชำระ (มีหนี้)', roles: ['student'] },
    { email: 'new.student@student.example.ac.th', name: 'นักศึกษาที่ยังไม่มีข้อมูลทะเบียน', roles: ['student'] },
    { email: 'advisor.a@example.ac.th', name: 'อาจารย์ที่ปรึกษา A', roles: ['instructor'] },
    { email: 'advisor.b@example.ac.th', name: 'อาจารย์ที่ปรึกษา B', roles: ['instructor'] },
    { email: 'staff@example.ac.th', name: 'เจ้าหน้าที่ฝ่ายวิชาการ', roles: ['staff'] },
    { email: 'coordinator@example.ac.th', name: 'อาจารย์ผู้รับผิดชอบหลักสูตร', roles: ['coordinator', 'instructor'] },
  ];
  document.getElementById('dev-login').hidden = false;
  document.getElementById('login-actions').hidden = true;
  document.getElementById('dev-users').replaceChildren(...users.map((u) => h('tr', {},
    h('td', {}, h('div', {}, u.name), h('div', { class: 'small muted' }, u.email)),
    h('td', {}, u.roles.map((r) => ROLE_LABELS[r]).join(', ')),
    h('td', { class: 'num' }, h('button', { type: 'button', class: 'btn btn-secondary btn-sm', onclick: () => { devLogin(u); goHome(); } }, 'เข้าใช้')))));
}

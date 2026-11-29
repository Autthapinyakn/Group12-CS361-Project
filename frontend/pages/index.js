// Page script for index.html (moved out of the HTML so the Content-Security-Policy can forbid inline scripts).
import { initLayout } from '../layout.js';
import { h, icon } from '../ui.js';

const user = initLayout();
const cards = [
  { href: 'graduation-requirements.html', icon: 'list-check', title: 'ตรวจสอบการสำเร็จการศึกษา', text: 'นักศึกษาตรวจสอบว่าผ่านเงื่อนไขใดแล้วและยังขาดอะไร', roles: ['student'] },
  { href: 'graduation-status.html', icon: 'user-check', title: 'สถานะจบของนักศึกษา', text: 'อาจารย์ที่ปรึกษาและเจ้าหน้าที่ตรวจสอบนักศึกษาในความดูแล', roles: ['instructor', 'staff'] },
  { href: 'registrar-import.html', icon: 'file-import', title: 'นำเข้าข้อมูลทะเบียน', text: 'เจ้าหน้าที่นำเข้าไฟล์ผลการเรียนจากสำนักทะเบียน', roles: ['staff'] },
  { href: 'curriculum-edit.html', icon: 'pen-to-square', title: 'จัดการหลักสูตร', text: 'ผู้ดูแลหลักสูตรแก้ไขแผนการเรียนและดูประวัติการแก้ไข', roles: ['coordinator'] },
];
const visible = user ? cards.filter((c) => c.roles.some((r) => user.roles.has(r))) : cards;
document.getElementById('member-links').replaceChildren(...visible.map((c) =>
  h('a', { class: 'link-card', href: user ? c.href : 'login.html' }, icon(c.icon), h('h3', {}, c.title), h('p', {}, c.text))));

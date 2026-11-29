// Page script for graduation-requirements.html (moved out of the HTML so the Content-Security-Policy can forbid inline scripts).
import { initLayout, guard } from '../layout.js';
import { apiGet, errorMessage, ApiError } from '../api.js';
import { setStatus, formatDateTime, h } from '../ui.js';
import { renderAudit } from '../gradAudit.js';

initLayout();
const main = document.getElementById('main');
if (guard(main, ['student'])) {
  const audit = document.getElementById('audit');
  const status = document.getElementById('page-status');
  try {
    const { data } = await apiGet('/graduation/me', { auth: true, retries: 1 });
    renderAudit(audit, data);
  } catch (err) {
    audit.replaceChildren();
    if (err instanceof ApiError && err.status === 404) {
      const latest = err.details?.body?.latestImport;
      setStatus(status, 'warn', 'ยังไม่พบข้อมูลผลการเรียนของบัญชีนี้',
        'ระบบไม่พบรายชื่อของคุณในข้อมูลที่สำนักทะเบียนส่งมา จึงยังตรวจสอบการสำเร็จการศึกษาให้ไม่ได้',
        latest ? `ข้อมูลล่าสุดที่นำเข้าเป็นของภาค ${latest.asOfTerm} (นำเข้าเมื่อ ${formatDateTime(latest.createdAt)})` : 'ยังไม่มีการนำเข้าข้อมูลจากสำนักทะเบียน',
        'หากคุณเป็นนักศึกษาของหลักสูตร กรุณาติดต่อเจ้าหน้าที่ฝ่ายทะเบียนของสาขา โดยแจ้งอีเมลที่ใช้เข้าสู่ระบบ');
    } else {
      setStatus(status, 'danger', 'โหลดข้อมูลไม่สำเร็จ', errorMessage(err),
        h('button', { type: 'button', class: 'btn btn-secondary btn-sm', onclick: () => location.reload() }, 'ลองใหม่'));
    }
  }
}

// Critical path A: graduation check (FR4/FR5).
// Staff look up random students from the load-test dataset; a share of requests are a student
// checking their own status. Constant arrival rate, so latency is measured at a fixed load.
//
//   k6 run -e API_URL=... -e STAFF_TOKEN=... -e STUDENT_TOKEN=... -e CODES_FILE=perf/data/student-codes.txt \
//          -e RATE=10 -e DURATION=2m --summary-export out.json perf/k6/graduation.js
import http from 'k6/http';
import { check } from 'k6';
import { SharedArray } from 'k6/data';

const API = __ENV.API_URL;
const RATE = Number(__ENV.RATE || 10);
const DURATION = __ENV.DURATION || '2m';
const STUDENT_SHARE = Number(__ENV.STUDENT_SHARE || 0.2);
const codes = new SharedArray('codes', () => open(__ENV.CODES_FILE).split('\n').map((s) => s.trim()).filter(Boolean));

export const options = {
  scenarios: {
    graduation: {
      executor: 'constant-arrival-rate',
      rate: RATE,
      timeUnit: '1s',
      duration: DURATION,
      preAllocatedVUs: 20,
      maxVUs: 60,
    },
  },
  // Latency is judged on successful responses only; throttled (429) responses are fast and would
  // make p95 look better than it is. They are counted separately in http_req_failed.
  thresholds: {
    'http_req_duration{expected_response:true}': ['p(95)<3000'],
  },
  summaryTrendStats: ['avg', 'min', 'med', 'p(90)', 'p(95)', 'p(99)', 'max', 'count'],
};

export default function () {
  if (Math.random() < STUDENT_SHARE) {
    const r = http.get(`${API}/graduation/me`, {
      headers: { Authorization: `Bearer ${__ENV.STUDENT_TOKEN}` },
      tags: { name: 'GET /graduation/me' },
    });
    check(r, { 'me 200': (x) => x.status === 200 });
  } else {
    const code = codes[Math.floor(Math.random() * codes.length)];
    const r = http.get(`${API}/graduation/students/${code}`, {
      headers: { Authorization: `Bearer ${__ENV.STAFF_TOKEN}` },
      tags: { name: 'GET /graduation/students/{studentCode}' },
    });
    check(r, { 'student 200': (x) => x.status === 200, 'not throttled': (x) => x.status !== 429 });
  }
}

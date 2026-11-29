// Critical path B: public curriculum reads (FR1) - study plan and graduation requirements, the
// pages most visitors open. No token. k6 does not keep an HTTP cache, so this measures the server
// (Lambda + database) even when responses carry Cache-Control.
//
//   k6 run -e API_URL=... -e RATE=10 -e DURATION=2m --summary-export out.json perf/k6/public.js
import http from 'k6/http';
import { check } from 'k6';

const API = __ENV.API_URL;
const RATE = Number(__ENV.RATE || 10);
const DURATION = __ENV.DURATION || '2m';
const CURRICULA = ['applied-cs', 'cis-cs'];

export const options = {
  scenarios: {
    public: { executor: 'constant-arrival-rate', rate: RATE, timeUnit: '1s', duration: DURATION, preAllocatedVUs: 20, maxVUs: 60 },
  },
  thresholds: { 'http_req_duration{expected_response:true}': ['p(95)<3000'] },
  summaryTrendStats: ['avg', 'min', 'med', 'p(90)', 'p(95)', 'p(99)', 'max', 'count'],
};

export default function () {
  const c = CURRICULA[Math.floor(Math.random() * CURRICULA.length)];
  const path = Math.random() < 0.5 ? `/curriculum/${c}` : `/curriculum/${c}/requirements`;
  const r = http.get(`${API}${path}`, { tags: { name: path.includes('requirements') ? 'GET /curriculum/{id}/requirements' : 'GET /curriculum/{id}' } });
  check(r, { '200': (x) => x.status === 200 });
}

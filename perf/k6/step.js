// Step load to find where the system stops scaling: API Gateway stage throttling (429) and the
// Lambda account concurrency limit (often 10 in Learner Lab). Ramps the arrival rate on the
// public read path from 5 to 40 requests/s.
//
//   k6 run -e API_URL=... --summary-export out.json perf/k6/step.js
import http from 'k6/http';
import { check } from 'k6';

const API = __ENV.API_URL;

export const options = {
  scenarios: {
    step: {
      executor: 'ramping-arrival-rate',
      startRate: 5,
      timeUnit: '1s',
      preAllocatedVUs: 40,
      maxVUs: 120,
      stages: [
        { target: 5, duration: '30s' },
        { target: 10, duration: '30s' },
        { target: 20, duration: '30s' },
        { target: 30, duration: '30s' },
        { target: 40, duration: '30s' },
      ],
    },
  },
  summaryTrendStats: ['avg', 'med', 'p(95)', 'p(99)', 'max', 'count'],
};

export default function () {
  const r = http.get(`${API}/curriculum/applied-cs/requirements`, { tags: { name: 'step' } });
  check(r, { '200': (x) => x.status === 200, '429': (x) => x.status === 429, '5xx': (x) => x.status >= 500 });
}

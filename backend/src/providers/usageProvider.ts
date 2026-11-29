import { query } from '../lib/db';

/**
 * FR9 usage statistics. Events carry no identity: no email, student code or IP. Search text is
 * normalised (case, spaces) and anything that looks like a student code is masked, because people
 * sometimes type their own code into the search box.
 */
export type UsageEventType = 'catalog_view' | 'requirements_view' | 'qa_search' | 'question_submitted' | 'graduation_check';

export interface UsageEvent {
  type: UsageEventType;
  role: string;
  curriculumCode?: string | null;
  query?: string | null;
  outcome?: string | null;
}

export function normaliseQuery(q: string | null | undefined): string | null {
  if (!q) return null;
  const s = q.normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim().replace(/\d{8,}/g, '#').slice(0, 100);
  return s || null;
}

/** Never fails the request: a lost statistic is better than a failed graduation check. */
export async function recordUsage(e: UsageEvent): Promise<void> {
  try {
    await query(
      'INSERT INTO usage_events (event_type, role, curriculum_code, query_norm, outcome) VALUES ($1, $2, $3, $4, $5)',
      [e.type, e.role, e.curriculumCode ?? null, normaliseQuery(e.query), e.outcome ?? null],
    );
  } catch (err) {
    console.warn(JSON.stringify({ level: 'warn', msg: 'usage event not recorded', error: (err as Error).message }));
  }
}

export async function usageSummary(days: number) {
  const since = `now() - make_interval(days => $1)`;
  const [byType, byDay, byRole, topQueries, verdicts, curricula, latestImport] = await Promise.all([
    query(`SELECT event_type, count(*)::int AS n FROM usage_events WHERE occurred_at >= ${since} GROUP BY 1 ORDER BY 2 DESC`, [days]),
    query(
      `SELECT to_char(date_trunc('day', occurred_at AT TIME ZONE 'Asia/Bangkok'), 'YYYY-MM-DD') AS day, event_type, count(*)::int AS n
       FROM usage_events WHERE occurred_at >= ${since} GROUP BY 1, 2 ORDER BY 1`,
      [days],
    ),
    query(`SELECT role, count(*)::int AS n FROM usage_events WHERE occurred_at >= ${since} GROUP BY 1 ORDER BY 2 DESC`, [days]),
    query(
      `SELECT query_norm, count(*)::int AS n FROM usage_events
       WHERE occurred_at >= ${since} AND event_type = 'qa_search' AND query_norm IS NOT NULL
       GROUP BY 1 ORDER BY 2 DESC, 1 LIMIT 10`,
      [days],
    ),
    query(
      `SELECT outcome, count(*)::int AS n FROM usage_events
       WHERE occurred_at >= ${since} AND event_type = 'graduation_check' AND outcome IS NOT NULL
       GROUP BY 1 ORDER BY 2 DESC`,
      [days],
    ),
    query(
      `SELECT curriculum_code, count(*)::int AS n FROM usage_events
       WHERE occurred_at >= ${since} AND curriculum_code IS NOT NULL GROUP BY 1 ORDER BY 2 DESC`,
      [days],
    ),
    query(
      `SELECT as_of_year, as_of_semester, status, created_at FROM registrar_import_batches
       WHERE status <> 'failed' ORDER BY created_at DESC LIMIT 1`,
    ),
  ]);
  const imp = latestImport.rows[0];
  return {
    days,
    generatedAt: new Date().toISOString(),
    totals: Object.fromEntries(byType.rows.map((r) => [r.event_type, r.n])),
    byDay: byDay.rows.map((r) => ({ day: r.day, type: r.event_type, count: r.n })),
    byRole: byRole.rows.map((r) => ({ role: r.role, count: r.n })),
    topQueries: topQueries.rows.map((r) => ({ query: r.query_norm, count: r.n })),
    verdicts: verdicts.rows.map((r) => ({ verdict: r.outcome, count: r.n })),
    curricula: curricula.rows.map((r) => ({ curriculum: r.curriculum_code, count: r.n })),
    registrarData: imp
      ? {
        asOfTerm: `${imp.as_of_semester}/${imp.as_of_year}`,
        importedAt: new Date(imp.created_at).toISOString(),
        ageDays: Math.floor((Date.now() - new Date(imp.created_at).getTime()) / 86_400_000),
      }
      : null,
  };
}

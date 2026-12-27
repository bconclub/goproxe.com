import { PLAN_FACTS } from '../../lib/planFacts'

/** Read-only plan facts for AI assistants. Described in /openapi.json. */
export const dynamic = 'force-static'

export function GET() {
  return Response.json(PLAN_FACTS, { headers: { 'Access-Control-Allow-Origin': '*' } })
}

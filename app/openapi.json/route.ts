import { SITE } from '../lib/planFacts'

export const dynamic = 'force-static'

export function GET() {
  return Response.json(
    {
      openapi: '3.1.0',
      info: {
        title: 'PROXe plans',
        version: '1.0.0',
        description: 'Read-only facts about PROXe: plans, lead limits, prices, GST, trial terms, top-ups and channels. Nothing can be bought or booked through it.',
      },
      servers: [{ url: SITE }],
      paths: {
        '/api/plans': {
          get: {
            operationId: 'getPlans',
            summary: 'Get PROXe plans, prices, trial terms and channels',
            security: [],
            responses: {
              '200': {
                description: 'Current plans, in INR and excluding GST',
                content: { 'application/json': { schema: { type: 'object', required: ['currency', 'gst', 'plans', 'trial', 'top_ups', 'channels'], properties: { currency: { type: 'string' }, gst: { type: 'string' }, plans: { type: 'array', items: { type: 'object' } }, extra_seat_per_month: { type: 'number' }, top_ups: { type: 'object' }, trial: { type: 'object' }, channels: { type: 'array', items: { type: 'string' } }, whatsapp_fees: { type: 'string' } } } } },
              },
            },
          },
        },
      },
    },
    { headers: { 'Access-Control-Allow-Origin': '*' } },
  )
}

import { REPORT_BODY_MAX } from './constants'

export const logReport = async (request: Request) => {
  const text = (await request.text()).slice(0, REPORT_BODY_MAX)
  console.error('client-error', text)
  return new Response(null, { status: 204 })
}

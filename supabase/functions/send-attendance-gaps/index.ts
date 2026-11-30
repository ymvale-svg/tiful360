import { createClient } from 'npm:@supabase/supabase-js@2'
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { sendTemplateEmailLogged } from '../_shared/send-email-logged.ts'
import { fetchAllRows } from '../_shared/fetchAllRows.ts'
import { buildMonthReport } from '../_shared/attendance-gaps-report.ts'
import { describeGap } from '../_shared/transactional-email-templates/attendance-gaps.tsx'

const APP_URL = 'https://tiful360.com'

const WEEKDAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת']

function formatDateIL(iso: string) {
  const [y, m, d] = iso.split('-')
  return `${d}/${m}/${y}`
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders })

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!

  const authHeader = req.headers.get('Authorization') ?? ''
  if (!authHeader.startsWith('Bearer ')) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  // Verify caller and check role
  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  })
  const { data: { user }, error: userErr } = await userClient.auth.getUser()
  if (userErr || !user) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  let body: any
  try { body = await req.json() } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON' }), {
      status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  const { company_id, from, to, employee_ids, request_id } = body ?? {}
  if (!company_id || !from || !to) {
    return new Response(JSON.stringify({ error: 'company_id, from, to are required' }), {
      status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  // Check user role via service client
  const admin = createClient(supabaseUrl, serviceKey)
  const { data: roleRows } = await admin
    .from('user_roles').select('role').eq('user_id', user.id)
  const roles = (roleRows ?? []).map((r: any) => r.role)
  const { data: accessRows } = await admin
    .from('user_company_access').select('company_id,role').eq('user_id', user.id).eq('company_id', company_id)
  const hasAccess = (accessRows ?? []).length > 0
  const isAuthorized =
    roles.includes('super_admin') ||
    (hasAccess && (roles.includes('admin') || roles.includes('payroll') || roles.includes('hr')))
  if (!isAuthorized) {
    return new Response(JSON.stringify({ error: 'Forbidden' }), {
      status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  // Fetch gaps via RPC (impersonating user so RLS/security definer check passes)
  let gaps: any[] = []
  let rpcErr: { message: string } | null = null
  try {
    gaps = await fetchAllRows((start, end) => userClient.rpc('get_attendance_gaps', {
      _company_id: company_id, _from: from, _to: to,
    }).order('employee_id').order('gap_date').order('gap_type').range(start, end))
  } catch (e) { rpcErr = { message: (e as any)?.message ?? String(e) } }
  if (rpcErr) {
    return new Response(JSON.stringify({ error: rpcErr.message }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  // Group by employee
  const byEmp = new Map<string, { full_name: string; email: string | null; rows: any[] }>()
  for (const g of gaps ?? []) {
    if (employee_ids?.length && !employee_ids.includes(g.employee_id)) continue
    const cur = byEmp.get(g.employee_id) ?? { full_name: g.full_name, email: g.email, rows: [] as any[] }
    cur.rows.push(g)
    byEmp.set(g.employee_id, cur)
  }

  // Company name for email
  const { data: company } = await admin.from('companies').select('name').eq('id', company_id).single()

  // The employee's whole month for the email: punches, approved absences and company holidays.
  const empIds = [...byEmp.keys()]
  const dayStart = new Date(`${from}T00:00:00+02:00`)
  dayStart.setUTCHours(dayStart.getUTCHours() - 1) // cover the summer-time offset too
  const dayEnd = new Date(`${to}T23:59:59+03:00`)
  dayEnd.setUTCHours(dayEnd.getUTCHours() + 1)
  const [punchRows, leaveRows, holidayRows] = empIds.length ? await Promise.all([
    fetchAllRows((start, end) => admin.from('attendance_punches')
      .select('employee_id, punch_at, direction')
      .eq('company_id', company_id).in('employee_id', empIds).neq('status', 'rejected')
      .gte('punch_at', dayStart.toISOString()).lte('punch_at', dayEnd.toISOString())
      .order('punch_at').order('id').range(start, end)),
    admin.from('leave_requests').select('employee_id, request_type, start_date, end_date')
      .eq('company_id', company_id).in('employee_id', empIds).eq('status', 'approved')
      .lte('start_date', to).or(`end_date.gte.${from},end_date.is.null`).then((r: any) => r.data ?? []),
    admin.from('company_holidays').select('holiday_date')
      .eq('company_id', company_id).gte('holiday_date', from).lte('holiday_date', to).then((r: any) => r.data ?? []),
  ]) : [[], [], []]
  const holidays = new Set((holidayRows as any[]).map((h) => String(h.holiday_date).slice(0, 10)))

  let queued = 0
  let skipped_no_email = 0
  const errors: string[] = []
  // Who was asked for but got no email, and why — shown to payroll instead of a blanket "sent".
  const not_sent: { employee_id: string; full_name: string; reason: 'no_email' | 'no_gaps' | 'suppressed' | 'error'; detail?: string }[] = []
  if (Array.isArray(employee_ids) && employee_ids.length) {
    const missing = employee_ids.filter((id: string) => !byEmp.has(id))
    if (missing.length) {
      const { data: names } = await admin.from('employees').select('id, full_name').eq('company_id', company_id).in('id', missing)
      for (const id of missing) {
        not_sent.push({ employee_id: id, full_name: (names ?? []).find((n: any) => n.id === id)?.full_name ?? '', reason: 'no_gaps' })
      }
    }
  }

  for (const [empId, info] of byEmp.entries()) {
    if (!info.email) { skipped_no_email++; not_sent.push({ employee_id: empId, full_name: info.full_name, reason: 'no_email' }); continue }

    // The gap-answer form in the portal: hours, sick (with a sick note) or vacation for each missing day.
    const correctionUrl = `${APP_URL}/portal?tab=attendance&gaps=${String(from).slice(0, 7)}`
    const days = buildMonthReport({
      from, to, holidays,
      punches: (punchRows as any[]).filter((p) => p.employee_id === empId),
      leaves: (leaveRows as any[]).filter((l) => l.employee_id === empId),
      gaps: new Map(info.rows.map((r: any) => [String(r.gap_date).slice(0, 10), describeGap({ type: r.gap_type, punches: r.punch_times ?? '' })])),
    })

    const templateData = {
      employeeName: info.full_name,
      companyName: company?.name ?? '',
      fromDate: formatDateIL(from),
      toDate: formatDateIL(to),
      correctionUrl,
      days,
      gaps: info.rows.map((r: any) => ({
        date: formatDateIL(r.gap_date),
        weekday: WEEKDAYS[new Date(r.gap_date).getDay()],
        type: r.gap_type,
        punches: r.punch_times ?? '',
      })),
    }

    // One key per click (request_id from the screen), so payroll can send the same month again after
    // the employee fixed some days; a fixed per-month key made the mail service silently drop resends.
    const idempotencyKey = `attendance-gaps-${empId}-${from}-${to}-${request_id || crypto.randomUUID()}`

    const result = await sendTemplateEmailLogged(admin, 'attendance-gaps', info.email, {
      templateData,
      idempotencyKey,
    })
    if (result.sent) {
      queued++
    } else if (result.error) {
      errors.push(`${info.email}: ${result.error}`)
      not_sent.push({ employee_id: empId, full_name: info.full_name, reason: 'error', detail: result.error })
    } else {
      not_sent.push({ employee_id: empId, full_name: info.full_name, reason: 'suppressed', detail: info.email })
    }
  }

  return new Response(JSON.stringify({
    queued, skipped_no_email, total_employees: byEmp.size, errors, not_sent,
  }), {
    status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
})

import { EmailLayout } from '../email-layout.tsx'
import { emailStyles, emailTheme, type EmailBrand } from '../email-theme.ts'
/// <reference types="npm:@types/react@18.3.1" />
import * as React from 'npm:react@18.3.1'
import {
  Body, Button, Container, Head, Heading, Hr, Html, Img, Link,
  Preview, Section, Text,
} from 'npm:@react-email/components@0.0.22'
import type { TemplateEntry } from './registry.ts'

const SYSTEM_NAME = 'Tiful360'

interface Gap {
  date: string       // 'YYYY-MM-DD'
  weekday: string    // 'ראשון' etc
  type: 'empty' | 'odd'
  punches: string    // formatted existing punches
}

interface ReportDay {
  date: string       // 'DD/MM/YYYY'
  weekday: string
  punches: string
  note: string       // what is missing on a gap day, or the absence type
  gap: boolean
}

interface Props extends EmailBrand {
  employeeName?: string
  companyName?: string
  fromDate?: string
  toDate?: string
  gaps?: Gap[]
  /** The employee's whole month; gap days are painted yellow. Older sends had only `gaps`. */
  days?: ReportDay[]
  correctionUrl?: string
}

const GAP_YELLOW = '#fff36b'

const TYPE_LABEL: Record<string, string> = {
  empty: 'יום ללא החתמות',
  odd: 'מספר החתמות אי-זוגי',
}

const MISSING_IN = 'חסרה כניסה'
const MISSING_OUT = 'חסרה יציאה'

// Derives what is missing from the formatted punch list
// ("08:21 כניסה, 15:12 יציאה", ordered by time) by pairing entries with exits.
export function describeGap(g: Pick<Gap, 'type' | 'punches'>): string {
  if (g.type !== 'odd') return TYPE_LABEL[g.type] ?? g.type
  const missing = new Set<string>()
  let expectingOut = false
  for (const part of (g.punches ?? '').split(',')) {
    const p = part.trim()
    if (!p) continue
    if (p.endsWith('כניסה')) {
      if (expectingOut) missing.add(MISSING_OUT)
      expectingOut = true
    } else if (p.endsWith('יציאה')) {
      if (!expectingOut) missing.add(MISSING_IN)
      expectingOut = false
    } else {
      return TYPE_LABEL.odd
    }
  }
  if (expectingOut) missing.add(MISSING_OUT)
  return missing.size ? [...missing].join(' / ') : TYPE_LABEL.odd
}

const Email = ({
  companyLogoUrl,

  employeeName = 'עובד/ת',
  companyName,
  fromDate = '',
  toDate = '',
  gaps = [],
  days,
  correctionUrl = 'https://tiful360.com/portal',
}: Props) => (
  <EmailLayout companyName={companyName} companyLogoUrl={companyLogoUrl} preview={<>דוח הנוכחות שלך — {gaps.length} ימים להשלמה</>}>
        <>
          
          <Heading style={h1}>השלמת חוסרים בדוח הנוכחות</Heading>
          <Text style={text}>שלום {employeeName},</Text>
          <Text style={text}>
            מצורף דוח הנוכחות שלך{companyName ? ` ב${companyName}` : ''} לתקופה{' '}
            <strong>{fromDate}</strong> עד <strong>{toDate}</strong>. הימים המסומנים בצהוב
            ({gaps.length}) חסרים או חסרה בהם החתמה.
          </Text>
          <Text style={text}>
            אודה להשלמתך את הימים החסרים ואת ההחתמות שלא בוצעו — שעות כניסה ויציאה, מחלה (בצירוף אישור מחלה) או חופשה.
          </Text>

          <Section style={tableWrap}>
            {days?.length ? (
              <table style={tableStyle as any} cellPadding={0} cellSpacing={0}>
                <thead>
                  <tr>
                    <th style={th as any}>תאריך</th>
                    <th style={th as any}>יום</th>
                    <th style={th as any}>החתמות</th>
                    <th style={th as any}>הערה</th>
                  </tr>
                </thead>
                <tbody>
                  {days.map((d, i) => (
                    <tr key={i} style={{ backgroundColor: d.gap ? GAP_YELLOW : (i % 2 ? emailTheme.alternate : emailTheme.surface) }}>
                      <td style={td as any}>{d.date}</td>
                      <td style={td as any}>{d.weekday}</td>
                      <td style={td as any}>{d.punches || '—'}</td>
                      <td style={{ ...(td as any), fontWeight: d.gap ? 700 : 400 }}>{d.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <table style={tableStyle as any} cellPadding={0} cellSpacing={0}>
                <thead>
                  <tr>
                    <th style={th as any}>תאריך</th>
                    <th style={th as any}>יום</th>
                    <th style={th as any}>סוג פער</th>
                    <th style={th as any}>החתמות קיימות</th>
                  </tr>
                </thead>
                <tbody>
                  {gaps.map((g, i) => (
                    <tr key={i} style={{ backgroundColor: GAP_YELLOW }}>
                      <td style={td as any}>{g.date}</td>
                      <td style={td as any}>{g.weekday}</td>
                      <td style={td as any}>{describeGap(g)}</td>
                      <td style={td as any}>{g.punches || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Section>

          <Section style={buttonSection}>
            <Button style={button} href={correctionUrl}>להשלמת החוסרים</Button>
          </Section>
          <Text style={footer}>
            הכפתור פותח טופס באזור האישי: לכל יום חסר בוחרים השלמת שעות, מחלה (עם צירוף אישור מחלה) או חופשה.
            התשובות עוברות לאישור מחלקת השכר.
          </Text>
          <Hr style={divider} />
          <Text style={footer}>
            לשאלות ניתן לפנות למחלקת השכר.
          </Text>
        </>
        <Text style={bottomFooter}>
          © {new Date().getFullYear()} {SYSTEM_NAME}. כל הזכויות שמורות.
        </Text>
      </EmailLayout>
)

export const template = {
  component: Email,
  subject: (d: Props) => `דוח נוכחות — השלמת ${d?.gaps?.length ? `${d.gaps.length} ` : ''}ימים חסרים`,
  displayName: 'דוח פערי החתמה לעובד',
  previewData: {
    employeeName: 'יוסי כהן',
    companyName: 'חברת דוגמה',
    fromDate: '01/05/2026',
    toDate: '31/05/2026',
    correctionUrl: 'https://tiful360.com/portal?tab=attendance&gaps=2026-05',
    days: [
      { date: '11/05/2026', weekday: 'שני', punches: '07:58 כניסה, 16:02 יציאה', note: '', gap: false },
      { date: '12/05/2026', weekday: 'שלישי', punches: '', note: 'יום ללא החתמות', gap: true },
      { date: '13/05/2026', weekday: 'רביעי', punches: '', note: 'חופשה', gap: false },
      { date: '14/05/2026', weekday: 'חמישי', punches: '08:12 כניסה', note: 'חסרה יציאה', gap: true },
    ],
    gaps: [
      { date: '12/05/2026', weekday: 'שלישי', type: 'empty', punches: '' },
      { date: '14/05/2026', weekday: 'חמישי', type: 'odd', punches: '08:12 כניסה' },
    ],
  },
} satisfies TemplateEntry

const divider = emailStyles.divider
const h1 = emailStyles.heading
const text = emailStyles.text
const tableWrap = { margin: '16px 0' }
const tableStyle = emailStyles.table
const th = emailStyles.th
const td = emailStyles.td
const buttonSection = { textAlign: 'right' as const, margin: '24px 0 8px' }
const button = emailStyles.button
const footer = emailStyles.footer
const bottomFooter = emailStyles.footer

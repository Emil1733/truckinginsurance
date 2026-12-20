/**
 * Lead alert emails for the /price-check funnel.
 *
 * Sends through Resend's HTTP API so the project needs no extra mail package.
 * Configuration is optional: without RESEND_API_KEY the alert is skipped and
 * the lead save is never affected. Delivery is best effort after the response.
 */

const RESEND_ENDPOINT = 'https://api.resend.com/emails';
const DEFAULT_RECIPIENT = 'tevatrosyan13.17@gmail.com';
const DEFAULT_FROM = 'Truck Coverage Experts <leads@truckcoverageexperts.com>';

export type LeadAlert = {
  leadId: string;
  submittedAt: Date;
  driverName: string;
  phone: string;
  email: string | null;
  company: string | null;
  dotNumber: string | null;
  state: string | null;
  trucks: string | null;
  haulType: string | null;
  callbackWindow: string | null;
  insured: string | null;
  renewalDate: string | null;
  cdlYears: number | null;
  score: number | null;
  gaps: string[];
  problem: string | null;
  isDuplicate: boolean;
  landingUrl: string | null;
  referrer: string | null;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  utmTerm: string | null;
  utmContent: string | null;
  fbclid: string | null;
  gclid: string | null;
};

export function isLeadNotifyConfigured(): boolean {
  return Boolean((process.env.RESEND_API_KEY ?? '').trim());
}

function recipients(): string[] {
  const configured = (process.env.LEAD_NOTIFY_EMAIL ?? '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);
  return configured.length > 0 ? configured : [DEFAULT_RECIPIENT];
}

function sender(): string {
  return (process.env.LEAD_NOTIFY_FROM ?? '').trim() || DEFAULT_FROM;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) {
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
  }
  if (digits.length === 11 && digits.startsWith('1')) {
    return `+1 (${digits.slice(1, 4)}) ${digits.slice(4, 7)}-${digits.slice(7)}`;
  }
  return phone;
}

function formatSubmitted(at: Date): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Los_Angeles',
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(at) + ' PT';
  } catch {
    return at.toISOString();
  }
}

function subjectFor(lead: LeadAlert): string {
  const bits: string[] = [];
  if (lead.state) bits.push(lead.state);
  if (lead.trucks) bits.push(`${lead.trucks} truck${lead.trucks === '1' ? '' : 's'}`);
  const detail = bits.length > 0 ? ` (${bits.join(', ')})` : '';
  const repeat = lead.isDuplicate ? '[Repeat] ' : '';
  return `${repeat}New lead: ${lead.driverName}${detail}`;
}

type Row = [label: string, value: string | null];

function rowsFor(lead: LeadAlert): Row[] {
  return [
    ['Name', lead.driverName],
    ['Phone', formatPhone(lead.phone)],
    ['Email', lead.email],
    ['Company', lead.company],
    ['DOT number', lead.dotNumber],
    ['State', lead.state],
    ['Trucks', lead.trucks],
    ['Haul', lead.haulType],
    ['Shopping for', lead.problem],
    ['Callback window', lead.callbackWindow],
    ['Current insurance', lead.insured],
    ['Renewal date', lead.renewalDate],
    ['Driving experience', lead.cdlYears !== null ? `${lead.cdlYears} years` : null],
    ['Lead score', lead.score !== null ? `${lead.score}/100` : null],
    ['Gaps', lead.gaps.length > 0 ? lead.gaps.join('; ') : null],
  ];
}

function attributionRows(lead: LeadAlert): Row[] {
  const utm = [lead.utmSource, lead.utmMedium, lead.utmCampaign, lead.utmTerm, lead.utmContent]
    .filter(Boolean)
    .join(' / ');
  return [
    ['Landing page', lead.landingUrl],
    ['Referrer', lead.referrer],
    ['UTM', utm || null],
    ['fbclid', lead.fbclid],
    ['gclid', lead.gclid],
  ];
}

function buildText(lead: LeadAlert): string {
  const lines: string[] = [];
  lines.push(lead.isDuplicate ? 'REPEAT PRICE-CHECK LEAD' : 'NEW PRICE-CHECK LEAD');
  lines.push('');
  for (const [label, value] of rowsFor(lead)) {
    if (value) lines.push(`${label}: ${value}`);
  }
  lines.push('');
  lines.push('Attribution');
  for (const [label, value] of attributionRows(lead)) {
    if (value) lines.push(`${label}: ${value}`);
  }
  lines.push('');
  lines.push(`Lead ID: ${lead.leadId}`);
  lines.push(`Submitted: ${formatSubmitted(lead.submittedAt)}`);
  if (lead.isDuplicate) {
    lines.push('Note: this phone or email already exists in the leads table.');
  }
  return lines.join('\n');
}

function buildHtml(lead: LeadAlert): string {
  const cell = 'padding:10px 12px;border-bottom:1px solid #e7e5e4;vertical-align:top;';
  const labelCell = `${cell}width:170px;color:#57534e;font-size:13px;font-weight:600;`;
  const valueCell = `${cell}color:#1c1917;font-size:15px;`;

  const renderRows = (rows: Row[]) =>
    rows
      .filter(([, value]) => Boolean(value))
      .map(([label, value]) => {
        const safe = escapeHtml(value as string);
        let rendered = safe;
        if (label === 'Phone') {
          rendered = `<a href="tel:${escapeHtml(lead.phone.replace(/[^\d+]/g, ''))}" style="color:#b45309;text-decoration:none;font-weight:600;">${safe}</a>`;
        } else if (label === 'Email') {
          rendered = `<a href="mailto:${safe}" style="color:#b45309;text-decoration:none;">${safe}</a>`;
        }
        return `<tr><td style="${labelCell}">${escapeHtml(label)}</td><td style="${valueCell}">${rendered}</td></tr>`;
      })
      .join('');

  const banner = lead.isDuplicate
    ? '<div style="background:#fef3c7;color:#92400e;padding:10px 16px;border-radius:8px;font-size:13px;margin-bottom:16px;">This phone or email already exists in the leads table. It may be a repeat submitter.</div>'
    : '';

  return `<!doctype html>
<html>
  <body style="margin:0;padding:0;background:#f5f5f4;font-family:Arial,Helvetica,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f4;padding:24px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="640" cellpadding="0" cellspacing="0" style="max-width:640px;width:100%;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e7e5e4;">
            <tr>
              <td style="background:#1c1917;padding:20px 24px;">
                <div style="color:#fbbf24;font-size:12px;letter-spacing:1.5px;font-weight:700;">TRUCK COVERAGE EXPERTS</div>
                <div style="color:#ffffff;font-size:22px;font-weight:700;margin-top:4px;">${lead.isDuplicate ? 'Repeat price-check lead' : 'New price-check lead'}</div>
                <div style="color:#a8a29e;font-size:13px;margin-top:4px;">${escapeHtml(formatSubmitted(lead.submittedAt))}</div>
              </td>
            </tr>
            <tr>
              <td style="padding:20px 24px 8px;">
                ${banner}
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${renderRows(rowsFor(lead))}</table>
              </td>
            </tr>
            <tr>
              <td style="padding:8px 24px 20px;">
                <div style="color:#78716c;font-size:12px;font-weight:700;letter-spacing:1px;margin:8px 0 4px;">ATTRIBUTION</div>
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${renderRows(attributionRows(lead))}</table>
              </td>
            </tr>
            <tr>
              <td style="background:#fafaf9;padding:14px 24px;border-top:1px solid #e7e5e4;">
                <div style="color:#78716c;font-size:12px;">Lead ID: ${escapeHtml(lead.leadId)}</div>
                <div style="color:#a8a29e;font-size:12px;margin-top:4px;">Sent automatically from the /price-check funnel.</div>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

type SendResult = { sent: boolean; id?: string; error?: string };

async function postToResend(payload: Record<string, unknown>, apiKey: string): Promise<SendResult> {
  const response = await fetch(RESEND_ENDPOINT, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(10_000),
  });
  const body = (await response.json().catch(() => null)) as { id?: string; message?: string } | null;
  if (response.ok && body?.id) {
    return { sent: true, id: body.id };
  }
  const message = body?.message ?? `HTTP ${response.status}`;
  return { sent: false, error: message };
}

/**
 * Send the alert with two short retries. Never throws: callers only log.
 * Returns sent:false with a reason when Resend is not configured.
 */
export async function sendLeadAlert(lead: LeadAlert): Promise<SendResult> {
  const apiKey = (process.env.RESEND_API_KEY ?? '').trim();
  if (!apiKey) return { sent: false, error: 'not_configured' };

  const payload: Record<string, unknown> = {
    from: sender(),
    to: recipients(),
    subject: subjectFor(lead),
    text: buildText(lead),
    html: buildHtml(lead),
  };
  if (lead.email) payload.reply_to = lead.email;

  let lastError = 'unknown_error';
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const result = await postToResend(payload, apiKey);
      if (result.sent) return result;
      lastError = result.error ?? 'unknown_error';
      // A bad key or rejected recipient will not fix itself; stop early.
      if (!/^(HTTP 5\d\d|HTTP 429)/.test(lastError)) break;
    } catch (error) {
      lastError = error instanceof Error ? error.message : 'network_error';
    }
    if (attempt < 3) {
      await new Promise((resolve) => setTimeout(resolve, attempt * 600));
    }
  }
  return { sent: false, error: lastError };
}

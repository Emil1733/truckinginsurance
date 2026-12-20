import { NextResponse } from 'next/server';
import { leadWriteClient } from '@/lib/supabase-lead-write';
import { renewalDate } from '@/lib/lead-attribution';

async function leadExists(supabase: any, email?: string, phone?: string) {
  if (!email && !phone) return false;
  try {
    const { data, error } = await supabase.rpc('lead_exists', {
      p_email: email || null,
      p_phone: phone || null,
    });
    if (error) {
      console.error('Duplicate check error:', error);
      return false;
    }
    return data === true;
  } catch (error) {
    console.error('Duplicate check failed:', error);
    return false;
  }
}

function attributionSummary({ landingPage, utmSource, utmMedium, utmCampaign, gclid, referrer }: {
  landingPage?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  gclid?: string;
  referrer?: string;
}) {
  return [
    `Page: ${landingPage || 'unknown'}`,
    `UTM source: ${utmSource || 'none'}`,
    `UTM medium: ${utmMedium || 'none'}`,
    `UTM campaign: ${utmCampaign || 'none'}`,
    `GCLID: ${gclid || 'none'}`,
    `Referrer: ${referrer || 'direct'}`,
  ].join(' | ');
}

export async function POST(request: Request) {
  try {
    const { name, phone, email, businessType, state, authorityStatus, landingPage, utmSource, utmMedium, utmCampaign, gclid, referrer, consent, dot, readinessReport, primaryProblem, cargo, radius, renewalDate: requestedRenewalDate, originatingPage } = await request.json();

    const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (!SUPABASE_URL) return NextResponse.json({ error: 'Lead storage is unavailable' }, { status: 503 });
    const supabase = leadWriteClient;

    if (dot && email) {
      const { error } = await supabase.from('leads').insert({ driver_name: `DOT lookup: ${dot}`, phone: 'Not provided', email, violation_code: 'DOT lookup', source: 'website:/dot-insurance-lookup', status: 'new' });
      if (error) return NextResponse.json({ error: 'Lead could not be saved' }, { status: 500 });
      return NextResponse.json({ success: true, message: 'Lead captured successfully' });
    }

    if (readinessReport) {
      if (!name || !email || !businessType || !state) {
        return NextResponse.json({ error: 'Required readiness details are missing' }, { status: 400 });
      }
      const hasConsent = consent === true || consent === 'true' || consent === 'yes';
      if (!hasConsent) return NextResponse.json({ error: 'Consent is required to request a readiness report' }, { status: 400 });

      if (await leadExists(supabase, email, phone)) {
        return NextResponse.json({ success: true, duplicate: true, message: 'Readiness request already received' });
      }

      const source = `website${landingPage ? `:${landingPage}` : ''}${utmSource ? `:${utmSource}` : ''}${utmMedium ? `:${utmMedium}` : ''}`;
      const notes = `Readiness report | Problem: ${primaryProblem || 'General preparation'} | Authority: ${authorityStatus || 'Not provided'} | Cargo: ${cargo || 'Not provided'} | Radius: ${radius || 'Not provided'} | Contact consent: Yes | ${attributionSummary({ landingPage, utmSource, utmMedium, utmCampaign, gclid, referrer })}`;
      const { error } = await supabase.from('leads').insert({ driver_name: name, phone: phone || 'Not provided', email, violation_code: `Readiness | ${primaryProblem || 'General preparation'} | ${businessType} | ${state}`, source, status: 'new', notes });
      if (error) return NextResponse.json({ error: 'Readiness request could not be saved' }, { status: 500 });
      return NextResponse.json({ success: true, message: 'Readiness report requested' });
    }
    if (!name || !phone || !email || !businessType || !state || !authorityStatus) {
      return NextResponse.json({ error: 'Required lead details are missing' }, { status: 400 });
    }

    const renewal = renewalDate(requestedRenewalDate);
    const notes = [
      renewal && `Renewal date: ${renewal}`,
      typeof originatingPage === 'string' && originatingPage.startsWith('/') && `Originating page: ${originatingPage.slice(0, 300)}`,
      attributionSummary({ landingPage, utmSource, utmMedium, utmCampaign, gclid, referrer }),
    ].filter(Boolean).join(' | ');

    // Keep a durable record of each quote request even when the contact already exists.
    const { error } = await supabase
      .from('leads')
      .insert([
        { 
          driver_name: name,
          phone,
          email,
          violation_code: `${businessType} | ${state} | ${authorityStatus}`,
          source: `website${landingPage ? `:${landingPage}` : ''}${utmSource ? `:${utmSource}` : ''}${utmMedium ? `:${utmMedium}` : ''}`,
          status: 'new',
          notes,
        }
      ]);

    if (error) {
      console.error('Supabase insert error:', error);
      return NextResponse.json({ error: 'Lead could not be saved' }, { status: 500 });
    }

    return NextResponse.json({ success: true, message: 'Lead captured successfully' });

  } catch (error) {
    console.error('Lead Capture API Error:', error);
    return NextResponse.json({ error: 'Failed to process lead.' }, { status: 500 });
  }
}

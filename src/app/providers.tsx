'use client'
import posthog from 'posthog-js'
import { PostHogProvider } from 'posthog-js/react'
import { useEffect } from 'react'

export function CSPostHogProvider({ children }: { children: React.ReactNode }) {
    useEffect(() => {
      posthog.init(process.env.NEXT_PUBLIC_POSTHOG_KEY || '', {
        api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST || 'https://us.i.posthog.com',
        person_profiles: 'identified_only', // or 'always' to create profiles for anonymous users as well
        capture_pageview: false, // Disable automatic pageview capture, as we capture manually
        // The site only calls posthog.capture(): skip the session recorder,
        // surveys, and the decide call so slow connections never download
        // those scripts (~130KB combined) or run their boot code.
        disable_session_recording: true,
        disable_surveys: true,
        advanced_disable_decide: true,
      })
    }, [])

    return <PostHogProvider client={posthog}>{children}</PostHogProvider>
  }

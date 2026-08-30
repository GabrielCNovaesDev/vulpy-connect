/// <reference types="npm:@types/react@18.3.1" />
import * as React from 'npm:react@18.3.1'

export interface TemplateEntry {
  component: React.ComponentType<any>
  subject: string | ((data: Record<string, any>) => string)
  to?: string
  displayName?: string
  previewData?: Record<string, any>
}

import { template as eventRegistrationConfirmed } from './event-registration-confirmed.tsx'
import { template as eventReminder24h } from './event-reminder-24h.tsx'
import { template as certificateReady } from './certificate-ready.tsx'
import { template as welcome } from './welcome.tsx'
import { template as weeklyNewsletter } from './weekly-newsletter.tsx'
import { template as newEventAnnouncement } from './new-event-announcement.tsx'

export const TEMPLATES: Record<string, TemplateEntry> = {
  'event-registration-confirmed': eventRegistrationConfirmed,
  'event-reminder-24h': eventReminder24h,
  'certificate-ready': certificateReady,
  'welcome': welcome,
  'weekly-newsletter': weeklyNewsletter,
  'new-event-announcement': newEventAnnouncement,
}

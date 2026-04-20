import * as React from 'npm:react@18.3.1'
import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Preview,
  Section,
  Text,
  Hr,
} from 'npm:@react-email/components@0.0.22'
import type { TemplateEntry } from './registry.ts'

const SITE_NAME = 'Vulpy Connect'
const BRAND = '#4C1D95'

interface Props {
  userName?: string
  eventTitle?: string
  eventDate?: string
  eventLocation?: string
  eventModality?: string
  eventUrl?: string
  transmissionLink?: string
}

const EventReminder24hEmail = ({
  userName,
  eventTitle,
  eventDate,
  eventLocation,
  eventModality,
  eventUrl,
  transmissionLink,
}: Props) => (
  <Html lang="pt-BR" dir="ltr">
    <Head />
    <Preview>Seu evento é amanhã — {eventTitle ?? ''}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Heading style={h1}>Seu evento é amanhã! ⏰</Heading>
        <Text style={text}>
          {userName ? `Olá, ${userName}!` : 'Olá!'} Passando para lembrar que
          você está inscrito em um evento que começa em aproximadamente 24
          horas.
        </Text>

        <Section style={card}>
          <Text style={cardTitle}>{eventTitle ?? 'Evento'}</Text>
          {eventDate && <Text style={cardLine}>📅 {eventDate}</Text>}
          {eventModality && <Text style={cardLine}>🎯 {eventModality}</Text>}
          {eventLocation && <Text style={cardLine}>📍 {eventLocation}</Text>}
          {transmissionLink && (
            <Text style={cardLine}>🔗 Link de transmissão disponível</Text>
          )}
        </Section>

        {eventUrl && (
          <Section style={{ textAlign: 'center', margin: '28px 0' }}>
            <Button href={eventUrl} style={button}>
              Ver evento
            </Button>
          </Section>
        )}

        <Text style={text}>
          Lembre-se de fazer o check-in no dia para garantir seu certificado e
          XP.
        </Text>

        <Hr style={hr} />
        <Text style={footer}>Equipe {SITE_NAME}</Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: EventReminder24hEmail,
  subject: (d: Record<string, any>) =>
    `⏰ Lembrete: ${d?.eventTitle ?? 'seu evento'} é amanhã`,
  displayName: 'Lembrete 24h antes do evento',
  previewData: {
    userName: 'João',
    eventTitle: 'Workshop de React Avançado',
    eventDate: '25/04/2026 às 19h',
    eventLocation: 'Auditório Bloco A',
    eventModality: 'Presencial',
    eventUrl: 'https://vulpy-connect.lovable.app/evento/123',
  },
} satisfies TemplateEntry

const main = {
  backgroundColor: '#ffffff',
  fontFamily:
    '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
}
const container = { padding: '24px', maxWidth: '560px' }
const h1 = {
  fontSize: '24px',
  fontWeight: 'bold',
  color: BRAND,
  margin: '0 0 16px',
}
const text = {
  fontSize: '15px',
  color: '#374151',
  lineHeight: '1.6',
  margin: '0 0 16px',
}
const card = {
  backgroundColor: '#F5F3FF',
  border: `1px solid ${BRAND}`,
  borderRadius: '8px',
  padding: '20px',
  margin: '20px 0',
}
const cardTitle = {
  fontSize: '17px',
  fontWeight: 'bold',
  color: BRAND,
  margin: '0 0 12px',
}
const cardLine = { fontSize: '14px', color: '#4B5563', margin: '4px 0' }
const button = {
  backgroundColor: BRAND,
  color: '#ffffff',
  padding: '12px 24px',
  borderRadius: '8px',
  textDecoration: 'none',
  fontWeight: 'bold',
  fontSize: '14px',
}
const hr = { borderColor: '#E5E7EB', margin: '28px 0 16px' }
const footer = { fontSize: '12px', color: '#9CA3AF', margin: 0 }

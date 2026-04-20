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
}

const EventRegistrationConfirmedEmail = ({
  userName,
  eventTitle,
  eventDate,
  eventLocation,
  eventModality,
  eventUrl,
}: Props) => (
  <Html lang="pt-BR" dir="ltr">
    <Head />
    <Preview>Inscrição confirmada — {eventTitle ?? 'seu evento'}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Heading style={h1}>Inscrição confirmada! 🎉</Heading>
        <Text style={text}>
          {userName ? `Olá, ${userName}!` : 'Olá!'} Sua inscrição foi
          confirmada com sucesso.
        </Text>

        <Section style={card}>
          <Text style={cardTitle}>{eventTitle ?? 'Evento'}</Text>
          {eventDate && <Text style={cardLine}>📅 {eventDate}</Text>}
          {eventModality && <Text style={cardLine}>🎯 {eventModality}</Text>}
          {eventLocation && <Text style={cardLine}>📍 {eventLocation}</Text>}
        </Section>

        {eventUrl && (
          <Section style={{ textAlign: 'center', margin: '28px 0' }}>
            <Button href={eventUrl} style={button}>
              Ver detalhes do evento
            </Button>
          </Section>
        )}

        <Text style={text}>
          Não esqueça de fazer o check-in no dia do evento para garantir seu
          certificado e ganhar XP.
        </Text>

        <Hr style={hr} />
        <Text style={footer}>Equipe {SITE_NAME}</Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: EventRegistrationConfirmedEmail,
  subject: (d: Record<string, any>) =>
    `Inscrição confirmada — ${d?.eventTitle ?? 'seu evento'}`,
  displayName: 'Inscrição em evento confirmada',
  previewData: {
    userName: 'Maria',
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

/// <reference types="npm:@types/react@18.3.1" />
import * as React from 'npm:react@18.3.1'
import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Link,
  Preview,
  Section,
  Text,
} from 'npm:@react-email/components@0.0.22'
import type { TemplateEntry } from './registry.ts'

const SITE_NAME = 'Vulpy Connect'
const APP_URL = Deno.env.get('SITE_URL') || 'https://vulpyacademy.com'

interface NewsletterEvent {
  id: string
  title: string
  area: string
  event_date: string
  group_name: string
}

interface WeeklyNewsletterProps {
  name?: string
  events?: NewsletterEvent[]
}

const formatDate = (iso: string) => {
  try {
    return new Date(iso).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'long',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return iso
  }
}

const WeeklyNewsletterEmail = ({ name, events = [] }: WeeklyNewsletterProps) => (
  <Html lang="pt-BR" dir="ltr">
    <Head />
    <Preview>Eventos recomendados para você nesta semana 🎓</Preview>
    <Body style={main}>
      <Container style={container}>
        <Heading style={h1}>Olá, {name || 'estudante'}! 👋</Heading>
        <Text style={text}>
          Selecionamos os eventos das suas áreas de interesse que acontecem nas
          próximas duas semanas. Garanta sua vaga e continue aprendendo!
        </Text>

        <Section>
          {events.map((event) => (
            <Section key={event.id} style={card}>
              <Heading as="h2" style={h2}>
                {event.title}
              </Heading>
              <Text style={meta}>
                <strong>Área:</strong> {event.area}
              </Text>
              <Text style={meta}>
                <strong>Data:</strong> {formatDate(event.event_date)}
              </Text>
              <Text style={meta}>
                <strong>Grupo:</strong> {event.group_name}
              </Text>
              <Button href={`${APP_URL}/evento/${event.id}`} style={button}>
                Ver evento
              </Button>
            </Section>
          ))}
        </Section>

        <Hr style={hr} />

        <Section style={{ textAlign: 'center' as const }}>
          <Link href={`${APP_URL}/eventos`} style={link}>
            Ver todos os eventos →
          </Link>
        </Section>

        <Text style={footer}>
          Você está recebendo este email porque ativou a newsletter no {SITE_NAME}.
          <br />
          Para alterar suas preferências, acesse{' '}
          <Link href={`${APP_URL}/perfil`} style={link}>
            seu perfil
          </Link>
          .
        </Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: WeeklyNewsletterEmail,
  subject: 'Seus eventos recomendados desta semana 🎓',
  displayName: 'Newsletter semanal',
  previewData: {
    name: 'Maria',
    events: [
      {
        id: '00000000-0000-0000-0000-000000000001',
        title: 'Workshop de Cardiologia Clínica',
        area: 'cardiologia',
        event_date: new Date(Date.now() + 86400000 * 3).toISOString(),
        group_name: 'Liga de Cardiologia',
      },
      {
        id: '00000000-0000-0000-0000-000000000002',
        title: 'Atualização em Neurologia',
        area: 'neurologia',
        event_date: new Date(Date.now() + 86400000 * 7).toISOString(),
        group_name: 'Grupo de Estudos NeuroBR',
      },
    ],
  },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, sans-serif' }
const container = { padding: '24px', maxWidth: '600px' }
const h1 = { fontSize: '24px', fontWeight: 'bold', color: '#4C1D95', margin: '0 0 16px' }
const h2 = { fontSize: '18px', fontWeight: 'bold', color: '#1f2937', margin: '0 0 8px' }
const text = { fontSize: '15px', color: '#374151', lineHeight: '1.6', margin: '0 0 24px' }
const card = {
  border: '1px solid #e5e7eb',
  borderRadius: '8px',
  padding: '16px',
  margin: '0 0 16px',
}
const meta = { fontSize: '14px', color: '#4b5563', margin: '4px 0' }
const button = {
  backgroundColor: '#4C1D95',
  color: '#ffffff',
  padding: '10px 20px',
  borderRadius: '6px',
  fontSize: '14px',
  fontWeight: 'bold',
  textDecoration: 'none',
  display: 'inline-block',
  marginTop: '12px',
}
const hr = { borderColor: '#e5e7eb', margin: '24px 0' }
const link = { color: '#4C1D95', textDecoration: 'underline' }
const footer = {
  fontSize: '12px',
  color: '#9ca3af',
  margin: '24px 0 0',
  textAlign: 'center' as const,
  lineHeight: '1.5',
}

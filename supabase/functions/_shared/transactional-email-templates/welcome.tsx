import * as React from 'npm:react@18.3.1'
import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  Preview,
  Section,
  Text,
  Button,
  Hr,
} from 'npm:@react-email/components@0.0.22'
import type { TemplateEntry } from './registry.ts'

const SITE_NAME = 'Vulpy'
const SITE_URL = Deno.env.get('SITE_URL') || 'https://vulpyacademy.com'

interface WelcomeProps {
  name?: string
}

const WelcomeEmail = ({ name }: WelcomeProps) => (
  <Html lang="pt-BR" dir="ltr">
    <Head />
    <Preview>Bem-vindo(a) à {SITE_NAME} — sua jornada acadêmica começa agora</Preview>
    <Body style={main}>
      <Container style={container}>
        <Section style={header}>
          <Heading style={h1}>
            {name ? `Bem-vindo(a), ${name}!` : `Bem-vindo(a) à ${SITE_NAME}!`}
          </Heading>
        </Section>

        <Section style={content}>
          <Text style={text}>
            Que bom ter você aqui. A {SITE_NAME} conecta estudantes universitários
            com grupos de estudo, eventos acadêmicos e oportunidades para evoluir
            na sua carreira.
          </Text>

          <Text style={text}>
            <strong>O que você pode fazer agora:</strong>
          </Text>

          <Text style={listItem}>🎯 Explorar grupos de estudo da sua área</Text>
          <Text style={listItem}>📅 Se inscrever em eventos e workshops</Text>
          <Text style={listItem}>🏆 Ganhar XP, conquistas e certificados</Text>
          <Text style={listItem}>💼 Construir seu portfólio acadêmico</Text>

          <Section style={buttonContainer}>
            <Button href={SITE_URL} style={button}>
              Acessar a plataforma
            </Button>
          </Section>

          <Hr style={hr} />

          <Text style={footer}>
            Se tiver dúvidas, é só responder este email. Estamos aqui para ajudar.
            <br />
            — Equipe {SITE_NAME}
          </Text>
        </Section>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: WelcomeEmail,
  subject: `Bem-vindo(a) à ${SITE_NAME}!`,
  displayName: 'Boas-vindas',
  previewData: { name: 'Gabriel' },
} satisfies TemplateEntry

const main = {
  backgroundColor: '#ffffff',
  fontFamily:
    '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Oxygen, Ubuntu, sans-serif',
}

const container = {
  margin: '0 auto',
  padding: '32px 24px',
  maxWidth: '560px',
}

const header = {
  paddingBottom: '8px',
}

const content = {
  paddingTop: '8px',
}

const h1 = {
  fontSize: '26px',
  fontWeight: '700',
  color: '#4C1D95',
  margin: '0 0 16px',
  lineHeight: '1.3',
}

const text = {
  fontSize: '15px',
  color: '#374151',
  lineHeight: '1.6',
  margin: '0 0 16px',
}

const listItem = {
  fontSize: '15px',
  color: '#374151',
  lineHeight: '1.8',
  margin: '0 0 6px',
  paddingLeft: '4px',
}

const buttonContainer = {
  textAlign: 'center' as const,
  margin: '32px 0 16px',
}

const button = {
  backgroundColor: '#4C1D95',
  color: '#ffffff',
  padding: '12px 28px',
  borderRadius: '8px',
  fontSize: '15px',
  fontWeight: '600',
  textDecoration: 'none',
  display: 'inline-block',
}

const hr = {
  borderColor: '#e5e7eb',
  margin: '32px 0 24px',
}

const footer = {
  fontSize: '13px',
  color: '#6b7280',
  lineHeight: '1.6',
  margin: '0',
}

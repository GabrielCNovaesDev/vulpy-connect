import { useState } from 'react';
import jsPDF from 'jspdf';
import { Button } from '@/components/ui/button';
import { FileDown, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { getLevelTitle } from '@/lib/gamification';
import { COURSES } from '@/lib/constants';
import { useToast } from '@/hooks/use-toast';

interface CurriculumProfile {
  full_name: string;
  main_course?: string | null;
  bio?: string | null;
  linkedin_url?: string | null;
  github_url?: string | null;
}

interface CurriculumCertificate {
  issued_at: string;
  events: {
    title: string;
    area: string;
    workload_hours: number;
  } | null;
}

interface CurriculumXP {
  total_xp: number;
  level: number;
}

interface Props {
  profile: CurriculumProfile;
  certificates: CurriculumCertificate[];
  userXP: CurriculumXP;
  totalHours: number;
  variant?: 'default' | 'outline';
  size?: 'default' | 'sm' | 'lg';
}

const PRIMARY: [number, number, number] = [124, 58, 237]; // #7c3aed
const TEXT: [number, number, number] = [30, 30, 35];
const MUTED: [number, number, number] = [110, 110, 120];
const BORDER: [number, number, number] = [220, 220, 228];

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

const courseLabel = (id?: string | null) =>
  id ? COURSES.find((c) => c.id === id)?.label || id : null;

export function CurriculumExport({
  profile,
  certificates,
  userXP,
  totalHours,
  variant = 'outline',
  size = 'default',
}: Props) {
  const [generating, setGenerating] = useState(false);
  const { toast } = useToast();

  const generatePDF = async () => {
    setGenerating(true);
    try {
      const doc = new jsPDF({ unit: 'mm', format: 'a4' });
      const pageW = doc.internal.pageSize.getWidth();
      const pageH = doc.internal.pageSize.getHeight();
      const marginX = 18;
      const contentW = pageW - marginX * 2;
      let y = 0;

      doc.setFont('helvetica', 'normal');

      // ===== HEADER =====
      doc.setFillColor(...PRIMARY);
      doc.rect(0, 0, pageW, 28, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(16);
      doc.text('VULPY CONNECT', marginX, 13);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(11);
      doc.text('Histórico Acadêmico', marginX, 20);
      doc.setFontSize(9);
      const today = format(new Date(), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR });
      doc.text(`Emitido em: ${today}`, pageW - marginX, 13, { align: 'right' });

      y = 40;

      // ===== STUDENT DATA =====
      doc.setTextColor(...PRIMARY);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.text('DADOS DO ALUNO', marginX, y);
      doc.setDrawColor(...PRIMARY);
      doc.setLineWidth(0.5);
      doc.line(marginX, y + 1.5, marginX + 45, y + 1.5);
      y += 8;

      const drawField = (label: string, value: string) => {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.setTextColor(...TEXT);
        doc.text(`${label}:`, marginX, y);
        doc.setFont('helvetica', 'normal');
        const labelW = doc.getTextWidth(`${label}: `);
        const wrapped = doc.splitTextToSize(value, contentW - labelW);
        doc.text(wrapped, marginX + labelW, y);
        y += 5 * wrapped.length + 1;
      };

      drawField('Nome', profile.full_name);
      const course = courseLabel(profile.main_course);
      if (course) drawField('Curso', course);
      drawField(
        'Nível',
        `${userXP.level} — ${getLevelTitle(userXP.level)} (${userXP.total_xp} XP)`
      );
      if (profile.linkedin_url) drawField('LinkedIn', profile.linkedin_url);
      if (profile.github_url) drawField('GitHub', profile.github_url);

      if (profile.bio) {
        y += 2;
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(9);
        doc.setTextColor(...MUTED);
        const bioLines = doc.splitTextToSize(profile.bio, contentW);
        doc.text(bioLines, marginX, y);
        y += 4 * bioLines.length;
      }

      y += 6;

      // ===== SUMMARY =====
      doc.setTextColor(...PRIMARY);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.text('RESUMO', marginX, y);
      doc.line(marginX, y + 1.5, marginX + 22, y + 1.5);
      y += 8;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(...TEXT);
      doc.text(`Total de certificados: ${certificates.length}`, marginX, y);
      y += 5;
      doc.text(`Total de horas acumuladas: ${totalHours}h`, marginX, y);
      y += 10;

      // ===== CERTIFICATES TABLE =====
      doc.setTextColor(...PRIMARY);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.text('CERTIFICADOS', marginX, y);
      doc.line(marginX, y + 1.5, marginX + 32, y + 1.5);
      y += 6;

      // Column widths
      const colEvent = contentW * 0.46;
      const colArea = contentW * 0.22;
      const colHours = contentW * 0.14;
      const colDate = contentW * 0.18;
      const colsX = [
        marginX,
        marginX + colEvent,
        marginX + colEvent + colArea,
        marginX + colEvent + colArea + colHours,
      ];
      const rowPadX = 2;
      const headerH = 8;
      const lineH = 4.2;
      const footerReserve = 18;

      const drawTableHeader = () => {
        doc.setFillColor(...PRIMARY);
        doc.rect(marginX, y, contentW, headerH, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.text('Evento', colsX[0] + rowPadX, y + 5.4);
        doc.text('Área', colsX[1] + rowPadX, y + 5.4);
        doc.text('C.H.', colsX[2] + rowPadX, y + 5.4);
        doc.text('Emissão', colsX[3] + rowPadX, y + 5.4);
        y += headerH;
      };

      const drawFooter = () => {
        const fy = pageH - 12;
        doc.setDrawColor(...BORDER);
        doc.setLineWidth(0.2);
        doc.line(marginX, fy - 4, pageW - marginX, fy - 4);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(...MUTED);
        doc.text('Documento gerado pela plataforma Vulpy Connect', marginX, fy);
        doc.text(
          'Verifique autenticidade em: vulpyconnect.com/validar',
          pageW - marginX,
          fy,
          { align: 'right' }
        );
        const pageNum = doc.getNumberOfPages();
        doc.text(`Página ${pageNum}`, pageW / 2, fy + 4, { align: 'center' });
      };

      const newPage = () => {
        drawFooter();
        doc.addPage();
        y = 18;
        drawTableHeader();
      };

      if (certificates.length === 0) {
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(10);
        doc.setTextColor(...MUTED);
        doc.text('Nenhum certificado emitido ainda.', marginX, y + 6);
        y += 12;
      } else {
        drawTableHeader();

        const sorted = [...certificates].sort(
          (a, b) => new Date(b.issued_at).getTime() - new Date(a.issued_at).getTime()
        );

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.setTextColor(...TEXT);

        sorted.forEach((cert, idx) => {
          const ev = cert.events;
          const title = ev?.title || '—';
          const area = ev?.area || '—';
          const hours = `${ev?.workload_hours ?? 0}h`;
          const dateStr = format(new Date(cert.issued_at), 'dd/MM/yyyy', {
            locale: ptBR,
          });

          const titleLines = doc.splitTextToSize(title, colEvent - rowPadX * 2);
          const areaLines = doc.splitTextToSize(area, colArea - rowPadX * 2);
          const rowH =
            Math.max(titleLines.length, areaLines.length, 1) * lineH + 3;

          if (y + rowH > pageH - footerReserve) {
            newPage();
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(9);
            doc.setTextColor(...TEXT);
          }

          if (idx % 2 === 1) {
            doc.setFillColor(248, 246, 252);
            doc.rect(marginX, y, contentW, rowH, 'F');
          }

          doc.text(titleLines, colsX[0] + rowPadX, y + 4);
          doc.text(areaLines, colsX[1] + rowPadX, y + 4);
          doc.text(hours, colsX[2] + rowPadX, y + 4);
          doc.text(dateStr, colsX[3] + rowPadX, y + 4);

          doc.setDrawColor(...BORDER);
          doc.setLineWidth(0.1);
          doc.line(marginX, y + rowH, pageW - marginX, y + rowH);

          y += rowH;
        });
      }

      drawFooter();

      const filename = `curriculo-vulpy-${slugify(profile.full_name)}-${format(
        new Date(),
        'yyyy-MM-dd'
      )}.pdf`;
      doc.save(filename);

      toast({ title: 'Currículo exportado!', description: filename });
    } catch (err) {
      console.error('PDF generation error:', err);
      toast({
        title: 'Erro ao gerar PDF',
        description: 'Tente novamente em instantes.',
        variant: 'destructive',
      });
    } finally {
      setGenerating(false);
    }
  };

  return (
    <Button
      variant={variant}
      size={size}
      onClick={generatePDF}
      disabled={generating}
    >
      {generating ? (
        <>
          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          Gerando PDF...
        </>
      ) : (
        <>
          <FileDown className="h-4 w-4 mr-2" />
          Exportar Currículo PDF
        </>
      )}
    </Button>
  );
}

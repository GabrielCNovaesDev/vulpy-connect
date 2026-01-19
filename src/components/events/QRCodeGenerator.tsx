import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Download, QrCode } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

interface QRCodeGeneratorProps {
  eventId: string;
  eventTitle: string;
}

export function QRCodeGenerator({ eventId, eventTitle }: QRCodeGeneratorProps) {
  const [open, setOpen] = useState(false);
  
  // Generate check-in URL
  const checkInUrl = `${window.location.origin}/check-in/${eventId}`;

  const handleDownload = () => {
    const svg = document.getElementById('event-qr-code');
    if (!svg) return;

    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();

    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx?.drawImage(img, 0, 0);
      
      const pngFile = canvas.toDataURL('image/png');
      const downloadLink = document.createElement('a');
      downloadLink.download = `qrcode-${eventTitle.replace(/\s+/g, '-').toLowerCase()}.png`;
      downloadLink.href = pngFile;
      downloadLink.click();
    };

    img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgData)));
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <QrCode className="h-4 w-4 mr-2" />
          QR Code
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>QR Code para Check-in</DialogTitle>
          <DialogDescription>
            Os participantes podem escanear este código para fazer check-in no evento.
          </DialogDescription>
        </DialogHeader>
        
        <div className="flex flex-col items-center gap-6 py-4">
          <div className="bg-white p-4 rounded-xl shadow-inner">
            <QRCodeSVG
              id="event-qr-code"
              value={checkInUrl}
              size={200}
              level="H"
              includeMargin
              imageSettings={{
                src: '/favicon.ico',
                x: undefined,
                y: undefined,
                height: 24,
                width: 24,
                excavate: true,
              }}
            />
          </div>
          
          <div className="text-center space-y-1">
            <p className="text-sm font-medium">{eventTitle}</p>
            <p className="text-xs text-muted-foreground break-all max-w-[250px]">
              {checkInUrl}
            </p>
          </div>

          <Button onClick={handleDownload} className="w-full">
            <Download className="h-4 w-4 mr-2" />
            Baixar QR Code
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

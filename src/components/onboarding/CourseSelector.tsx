import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/ui/Logo';
import { COURSES } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';

interface CourseSelectorProps {
  open: boolean;
  onSelect: (courseId: string) => void;
}

export function CourseSelector({ open, onSelect }: CourseSelectorProps) {
  const [selectedCourse, setSelectedCourse] = useState<string | null>(null);
  const { profile, updateProfile } = useAuth();

  const handleConfirm = async () => {
    if (selectedCourse) {
      if (profile) {
        await updateProfile({ main_course: selectedCourse });
      }
      onSelect(selectedCourse);
    }
  };

  return (
    <Dialog open={open}>
      <DialogContent className="sm:max-w-lg" hideCloseButton>
        <DialogHeader className="text-center">
          <div className="flex justify-center mb-4">
            <Logo size="lg" />
          </div>
          <DialogTitle className="text-2xl">Bem-vindo ao Vulpy!</DialogTitle>
          <DialogDescription className="text-base">
            Selecione seu curso principal para personalizar sua experiência
          </DialogDescription>
        </DialogHeader>
        
        <div className="grid grid-cols-2 gap-3 mt-6">
          {COURSES.map((course) => (
            <button
              key={course.id}
              onClick={() => setSelectedCourse(course.id)}
              className={cn(
                'flex items-center gap-3 p-4 rounded-xl border-2 transition-all duration-200 text-left',
                selectedCourse === course.id
                  ? 'border-primary bg-primary/5 shadow-md'
                  : 'border-border hover:border-primary/50 hover:bg-accent/50'
              )}
            >
              <span className="text-2xl">{course.icon}</span>
              <span className="font-medium text-sm">{course.label}</span>
            </button>
          ))}
        </div>

        <Button 
          onClick={handleConfirm} 
          disabled={!selectedCourse}
          className="w-full mt-6 gradient-primary h-12 text-base font-semibold"
        >
          Continuar
        </Button>
      </DialogContent>
    </Dialog>
  );
}

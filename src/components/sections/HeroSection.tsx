
import React, { useState } from 'react';
import { ArrowRight, Upload, CloudIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useIsMobile } from '@/hooks/use-mobile';
import { 
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger 
} from '@/components/ui/dialog';
import GoogleDriveIntegration from '@/components/GoogleDriveIntegration';
import { toast } from 'sonner';

const HeroSection = () => {
  const isMobile = useIsMobile();
  const [open, setOpen] = useState(false);

  const handleFileSelect = (file: File) => {
    // Here you would implement logic to upload the file to your server
    // For now, we'll just show a success toast
    toast.success(`${file.name} selected from Google Drive`);
    setOpen(false);
  };

  return (
    <section className="min-h-screen relative flex items-center justify-center pt-[90px]">
      {/* Background Option 1: Diagonal Stripes */}
      <div className="absolute inset-0 bg-[#0D0D0D] overflow-hidden">
        <div className="absolute inset-0" style={{
          backgroundImage: 'repeating-linear-gradient(45deg, rgba(255, 26, 26, 0.1) 0px, rgba(255, 26, 26, 0.1) 2px, transparent 2px, transparent 12px)',
          backgroundSize: '16px 16px'
        }}></div>
      </div>
      
      {/* Alternative backgrounds - uncomment one to use */}
      
      {/* Background Option 2: Gradient Overlay */}
      {/* 
      <div className="absolute inset-0 bg-gradient-to-br from-[#0D0D0D] via-[#1A1A1A] to-[#0D0D0D]">
        <div className="absolute inset-0 opacity-10" style={{
          backgroundImage: 'linear-gradient(135deg, rgba(255, 26, 26, 0.4) 25%, transparent 25%), linear-gradient(225deg, rgba(255, 26, 26, 0.4) 25%, transparent 25%), linear-gradient(45deg, rgba(255, 26, 26, 0.4) 25%, transparent 25%), linear-gradient(315deg, rgba(255, 26, 26, 0.4) 25%, transparent 25%)',
          backgroundPosition: '10px 0, 10px 0, 0 0, 0 0',
          backgroundSize: '20px 20px',
          backgroundRepeat: 'repeat'
        }}></div>
      </div>
      */}
      
      {/* Background Option 3: Angular Corners */}
      {/* 
      <div className="absolute inset-0 bg-[#0D0D0D]">
        <div className="absolute top-0 right-0 w-1/3 h-1/3 bg-[#FF1A1A] opacity-10 clip-polygon-[0_0,_100%_0,_100%_100%]"></div>
        <div className="absolute bottom-0 left-0 w-1/3 h-1/3 bg-[#FF1A1A] opacity-10 clip-polygon-[0_0,_100%_100%,_0_100%]"></div>
      </div>
      */}
      
      {/* Background Option 4: Subtle Mesh Gradient */}
      {/* 
      <div className="absolute inset-0" style={{
        background: 'radial-gradient(circle at top right, rgba(255, 26, 26, 0.15), transparent 70%), radial-gradient(circle at bottom left, rgba(255, 26, 26, 0.1), transparent 70%), radial-gradient(circle at center, rgba(40, 40, 40, 0.8), rgba(13, 13, 13, 1) 70%)'
      }}></div>
      */}
      
      <div className="container mx-auto px-4 text-center relative z-10">
        <h1 className="text-high-contrast font-oswald font-bold uppercase text-4xl md:text-6xl lg:text-7xl mb-4 animate-fade-in">
          UNLEASH YOUR POTENTIAL.
        </h1>
        <p className="text-medium-contrast text-lg md:text-2xl mb-8 max-w-3xl mx-auto animate-fade-in">
          Elite coaching & group programs built for real results.
        </p>
        <div className="flex flex-col sm:flex-row justify-center gap-4 px-4">
          <Button 
            size="lg" 
            className="bg-[#FF1A1A] hover:bg-[#cc0000] text-white w-full sm:w-auto transform hover:scale-103 font-bold text-lg"
            onClick={() => document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' })}
          >
            Start Coaching <ArrowRight className="ml-2" />
          </Button>
          <Button 
            variant="outline"
            size="lg"
            className="border-2 border-[#FF1A1A] text-white hover:bg-[#FF1A1A]/20 transition-colors w-full sm:w-auto font-bold text-lg"
            onClick={() => document.getElementById('about')?.scrollIntoView({ behavior: 'smooth' })}
          >
            Learn More
          </Button>
          
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button 
                variant="outline"
                size="lg"
                className="border-2 border-[#FF1A1A] text-white hover:bg-[#FF1A1A]/20 transition-colors w-full sm:w-auto font-bold text-lg"
              >
                <CloudIcon className="mr-2" /> Google Drive
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[600px]">
              <DialogHeader>
                <DialogTitle>Connect to Google Drive</DialogTitle>
              </DialogHeader>
              <div className="py-4">
                <GoogleDriveIntegration onFileSelect={handleFileSelect} />
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>
      
      <div className="absolute bottom-8 left-0 right-0 flex justify-center animate-bounce">
        <a 
          href="#about" 
          className="text-[#FF1A1A] hover:text-[#CC0000] transition-colors"
          onClick={(e) => {
            e.preventDefault();
            document.getElementById('about')?.scrollIntoView({ behavior: 'smooth' });
          }}
        >
          <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
          </svg>
        </a>
      </div>
    </section>
  );
};

export default HeroSection;

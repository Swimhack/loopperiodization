
import React from 'react';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useIsMobile } from '@/hooks/use-mobile';

const HeroSection = () => {
  const isMobile = useIsMobile();

  return (
    <section className="min-h-screen relative flex items-center justify-center pt-[90px]">
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className={`w-[${isMobile ? '90vw' : '70vh'}] h-[${isMobile ? '90vw' : '70vh'}] rounded-full border-2 border-[#FF1A1A] opacity-10 animate-pulse`}></div>
        <div className={`absolute w-[${isMobile ? '70vw' : '50vh'}] h-[${isMobile ? '70vw' : '50vh'}] rounded-full border-2 border-[#FF1A1A] opacity-20`}></div>
        <div className={`absolute w-[${isMobile ? '50vw' : '30vh'}] h-[${isMobile ? '50vw' : '30vh'}] rounded-full border-2 border-[#FF1A1A] opacity-30`}></div>
      </div>
      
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
            className="high-contrast-button w-full sm:w-auto transform hover:scale-103 font-bold text-lg"
          >
            Start Coaching <ArrowRight className="ml-2" />
          </Button>
          <Button 
            variant="outline"
            size="lg"
            className="high-contrast-outline-button w-full sm:w-auto text-white font-bold text-lg"
          >
            Learn More
          </Button>
        </div>
      </div>
      
      <div className="absolute bottom-8 left-0 right-0 flex justify-center animate-bounce">
        <a href="#about" className="text-[#FF1A1A] hover:text-[#CC0000] transition-colors">
          <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
          </svg>
        </a>
      </div>
    </section>
  );
};

export default HeroSection;

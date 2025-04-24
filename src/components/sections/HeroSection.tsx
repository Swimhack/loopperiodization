
import React from 'react';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

const HeroSection = () => {
  return (
    <section className="min-h-screen relative flex items-center justify-center pt-[90px]">
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="w-[70vh] h-[70vh] rounded-full border-2 border-[#FF1A1A] opacity-10 animate-pulse"></div>
        <div className="absolute w-[50vh] h-[50vh] rounded-full border-2 border-[#FF1A1A] opacity-20"></div>
        <div className="absolute w-[30vh] h-[30vh] rounded-full border-2 border-[#FF1A1A] opacity-30"></div>
      </div>
      
      <div className="container mx-auto px-4 text-center relative z-10">
        <h1 className="font-oswald font-bold uppercase text-4xl md:text-6xl lg:text-7xl mb-4 animate-fade-in">
          UNLEASH YOUR POTENTIAL.
        </h1>
        <p className="text-xl md:text-2xl mb-8 text-gray-300 max-w-3xl mx-auto animate-fade-in">
          Elite coaching & group programs built for real results.
        </p>
        <div className="flex flex-col sm:flex-row justify-center gap-4">
          <Button 
            size="lg" 
            className="bg-gradient-to-r from-[#FF1A1A] to-[#cc0000] hover:from-[#cc0000] hover:to-[#990000] transform hover:scale-103 transition-all font-bold text-lg"
          >
            Start Coaching <ArrowRight className="ml-2" />
          </Button>
          <Button 
            variant="outline"
            size="lg"
            className="border-[#FF1A1A] hover:bg-[#FF1A1A]/10 text-white font-bold text-lg"
          >
            Learn More
          </Button>
        </div>
      </div>
      
      <div className="absolute bottom-8 left-0 right-0 flex justify-center animate-bounce">
        <a href="#about" className="text-[#FF1A1A]">
          <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
          </svg>
        </a>
      </div>
    </section>
  );
};

export default HeroSection;

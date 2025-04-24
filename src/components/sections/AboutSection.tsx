
import React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

const AboutSection = () => {
  return (
    <section id="about" className="py-20">
      <div className="container mx-auto px-4">
        <Card className="bg-[#1A1A1A] border-t-4 border-t-[#FF1A1A] overflow-hidden">
          <CardContent className="p-0">
            <div className="grid md:grid-cols-2 gap-0">
              <div className="h-full">
                <img 
                  src="https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?ixlib=rb-4.0.3&auto=format&fit=crop&q=80" 
                  alt="Fitness training" 
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
              </div>
              <div className="p-6 md:p-10">
                <h2 className="font-oswald font-bold uppercase text-3xl md:text-4xl mb-6">ABOUT LOOP<span className="text-[#FF1A1A]">PERIODIZATION</span></h2>
                <p className="mb-4 text-[#FFFFFF]">
                  Founded by elite coaches with over 20 years of experience in competitive athletics, 
                  LoopPeriodization represents the evolution of fitness training methodology.
                </p>
                <p className="mb-4 text-[#FFFFFF]">
                  Our proprietary system combines cutting-edge exercise science with personalized programming, 
                  creating results-driven cycles that continuously adapt to your progress.
                </p>
                <p className="mb-6 text-[#FFFFFF]">
                  We believe in sustainable progress through intelligent programming - no quick fixes, 
                  just consistent improvement through scientifically-backed methods.
                </p>
                <Button 
                  variant="default" 
                  className="bg-[#FF1A1A] hover:bg-[#cc0000] text-white font-bold"
                  onClick={() => document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' })}
                >
                  Learn More
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
};

export default AboutSection;

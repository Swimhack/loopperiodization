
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
                <h2 className="font-oswald font-bold uppercase text-3xl md:text-4xl mb-6">UNLOCK YOUR <span className="text-[#FF1A1A]">STRENGTH POTENTIAL</span></h2>
                <p className="mb-4 text-[#FFFFFF]">
                  As a seasoned strength and performance coach, I help athletes and individuals of all levels achieve their goals 
                  in strongman, powerlifting, MMA, and beyond.
                </p>
                <p className="mb-6 text-[#FFFFFF]">
                  Whether you're a top-level competitor or just starting your fitness journey, I'll guide you in building strength, 
                  resilience, and confidence.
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

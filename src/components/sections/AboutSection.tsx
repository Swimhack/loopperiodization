import React from 'react';
import { Button } from '@/components/ui/button';

const AboutSection = () => {
  return (
    <section id="about" className="py-20 md:py-28">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-16 items-center">
          <div className="bg-[#1A1A1A] rounded-lg overflow-hidden flex items-center justify-center">
            <img
              src="/lovable-uploads/coach-taylor.jpg"
              alt="Coach Taylor Gohn"
              className="w-full h-[420px] md:h-[520px] object-cover object-center"
              loading="lazy"
            />
          </div>

          <div className="flex flex-col justify-center">
            <p className="text-[#FF1A1A] font-bold uppercase tracking-wider mb-2">About</p>
            <h2 className="font-oswald font-bold uppercase text-3xl md:text-4xl lg:text-5xl mb-6">
              Built on Belief,<br />
              Backed by <span className="text-[#FF1A1A]">Experience</span>
            </h2>

            <div className="space-y-5 text-[#CFCFCF]">
              <p>
                I believe strength is more than a number on the bar. It is the discipline to show up, the humility to learn, and the patience to build something that lasts. That belief guides how I coach, how I treat people, and how I run LoopPeriodization.
              </p>
              <p>
                My path has been shaped by competing at the NCAA level in wrestling, representing the U.S. internationally in strongman and stone lifting, and training alongside Olympic gold medalists. Those experiences taught me that the best coaches are not the ones with the loudest voices, but the ones who have done the work themselves and still respect the process.
              </p>
              <p>
                Today I work with everyone from first-time competitors to world-record holders, professional powerlifters, strongmen, and MMA fighters. Whether I am writing your program, working on your tissue through massage, or consulting on a specific problem, my goal is the same: help you move better, feel better, and compete better for the long run.
              </p>
            </div>

            <div className="flex flex-wrap gap-3 mt-8">
              <span className="bg-[#1A1A1A] px-3 py-1 rounded-full text-sm">Strength & Conditioning</span>
              <span className="bg-[#1A1A1A] px-3 py-1 rounded-full text-sm">Sports Massage</span>
              <span className="bg-[#1A1A1A] px-3 py-1 rounded-full text-sm">Competition Prep</span>
              <span className="bg-[#1A1A1A] px-3 py-1 rounded-full text-sm">Mobility & Recovery</span>
            </div>

            <div className="mt-8">
              <Button
                variant="default"
                className="bg-[#FF1A1A] hover:bg-[#cc0000] text-white font-bold"
                onClick={() => document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' })}
              >
                Work With Me
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default AboutSection;

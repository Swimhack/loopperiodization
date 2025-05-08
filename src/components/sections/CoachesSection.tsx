
import React from 'react';

const CoachesSection = () => {
  return (
    <section id="coaches" className="py-20">
      <div className="container mx-auto px-4">
        <h2 className="font-oswald font-bold uppercase text-3xl md:text-4xl text-center mb-10">MEET YOUR <span className="text-[#FF1A1A]">COACH</span></h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="bg-[#1A1A1A] rounded-lg overflow-hidden">
            <img 
              src="/lovable-uploads/d9a5a5cf-4f9b-41c7-81e0-d62da9af86a7.png"
              alt="Coach Taylor Gohn"
              className="w-full h-[300px] object-cover object-center object-position-y-top"
              style={{ objectPosition: '0 -30px' }}
            />
          </div>
          <div className="flex flex-col justify-center">
            <h3 className="font-oswald font-bold text-2xl md:text-3xl mb-2">Taylor Gohn</h3>
            <p className="text-[#FF1A1A] text-lg font-bold uppercase tracking-wider mb-4">Performance Specialist</p>
            <div className="space-y-4">
              <p>
                With over 10 years of experience training elite athletes and general fitness enthusiasts alike, 
                I'm passionate about helping clients achieve their peak performance through customized training programs.
              </p>
              <p>
                My approach combines the latest in sports science with practical experience to create 
                programs that deliver measurable results in strength, conditioning, and overall athletic performance.
              </p>
              <div className="flex flex-wrap gap-3 mt-4">
                <span className="bg-[#1A1A1A] px-3 py-1 rounded-full text-sm">Olympic Lifting</span>
                <span className="bg-[#1A1A1A] px-3 py-1 rounded-full text-sm">Strength & Conditioning</span>
                <span className="bg-[#1A1A1A] px-3 py-1 rounded-full text-sm">Sports Performance</span>
                <span className="bg-[#1A1A1A] px-3 py-1 rounded-full text-sm">Mobility</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default CoachesSection;

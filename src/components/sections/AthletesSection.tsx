import React from 'react';
import athlete1 from '@/assets/athlete-1.jpg';

const AthletesSection = () => {
  return (
    <section className="py-20 bg-[#0D0D0D]">
      <div className="container mx-auto px-4">
        <h2 className="font-oswald font-bold uppercase text-3xl md:text-4xl text-center mb-4">
          MY <span className="text-[#FF1A1A]">ATHLETES</span>
        </h2>
        <p className="text-center text-[#CFCFCF] text-lg mb-12 max-w-3xl mx-auto">
          Success stories from dedicated athletes I've had the privilege to coach
        </p>
        
        <div className="flex justify-center">
          <div className="max-w-md">
            <div className="relative overflow-hidden rounded-lg">
              <img 
                src={athlete1}
                alt="Athlete success story"
                className="w-full h-[400px] object-cover hover:scale-105 transition-transform duration-300"
                style={{ objectPosition: '50% 40%' }}
              />
            </div>
            <p className="text-center text-white mt-4 font-oswald text-lg">
              Jennifer Lyle, Arnold Amateur champion 2024
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};

export default AthletesSection;

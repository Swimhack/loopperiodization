
import React from 'react';
import ProgramSlider from '@/components/ProgramSlider';

const GroupsSection = () => {
  return (
    <section id="groups" className="py-20">
      <div className="container mx-auto px-4">
        <h2 className="font-oswald font-bold uppercase text-3xl md:text-4xl text-center mb-10">MY TRAINING <span className="text-[#FF1A1A]">PROGRAMS</span></h2>
        <ProgramSlider />
      </div>
    </section>
  );
};

export default GroupsSection;

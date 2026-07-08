import React from 'react';
import HeaderSection from '@/components/sections/HeaderSection';
import AboutSection from '@/components/sections/AboutSection';
import AthletesSection from '@/components/sections/AthletesSection';

const About = () => {
  return (
    <div className="min-h-screen bg-[#0D0D0D] text-white font-roboto">
      <HeaderSection />
      <div className="pt-[90px]">
        <AboutSection />
        <AthletesSection />
      </div>
    </div>
  );
};

export default About;

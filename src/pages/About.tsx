import React from 'react';
import HeaderSection from '@/components/sections/HeaderSection';
import AboutSection from '@/components/sections/AboutSection';
import MissionSection from '@/components/sections/MissionSection';
import ValuesSection from '@/components/sections/ValuesSection';
import HowIHelpSection from '@/components/sections/HowIHelpSection';
import AthletesSection from '@/components/sections/AthletesSection';

const About = () => {
  return (
    <div className="min-h-screen bg-[#0D0D0D] text-white font-roboto">
      <HeaderSection />
      <div className="pt-[90px]">
        <AboutSection />
        <MissionSection />
        <ValuesSection />
        <HowIHelpSection />
        <AthletesSection />
      </div>
    </div>
  );
};

export default About;


import React from 'react';
import HeaderSection from '@/components/sections/HeaderSection';
import HeroSection from '@/components/sections/HeroSection';
import AboutSection from '@/components/sections/AboutSection';
import VirtualCoachingSection from '@/components/sections/VirtualCoachingSection';
import AthletesSection from '@/components/sections/AthletesSection';
import ConsultationsSection from '@/components/sections/ConsultationsSection';

const Index = () => {
  return (
    <div className="min-h-screen bg-[#0D0D0D] text-white font-roboto">
      <HeaderSection />
      <HeroSection />
      <AboutSection />
      <VirtualCoachingSection />
      <div className="container mx-auto px-4 py-6 text-center">
        <p className="text-[#FF1A1A] text-sm italic">
          *for custom programs and diets with no coaching, please fill out consultation section.
        </p>
      </div>
      <ConsultationsSection />
      <AthletesSection />
    </div>
  );
};

export default Index;

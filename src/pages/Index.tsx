
import React from 'react';
import HeaderSection from '@/components/sections/HeaderSection';
import HeroSection from '@/components/sections/HeroSection';
import AboutSection from '@/components/sections/AboutSection';
import CoachesSection from '@/components/sections/CoachesSection';
import VirtualCoachingSection from '@/components/sections/VirtualCoachingSection';
import ConsultationsSection from '@/components/sections/ConsultationsSection';
import ContactSection from '@/components/sections/ContactSection';
import Footer from '@/components/Footer';

const Index = () => {
  return (
    <div className="min-h-screen bg-[#0D0D0D] text-white font-roboto">
      <HeaderSection />
      <HeroSection />
      <AboutSection />
      <CoachesSection />
      <VirtualCoachingSection />
      <ConsultationsSection />
      <ContactSection />
      <Footer />
    </div>
  );
};

export default Index;

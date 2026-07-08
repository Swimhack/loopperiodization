import React from 'react';
import HeaderSection from '@/components/sections/HeaderSection';
import ConsultationsSection from '@/components/sections/ConsultationsSection';

const Consultations = () => {
  return (
    <div className="min-h-screen bg-[#0D0D0D] text-white font-roboto">
      <HeaderSection />
      <div className="pt-[90px]">
        <ConsultationsSection />
      </div>
    </div>
  );
};

export default Consultations;

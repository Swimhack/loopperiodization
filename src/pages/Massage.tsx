import React from 'react';
import HeaderSection from '@/components/sections/HeaderSection';
import MassageSection from '@/components/sections/MassageSection';

const Massage = () => {
  return (
    <div className="min-h-screen bg-[#0D0D0D] text-white font-roboto">
      <HeaderSection />
      <div className="pt-[90px]">
        <MassageSection />
      </div>
    </div>
  );
};

export default Massage;

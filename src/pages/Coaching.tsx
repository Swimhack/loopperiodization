import React from 'react';
import HeaderSection from '@/components/sections/HeaderSection';
import VirtualCoachingSection from '@/components/sections/VirtualCoachingSection';

const Coaching = () => {
  return (
    <div className="min-h-screen bg-[#0D0D0D] text-white font-roboto">
      <HeaderSection />
      <div className="pt-[90px]">
        <VirtualCoachingSection />
        <div className="container mx-auto px-4 py-6 text-center">
          <p className="text-[#FF1A1A] text-sm italic">
            *for custom programs and diets with no coaching, please fill out consultation section.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Coaching;

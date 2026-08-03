import React from 'react';
import HeaderSection from '@/components/sections/HeaderSection';
import ScheduleSection from '@/components/sections/ScheduleSection';

const Schedule = () => {
  return (
    <div className="min-h-screen bg-[#0D0D0D] text-white font-roboto">
      <HeaderSection />
      <div className="pt-[90px]">
        <ScheduleSection />
      </div>
    </div>
  );
};

export default Schedule;


import React from 'react';
import CoachCard from '@/components/CoachCard';

const CoachesSection = () => {
  return (
    <section id="coaches" className="py-20">
      <div className="container mx-auto px-4">
        <h2 className="font-oswald font-bold uppercase text-3xl md:text-4xl text-center mb-10">EXPERT <span className="text-[#FF1A1A]">COACHES</span></h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <CoachCard 
            name="Alex Rivera" 
            specialty="Strength & Conditioning" 
            photo="https://images.unsplash.com/photo-1579758629938-03607ccdbaba?ixlib=rb-4.0.3&auto=format&fit=crop&q=80"
          />
          <CoachCard 
            name="Sarah Chen" 
            specialty="Nutrition & Recovery" 
            photo="https://images.unsplash.com/photo-1594381898411-846e7d193883?ixlib=rb-4.0.3&auto=format&fit=crop&q=80"
          />
          <CoachCard 
            name="Marcus Johnson" 
            specialty="Olympic Lifting" 
            photo="https://images.unsplash.com/photo-1567013127542-490d757e6349?ixlib=rb-4.0.3&auto=format&fit=crop&q=80"
          />
          <CoachCard 
            name="Elena Rodriguez" 
            specialty="Mobility & Movement" 
            photo="https://images.unsplash.com/photo-1566241440091-ec10de8db2e1?ixlib=rb-4.0.3&auto=format&fit=crop&q=80"
          />
          <CoachCard 
            name="David Kim" 
            specialty="Sport-Specific Training" 
            photo="https://images.unsplash.com/photo-1597346908500-28cda8acfe4e?ixlib=rb-4.0.3&auto=format&fit=crop&q=80"
          />
          <CoachCard 
            name="Amara Patel" 
            specialty="Mental Performance" 
            photo="https://images.unsplash.com/photo-1552058544-f2b08422138a?ixlib=rb-4.0.3&auto=format&fit=crop&q=80"
          />
        </div>
      </div>
    </section>
  );
};

export default CoachesSection;

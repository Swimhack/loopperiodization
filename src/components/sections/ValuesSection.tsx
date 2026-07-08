import React from 'react';
import { Shield, Dumbbell, Brain, Sparkles } from 'lucide-react';

const ValuesSection = () => {
  const values = [
    {
      icon: <Shield className="w-8 h-8 text-[#FF1A1A]" />,
      title: 'Integrity',
      description: 'I give you honest feedback, realistic expectations, and a plan that fits your actual life — not just what looks good on paper.'
    },
    {
      icon: <Dumbbell className="w-8 h-8 text-[#FF1A1A]" />,
      title: 'Discipline',
      description: 'Champions are built through consistent, focused work. I help you show up with purpose even when motivation fades.'
    },
    {
      icon: <Brain className="w-8 h-8 text-[#FF1A1A]" />,
      title: 'Education',
      description: 'I don’t just write programs — I teach you why we’re doing what we’re doing so you can make better decisions for yourself.'
    },
    {
      icon: <Sparkles className="w-8 h-8 text-[#FF1A1A]" />,
      title: 'Excellence',
      description: 'Whether you’re chasing a world record or your first competition, I bring the same focus, detail, and energy to your preparation.'
    }
  ];

  return (
    <section id="values" className="py-20 bg-[#0D0D0D]">
      <div className="container mx-auto px-4">
        <h2 className="font-oswald font-bold uppercase text-3xl md:text-4xl text-center mb-4">
          MY <span className="text-[#FF1A1A]">PILLARS</span>
        </h2>
        <p className="text-center text-[#CFCFCF] text-lg mb-12 max-w-3xl mx-auto">
          These four principles guide everything I do — from programming and nutrition to recovery and competition prep.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {values.map((value, index) => (
            <div
              key={index}
              className="bg-[#1A1A1A] border border-[#333] rounded-lg p-6 hover:border-[#FF1A1A]/50 transition-colors"
            >
              <div className="mb-4">{value.icon}</div>
              <h3 className="font-oswald font-bold text-xl mb-3">{value.title}</h3>
              <p className="text-[#CFCFCF] text-sm">{value.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default ValuesSection;

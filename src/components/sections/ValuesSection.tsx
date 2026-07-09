import React from 'react';
import { Scale, Eye, Trophy, Scale as FairnessIcon, Heart } from 'lucide-react';

const ValuesSection = () => {
  const values = [
    {
      icon: <Scale className="w-8 h-8 text-[#FF1A1A]" />,
      title: 'Equanimity',
      description: 'Stay steady through the highs and lows. Progress is not a straight line, and composure under pressure is what keeps you moving forward.'
    },
    {
      icon: <Eye className="w-8 h-8 text-[#FF1A1A]" />,
      title: 'Discernment',
      description: 'Make clear, honest decisions about what your body needs. Good judgment separates training hard from training smart.'
    },
    {
      icon: <Trophy className="w-8 h-8 text-[#FF1A1A]" />,
      title: 'Excellence',
      description: 'Hold a high standard for the work, not just the outcome. Show up with intent, attention to detail, and respect for the process.'
    },
    {
      icon: <FairnessIcon className="w-8 h-8 text-[#FF1A1A]" />,
      title: 'Fairness',
      description: 'Treat people with honesty and give them what they actually need. No shortcuts, no gimmicks, just straightforward guidance.'
    },
    {
      icon: <Heart className="w-8 h-8 text-[#FF1A1A]" />,
      title: 'Gratitude',
      description: 'Respect the body, the journey, and the people who show up. Gratitude keeps the work grounded and sustainable over the long run.'
    }
  ];

  return (
    <section id="values" className="py-20 bg-[#0D0D0D]">
      <div className="container mx-auto px-4">
        <h2 className="font-oswald font-bold uppercase text-3xl md:text-4xl text-center mb-4">
          MY <span className="text-[#FF1A1A]">VALUES</span>
        </h2>
        <p className="text-center text-[#CFCFCF] text-lg mb-12 max-w-3xl mx-auto">
          These five principles guide every decision, every program, and every session.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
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

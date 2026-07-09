import React from 'react';
import { Scale, Eye, Trophy, Handshake, Heart, ArrowDown } from 'lucide-react';

const ValuesSection = () => {
  const values = [
    {
      number: '01',
      icon: <Scale className="w-8 h-8 text-[#FF1A1A]" />,
      title: 'Equanimity',
      description: 'The foundation. Stay steady through the highs and lows. Without a level head, nothing else can be built on top.',
      builds: 'The base of the stack.'
    },
    {
      number: '02',
      icon: <Eye className="w-8 h-8 text-[#FF1A1A]" />,
      title: 'Discernment',
      description: 'Clear judgment about what your body and mind actually need. You can only see the situation honestly once you are calm enough to look at it.',
      builds: 'Requires equanimity.'
    },
    {
      number: '03',
      icon: <Trophy className="w-8 h-8 text-[#FF1A1A]" />,
      title: 'Excellence',
      description: 'A high standard for the work itself. Excellence is only real when it comes from steady composure and sound judgment, not ego or force.',
      builds: 'Requires equanimity and discernment.'
    },
    {
      number: '04',
      icon: <Handshake className="w-8 h-8 text-[#FF1A1A]" />,
      title: 'Fairness',
      description: 'Honest treatment of yourself and the people you work with. Fairness depends on a calm mind, clear judgment, and a real standard to measure against.',
      builds: 'Requires the three above.'
    },
    {
      number: '05',
      icon: <Heart className="w-8 h-8 text-[#FF1A1A]" />,
      title: 'Gratitude',
      description: 'The result of the four before it. When you train with composure, judgment, excellence, and fairness, gratitude follows naturally — and it is the key ingredient to lasting success.',
      builds: 'The outcome of the full stack.'
    }
  ];

  return (
    <section id="values" className="py-20 bg-[#0D0D0D]">
      <div className="container mx-auto px-4">
        <h2 className="font-oswald font-bold uppercase text-3xl md:text-4xl text-center mb-4">
          MY <span className="text-[#FF1A1A]">VALUES</span>
        </h2>
        <p className="text-center text-[#CFCFCF] text-lg mb-12 max-w-3xl mx-auto">
          These five values operate the same way a training program does — each one builds on the one before it. Skip a step and the whole structure gets shaky. This is the loop.
        </p>

        <div className="max-w-2xl mx-auto flex flex-col items-center">
          {values.map((value, index) => (
            <React.Fragment key={index}>
              <div className="w-full bg-[#1A1A1A] border border-[#333] rounded-lg p-6 hover:border-[#FF1A1A]/50 transition-colors">
                <div className="flex items-start gap-4">
                  <div className="font-oswald font-bold text-3xl text-[#FF1A1A]/60 leading-none pt-1">
                    {value.number}
                  </div>
                  <div className="flex-shrink-0">{value.icon}</div>
                  <div className="flex-1">
                    <h3 className="font-oswald font-bold text-xl mb-2">{value.title}</h3>
                    <p className="text-[#CFCFCF] text-sm mb-2">{value.description}</p>
                    <p className="text-[#FF1A1A] text-xs uppercase tracking-wider font-semibold">
                      {value.builds}
                    </p>
                  </div>
                </div>
              </div>
              {index < values.length - 1 && (
                <ArrowDown className="w-6 h-6 text-[#FF1A1A]/60 my-3" />
              )}
            </React.Fragment>
          ))}
        </div>
      </div>
    </section>
  );
};

export default ValuesSection;

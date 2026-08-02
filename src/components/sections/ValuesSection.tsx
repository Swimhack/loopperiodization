import React from 'react';
import { Scale, Eye, Trophy, Handshake, Heart, ArrowDown } from 'lucide-react';

const ValuesSection = () => {
  const values = [
    {
      icon: <Scale className="w-7 h-7 text-[#FF1A1A]" />,
      title: 'Equanimity',
      description: 'The foundation. Stay steady through the highs and lows. Without a level head, nothing else can be built on top.'
    },
    {
      icon: <Eye className="w-7 h-7 text-[#FF1A1A]" />,
      title: 'Discernment',
      description: 'Clear judgment about what your body and mind actually need. You can only see the situation honestly once you are calm enough to look at it.'
    },
    {
      icon: <Trophy className="w-7 h-7 text-[#FF1A1A]" />,
      title: 'Excellence',
      description: 'A high standard for the work itself. Excellence is only real when it comes from steady composure and sound judgment, not ego or force.'
    },
    {
      icon: <Handshake className="w-7 h-7 text-[#FF1A1A]" />,
      title: 'Fairness',
      description: 'Honest treatment of yourself and the people you work with. Fairness depends on a calm mind, clear judgment, and a real standard to measure against.'
    },
    {
      icon: <Heart className="w-7 h-7 text-[#FF1A1A]" />,
      title: 'Gratitude',
      description: 'The result of the four before it. When you train with composure, judgment, excellence, and fairness, gratitude follows naturally — and it is the key ingredient to lasting success.'
    }
  ];

  return (
    <section id="values" className="py-16 md:py-20 bg-[#0D0D0D]">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-start">
          <div>
            <h2 className="font-oswald font-bold uppercase text-3xl md:text-4xl mb-4">
              MY <span className="text-[#FF1A1A]">VALUES</span>
            </h2>
            <p className="text-[#CFCFCF] text-lg mb-10 max-w-2xl">
              These five values operate the same way a training program does — each one builds on the one before it. Skip a step and the whole structure gets shaky. This is the loop.
            </p>

            <div className="max-w-xl flex flex-col items-start">
              {values.map((value, index) => (
                <React.Fragment key={index}>
                  <div className="w-full bg-[#1A1A1A] border border-[#333] rounded-lg p-5 hover:border-[#FF1A1A]/50 transition-colors">
                    <div className="flex items-start gap-4">
                      <div className="flex-shrink-0">{value.icon}</div>
                      <div className="flex-1">
                        <h3 className="font-oswald font-bold text-lg mb-1">{value.title}</h3>
                        <p className="text-[#CFCFCF] text-sm leading-relaxed">{value.description}</p>
                      </div>
                    </div>
                  </div>
                  {index < values.length - 1 && (
                    <ArrowDown className="w-5 h-5 text-[#FF1A1A]/60 my-2 ml-4" />
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>

          <div className="lg:pt-24">
            <div className="bg-[#1A1A1A] rounded-lg overflow-hidden max-w-md mx-auto lg:mx-0">
              <img
                src="/lovable-uploads/about-image.jpg"
                alt="Coach Taylor Gohn working with a professional bodybuilder in the gym"
                className="w-full h-[320px] md:h-[420px] object-cover object-[50%_30%]"
                loading="lazy"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ValuesSection;

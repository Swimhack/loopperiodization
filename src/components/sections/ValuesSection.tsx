import React from 'react';
import { Scale, Eye, Trophy, Handshake, Heart, ArrowDown } from 'lucide-react';
import { cmsField, useContent } from '@/content/cms';

const icons = { scale: Scale, eye: Eye, trophy: Trophy, handshake: Handshake, heart: Heart } as const;

const ValuesSection = () => {
  const content = useContent<{
    heading: string;
    intro: string;
    items: Array<{ icon: keyof typeof icons; title: string; description: string }>;
    imageUrl: string;
    imageAlt: string;
  }>('values');

  return (
    <section id="values" data-cms-section="values" className="py-16 md:py-20 bg-[#0D0D0D]">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-start">
          <div>
            <h2 {...cmsField('values', 'heading')} className="font-oswald font-bold uppercase text-3xl md:text-4xl mb-4">
              {content.heading}
            </h2>
            <p {...cmsField('values', 'intro')} className="text-[#CFCFCF] text-lg mb-10 max-w-2xl">
              {content.intro}
            </p>

            <div className="max-w-xl flex flex-col items-start">
              {content.items.map((value, index) => {
                const Icon = icons[value.icon] ?? Scale;
                return (
                <React.Fragment key={index}>
                  <div className="w-full bg-[#1A1A1A] border border-[#333] rounded-lg p-5 hover:border-[#FF1A1A]/50 transition-colors">
                    <div className="flex items-start gap-4">
                      <div className="flex-shrink-0"><Icon className="w-7 h-7 text-[#FF1A1A]" /></div>
                      <div className="flex-1">
                        <h3 {...cmsField('values', `items.${index}.title`)} className="font-oswald font-bold text-lg mb-1">{value.title}</h3>
                        <p {...cmsField('values', `items.${index}.description`)} className="text-[#CFCFCF] text-sm leading-relaxed">{value.description}</p>
                      </div>
                    </div>
                  </div>
                  {index < content.items.length - 1 && (
                    <ArrowDown className="w-5 h-5 text-[#FF1A1A]/60 my-2 ml-4" />
                  )}
                </React.Fragment>
                );
              })}
            </div>
          </div>

          <div className="lg:pt-24">
            <div className="bg-[#1A1A1A] rounded-lg overflow-hidden max-w-md mx-auto lg:mx-0">
              <img
                src={content.imageUrl}
                alt={content.imageAlt}
                {...cmsField('values', 'imageUrl')}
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

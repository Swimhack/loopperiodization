import React from 'react';
import { Target, Heart, Trophy, Users } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { cmsField, useContent } from '@/content/cms';

const icons = { target: Target, heart: Heart, trophy: Trophy, users: Users } as const;

const MissionSection = () => {
  const content = useContent<{
    heading: string;
    statement: string;
    cards: Array<{ icon: keyof typeof icons; title: string; body: string }>;
    imageUrl: string;
    imageAlt: string;
  }>('mission');

  return (
    <section id="mission" data-cms-section="mission" className="py-6 md:py-8 bg-[#111111]">
      <div className="container mx-auto px-4">
        <div className="max-w-4xl mx-auto text-center">
          <h2 {...cmsField('mission', 'heading')} className="font-oswald font-bold uppercase text-3xl md:text-4xl mb-6">
            {content.heading}
          </h2>
          <p {...cmsField('mission', 'statement')} className="text-[#CFCFCF] text-lg md:text-xl leading-relaxed mb-10">
            {content.statement}
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
            {content.cards.map((card, index) => {
              const Icon = icons[card.icon] ?? Target;
              return (
                <Card key={index} className="bg-[#1A1A1A] border-[#333]">
                  <CardContent className="p-6 text-center">
                    <Icon className="w-10 h-10 text-[#FF1A1A] mx-auto mb-4" />
                    <h3 {...cmsField('mission', `cards.${index}.title`)} className="font-oswald font-bold text-xl mb-2">{card.title}</h3>
                    <p {...cmsField('mission', `cards.${index}.body`)} className="text-[#CFCFCF] text-sm">{card.body}</p>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <div className="max-w-md mx-auto">
            <div className="bg-[#1A1A1A] rounded-lg overflow-hidden">
              <img
                src={content.imageUrl}
                alt={content.imageAlt}
                {...cmsField('mission', 'imageUrl')}
                className="w-full h-[280px] md:h-[360px] object-cover object-[50%_25%]"
                loading="lazy"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default MissionSection;

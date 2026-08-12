import React from 'react';
import { Link } from 'react-router-dom';
import { Dumbbell, HandHeart, MessageSquare } from 'lucide-react';
import { cmsField, useContent } from '@/content/cms';

const icons = { dumbbell: Dumbbell, 'hand-heart': HandHeart, 'message-square': MessageSquare } as const;

const HowIHelpSection = () => {
  const content = useContent<{
    eyebrow: string;
    heading: string;
    intro: string;
    items: Array<{ key: string; icon: keyof typeof icons; title: string; body: string }>;
    outro: string;
    ctaLabel: string;
    ctaHref: string;
  }>('services');

  return (
    <section id="how-i-help" data-cms-section="services" className="py-16 md:py-20 bg-[#1A1A1A]">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <p {...cmsField('services', 'eyebrow')} className="text-[#FF1A1A] font-bold uppercase tracking-wider mb-2">{content.eyebrow}</p>
          <h2 {...cmsField('services', 'heading')} className="font-oswald font-bold uppercase text-3xl md:text-4xl">
            {content.heading}
          </h2>
          <p {...cmsField('services', 'intro')} className="text-[#CFCFCF] max-w-2xl mx-auto mt-4">
            {content.intro}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {content.items.map((service, index) => {
            const Icon = icons[service.icon] ?? Dumbbell;
            return (
            <div
              key={service.key}
              className="bg-[#0D0D0D] border border-white/10 rounded-lg p-6 flex flex-col"
            >
              <Icon className="w-8 h-8 text-[#FF1A1A] mb-4" />
              <h3 {...cmsField('services', `items.${index}.title`)} className="font-oswald font-bold uppercase text-xl mb-3">{service.title}</h3>
              <p {...cmsField('services', `items.${index}.body`)} className="text-[#CFCFCF] text-sm leading-relaxed">{service.body}</p>
            </div>
            );
          })}
        </div>

        <div className="text-center mt-12">
          <p {...cmsField('services', 'outro')} className="text-[#CFCFCF] mb-5">
            {content.outro}
          </p>
          <Link
            to={content.ctaHref}
            className="inline-block bg-[#FF1A1A] hover:bg-[#FF1A1A]/85 text-white font-bold uppercase tracking-wider px-8 py-4 rounded-md transition-colors"
          >
            {content.ctaLabel}
          </Link>
        </div>
      </div>
    </section>
  );
};

export default HowIHelpSection;

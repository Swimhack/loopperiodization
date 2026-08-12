import React from 'react';
import { cmsField, useContent } from '@/content/cms';

const AboutSection = () => {
  const content = useContent<{
    eyebrow: string;
    heading: string;
    headingAccent: string;
    imageUrl: string;
    imageAlt: string;
    paragraphs: string[];
  }>('about');

  return (
    <section id="about" data-cms-section="about" className="pt-16 md:pt-20 pb-0">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-16 items-start">
          <div className="pt-8 md:pt-10 bg-[#1A1A1A] rounded-lg overflow-hidden flex items-center justify-center">
            <img
              src={content.imageUrl}
              alt={content.imageAlt}
              {...cmsField('about', 'imageUrl')}
              className="w-full h-[420px] md:h-[520px] object-cover object-[50%_15%]"
              loading="lazy"
            />
          </div>

          <div className="flex flex-col justify-center">
            <p {...cmsField('about', 'eyebrow')} className="text-[#FF1A1A] font-bold uppercase tracking-wider mb-2">{content.eyebrow}</p>
            <h2 {...cmsField('about', 'heading')} className="font-oswald font-bold uppercase text-3xl md:text-4xl lg:text-5xl mb-6">
              {content.heading}<br />
              for <span {...cmsField('about', 'headingAccent')} className="text-[#FF1A1A]">{content.headingAccent}</span>
            </h2>

            <div className="space-y-5 text-[#CFCFCF]">
              {content.paragraphs.map((paragraph, index) => (
                <p key={index} {...cmsField('about', `paragraphs.${index}`)}>{paragraph}</p>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default AboutSection;

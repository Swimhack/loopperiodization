import React from 'react';
import { Link } from 'react-router-dom';
import { Dumbbell, HandHeart, MessageSquare, Mail } from 'lucide-react';
import { cmsField, useContent } from '@/content/cms';

const icons = { dumbbell: Dumbbell, 'hand-heart': HandHeart, 'message-square': MessageSquare } as const;

const buttonClasses =
  'mt-6 inline-block text-center bg-[#FF1A1A] hover:bg-[#FF1A1A]/85 text-white font-bold uppercase tracking-wider px-6 py-3 rounded-md transition-colors';

const ScheduleSection = () => {
  const content = useContent<{
    eyebrow: string;
    heading: string;
    intro: string;
    items: Array<{ key: string; cta: string; bookingUrl: string }>;
    questionsHeading: string;
    questionsBody: string;
    questionsEmail: string;
  }>('schedule');
  const services = useContent<{
    items: Array<{ key: string; icon: keyof typeof icons; title: string; body: string }>;
  }>('services');

  return (
    <section id="schedule" data-cms-section="schedule" className="py-16 md:py-20 bg-[#1A1A1A]">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <p {...cmsField('schedule', 'eyebrow')} className="text-[#FF1A1A] font-bold uppercase tracking-wider mb-2">{content.eyebrow}</p>
          <h1 {...cmsField('schedule', 'heading')} className="font-oswald font-bold uppercase text-3xl md:text-4xl">
            {content.heading}
          </h1>
          <p {...cmsField('schedule', 'intro')} className="text-[#CFCFCF] max-w-2xl mx-auto mt-4">
            {content.intro}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {content.items.map((service, index) => {
            const details = services.items.find(item => item.key === service.key) ?? services.items[index];
            const Icon = icons[details?.icon] ?? Dumbbell;
            const external = /^https?:\/\//.test(service.bookingUrl);
            return (
              <div
                key={service.title}
                className="bg-[#0D0D0D] border border-white/10 rounded-lg p-6 flex flex-col transition-transform duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-[#FF1A1A]/30"
              >
                <Icon className="w-8 h-8 text-[#FF1A1A] mb-4" />
                <h2 {...cmsField('services', `items.${index}.title`)} className="font-oswald font-bold uppercase text-xl mb-3">{details?.title}</h2>
                <p {...cmsField('services', `items.${index}.body`)} className="text-[#CFCFCF] text-sm leading-relaxed flex-grow">{details?.body}</p>
                {external ? (
                  <a
                    href={service.bookingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={buttonClasses}
                  >
                    {service.cta}
                  </a>
                ) : (
                  <Link to={service.bookingUrl || `/contact?service=${encodeURIComponent(details?.title ?? service.key)}`} className={buttonClasses}>
                    {service.cta}
                  </Link>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-16 flex flex-col md:flex-row items-center justify-center gap-6 text-center md:text-left bg-[#0D0D0D] border border-white/10 rounded-lg p-6 md:p-8">
          <div className="w-12 h-12 rounded-full bg-[#FF1A1A]/10 flex items-center justify-center shrink-0">
            <Mail className="w-6 h-6 text-[#FF1A1A]" />
          </div>
          <div>
            <h2 {...cmsField('schedule', 'questionsHeading')} className="font-oswald uppercase text-lg mb-1">{content.questionsHeading}</h2>
            <p {...cmsField('schedule', 'questionsBody')} className="text-[#CFCFCF] text-sm mb-2">
              {content.questionsBody}
            </p>
            <a
              href={`mailto:${content.questionsEmail}`}
              className="text-[#FF1A1A] hover:text-[#FF1A1A]/80 font-semibold transition-colors"
            >
              {content.questionsEmail}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ScheduleSection;

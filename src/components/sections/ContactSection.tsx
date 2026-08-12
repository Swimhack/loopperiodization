import React from 'react';
import { Link } from 'react-router-dom';
import { Instagram, Mail, Calendar } from 'lucide-react';
import ContactForm from '@/components/ContactForm';
import { cmsField, useContent } from '@/content/cms';

const ContactSection = () => {
  const content = useContent<{
    heading: string;
    intro: string;
    instagramHeading: string;
    instagramBody: string;
    instagramUrl: string;
    emailHeading: string;
    email: string;
    bookingHeading: string;
    bookingBody: string;
    bookingCta: string;
  }>('contact');

  return (
    <section id="contact" data-cms-section="contact" className="py-20 bg-[#1A1A1A]">
      <div className="container mx-auto px-4">
        <h2 {...cmsField('contact', 'heading')} className="font-oswald font-bold uppercase text-3xl md:text-4xl text-center mb-4">
          {content.heading}
        </h2>
        <p {...cmsField('contact', 'intro')} className="text-[#CFCFCF] text-center max-w-2xl mx-auto mb-10">
          {content.intro}
        </p>
        <div className="grid md:grid-cols-2 gap-8 items-start">
          <ContactForm />
          <div className="space-y-4">
            <a
              href={content.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-4 bg-[#0D0D0D] border border-white/10 rounded-lg p-6 hover:border-[#FF1A1A]/40 transition-colors"
            >
              <Instagram className="w-6 h-6 text-[#FF1A1A] shrink-0" />
              <div>
                <h3 {...cmsField('contact', 'instagramHeading')} className="font-oswald uppercase text-lg mb-1">{content.instagramHeading}</h3>
                <p {...cmsField('contact', 'instagramBody')} className="text-[#CFCFCF] text-sm">{content.instagramBody}</p>
              </div>
            </a>
            <a
              href={`mailto:${content.email}`}
              className="flex items-start gap-4 bg-[#0D0D0D] border border-white/10 rounded-lg p-6 hover:border-[#FF1A1A]/40 transition-colors"
            >
              <Mail className="w-6 h-6 text-[#FF1A1A] shrink-0" />
              <div>
                <h3 {...cmsField('contact', 'emailHeading')} className="font-oswald uppercase text-lg mb-1">{content.emailHeading}</h3>
                <p {...cmsField('contact', 'email')} className="text-[#CFCFCF] text-sm">{content.email}</p>
              </div>
            </a>
            <div className="flex items-start gap-4 bg-[#0D0D0D] border border-white/10 rounded-lg p-6">
              <Calendar className="w-6 h-6 text-[#FF1A1A] shrink-0" />
              <div>
                <h3 {...cmsField('contact', 'bookingHeading')} className="font-oswald uppercase text-lg mb-1">{content.bookingHeading}</h3>
                <p className="text-[#CFCFCF] text-sm">
                  <span {...cmsField('contact', 'bookingBody')}>{content.bookingBody}</span>{' '}
                  <Link to="/schedule" className="text-[#FF1A1A] hover:underline">
                    {content.bookingCta}
                  </Link>
                  .
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ContactSection;

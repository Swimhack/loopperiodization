import React from 'react';
import { Link } from 'react-router-dom';
import { Dumbbell, HandHeart, MessageSquare } from 'lucide-react';

const services = [
  {
    icon: Dumbbell,
    title: 'Coaching',
    body: 'Individualized training and nutrition programming built on kinesiology and applied anatomy — periodized for your sport, your schedule, and your recovery capacity. Strength, hypertrophy, conditioning, weight class management, or general health.',
  },
  {
    icon: HandHeart,
    title: 'Massage Therapy',
    body: 'Licensed massage therapy with a working knowledge of functional anatomy — sports massage, deep tissue, and spa work. Used to restore tissue quality, manage load, and keep you training without interruption. You do not need to be an athlete.',
  },
  {
    icon: MessageSquare,
    title: 'Consultations',
    body: 'A single session to audit your training, nutrition, and recovery, then map out what to change first. Ideal if you already have a program or coach and want an expert set of eyes on the whole system.',
  },
];

const HowIHelpSection = () => {
  return (
    <section id="how-i-help" className="py-16 md:py-20 bg-[#1A1A1A]">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <p className="text-[#FF1A1A] font-bold uppercase tracking-wider mb-2">How I Can Help</p>
          <h2 className="font-oswald font-bold uppercase text-3xl md:text-4xl">
            Three Ways To <span className="text-[#FF1A1A]">Work Together</span>
          </h2>
          <p className="text-[#CFCFCF] max-w-2xl mx-auto mt-4">
            Training, nutrition, recovery, and hands-on tissue work are not separate services to me — they are one system. Most people use some combination of the three below.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {services.map((service) => (
            <div
              key={service.title}
              className="bg-[#0D0D0D] border border-white/10 rounded-lg p-6 flex flex-col"
            >
              <service.icon className="w-8 h-8 text-[#FF1A1A] mb-4" />
              <h3 className="font-oswald font-bold uppercase text-xl mb-3">{service.title}</h3>
              <p className="text-[#CFCFCF] text-sm leading-relaxed">{service.body}</p>
            </div>
          ))}
        </div>

        <div className="mt-12 max-w-4xl mx-auto">
          <div className="bg-[#0D0D0D] rounded-lg overflow-hidden">
            <img
              src="/lovable-uploads/about-image.jpg"
              alt="Coach Taylor Gohn working with a professional bodybuilder in the gym"
              className="w-full h-[300px] md:h-[400px] object-cover object-[50%_30%]"
              loading="lazy"
            />
          </div>
          <p className="text-center text-[#CFCFCF] text-sm mt-3">
            Working with a pro bodybuilder in the gym.
          </p>
        </div>

        <div className="text-center mt-12">
          <p className="text-[#CFCFCF] mb-5">
            Scheduling happens directly with me — reach out and we will find a time.
          </p>
          <Link
            to="/contact"
            className="inline-block bg-[#FF1A1A] hover:bg-[#FF1A1A]/85 text-white font-bold uppercase tracking-wider px-8 py-4 rounded-md transition-colors"
          >
            Get In Touch
          </Link>
        </div>
      </div>
    </section>
  );
};

export default HowIHelpSection;

import React from 'react';
import { Link } from 'react-router-dom';
import { Dumbbell, HandHeart, MessageSquare, Mail } from 'lucide-react';
import { getBookingTarget, type BookingService } from '@/lib/booking';

const services: Array<{
  icon: typeof Dumbbell;
  title: string;
  body: string;
  cta: string;
  service: BookingService;
}> = [
  {
    icon: Dumbbell,
    title: 'Coaching',
    body: 'Individualized training and nutrition programming built on kinesiology and applied anatomy — periodized for your sport, your schedule, and your recovery capacity. Strength, hypertrophy, conditioning, weight class management, or general health.',
    cta: 'Book Coaching Session',
    service: 'coaching',
  },
  {
    icon: HandHeart,
    title: 'Massage Therapy',
    body: 'Licensed massage therapy with a working knowledge of functional anatomy — sports massage, deep tissue, and spa work. Used to restore tissue quality, manage load, and keep you training without interruption. You do not need to be an athlete.',
    cta: 'Book Massage',
    service: 'massage',
  },
  {
    icon: MessageSquare,
    title: 'Consultations',
    body: 'A single session to audit your training, nutrition, and recovery, then map out what to change first. Ideal if you already have a program or coach and want an expert set of eyes on the whole system.',
    cta: 'Book Consultation',
    service: 'consultation',
  },
];

const buttonClasses =
  'mt-6 inline-block text-center bg-[#FF1A1A] hover:bg-[#FF1A1A]/85 text-white font-bold uppercase tracking-wider px-6 py-3 rounded-md transition-colors';

const ScheduleSection = () => {
  return (
    <section id="schedule" className="py-16 md:py-20 bg-[#1A1A1A]">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <p className="text-[#FF1A1A] font-bold uppercase tracking-wider mb-2">Book Online</p>
          <h1 className="font-oswald font-bold uppercase text-3xl md:text-4xl">
            Schedule An <span className="text-[#FF1A1A]">Appointment</span>
          </h1>
          <p className="text-[#CFCFCF] max-w-2xl mx-auto mt-4">
            Choose the service that best fits your goals and reserve your session online.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {services.map((service) => {
            const target = getBookingTarget(service.service);
            return (
              <div
                key={service.title}
                className="bg-[#0D0D0D] border border-white/10 rounded-lg p-6 flex flex-col transition-transform duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-[#FF1A1A]/30"
              >
                <service.icon className="w-8 h-8 text-[#FF1A1A] mb-4" />
                <h2 className="font-oswald font-bold uppercase text-xl mb-3">{service.title}</h2>
                <p className="text-[#CFCFCF] text-sm leading-relaxed flex-grow">{service.body}</p>
                {target.external ? (
                  <a
                    href={target.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={buttonClasses}
                  >
                    {service.cta}
                  </a>
                ) : (
                  <Link to={target.href} className={buttonClasses}>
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
            <h2 className="font-oswald uppercase text-lg mb-1">Questions Before Booking?</h2>
            <p className="text-[#CFCFCF] text-sm mb-2">
              Reach out and I'll help you choose the right service.
            </p>
            <a
              href="mailto:loopperiodization@gmail.com"
              className="text-[#FF1A1A] hover:text-[#FF1A1A]/80 font-semibold transition-colors"
            >
              loopperiodization@gmail.com
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ScheduleSection;

import React from 'react';
import { Link } from 'react-router-dom';
import { Instagram, Mail, Calendar } from 'lucide-react';
import ContactForm from '@/components/ContactForm';

const ContactSection = () => {
  return (
    <section id="contact" className="py-20 bg-[#1A1A1A]">
      <div className="container mx-auto px-4">
        <h2 className="font-oswald font-bold uppercase text-3xl md:text-4xl text-center mb-4">
          Let's <span className="text-[#FF1A1A]">Talk</span>
        </h2>
        <p className="text-[#CFCFCF] text-center max-w-2xl mx-auto mb-10">
          Coaching, massage, or a one-off consultation — send a message or reach me directly and we'll get something on the calendar.
        </p>
        <div className="grid md:grid-cols-2 gap-8 items-start">
          <ContactForm />
          <div className="space-y-4">
            <a
              href="https://instagram.com"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-4 bg-[#0D0D0D] border border-white/10 rounded-lg p-6 hover:border-[#FF1A1A]/40 transition-colors"
            >
              <Instagram className="w-6 h-6 text-[#FF1A1A] shrink-0" />
              <div>
                <h3 className="font-oswald uppercase text-lg mb-1">Instagram</h3>
                <p className="text-[#CFCFCF] text-sm">Fastest way to reach me. DM for availability and questions.</p>
              </div>
            </a>
            <a
              href="mailto:info@loopperiodization.com"
              className="flex items-start gap-4 bg-[#0D0D0D] border border-white/10 rounded-lg p-6 hover:border-[#FF1A1A]/40 transition-colors"
            >
              <Mail className="w-6 h-6 text-[#FF1A1A] shrink-0" />
              <div>
                <h3 className="font-oswald uppercase text-lg mb-1">Email</h3>
                <p className="text-[#CFCFCF] text-sm">info@loopperiodization.com</p>
              </div>
            </a>
            <div className="flex items-start gap-4 bg-[#0D0D0D] border border-white/10 rounded-lg p-6">
              <Calendar className="w-6 h-6 text-[#FF1A1A] shrink-0" />
              <div>
                <h3 className="font-oswald uppercase text-lg mb-1">Booking</h3>
                <p className="text-[#CFCFCF] text-sm">
                  Coaching, massage, and consultation times are booked online.{' '}
                  <Link to="/schedule" className="text-[#FF1A1A] hover:underline">
                    Schedule an appointment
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

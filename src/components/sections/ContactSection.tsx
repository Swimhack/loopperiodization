
import React from 'react';
import ContactForm from '@/components/ContactForm';

const ContactSection = () => {
  return (
    <section id="contact" className="py-20 bg-[#1A1A1A]">
      <div className="container mx-auto px-4">
        <h2 className="font-oswald font-bold uppercase text-3xl md:text-4xl text-center mb-10">READY TO <span className="text-[#FF1A1A]">ELEVATE YOUR GAME?</span></h2>
        <div className="grid md:grid-cols-2 gap-8">
          <ContactForm />
          <div className="h-full min-h-[400px] bg-gray-800 relative overflow-hidden">
            <img 
              src="https://images.unsplash.com/photo-1593079831268-3381b0db4a77?ixlib=rb-4.0.3&auto=format&fit=crop&q=80" 
              alt="Training facility" 
              className="w-full h-full object-cover" 
              loading="lazy"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent flex flex-col justify-end p-6">
              <h3 className="font-oswald text-xl mb-2 text-white">VISIT OUR FACILITY</h3>
              <p className="text-[#FFFFFF]">123 Fitness Avenue, Strength City</p>
              <p className="text-[#FFFFFF]">Open 5AM-10PM Daily</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ContactSection;

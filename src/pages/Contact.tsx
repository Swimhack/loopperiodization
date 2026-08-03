import React from 'react';
import HeaderSection from '@/components/sections/HeaderSection';
import ContactSection from '@/components/sections/ContactSection';
import Footer from '@/components/Footer';

const Contact = () => {
  return (
    <div className="min-h-screen bg-[#0D0D0D] text-white font-roboto">
      <HeaderSection />
      <div className="pt-[90px]">
        <ContactSection />
      </div>
      <Footer />
    </div>
  );
};

export default Contact;

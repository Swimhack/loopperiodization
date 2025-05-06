
import React from 'react';
import HeaderSection from '@/components/sections/HeaderSection';
import Footer from '@/components/Footer';
import ProgramSlider from '@/components/ProgramSlider';
import { Button } from '@/components/ui/button';

const Programs = () => {
  return (
    <div className="min-h-screen bg-background-dark">
      <HeaderSection />
      <main className="pt-[90px]">
        {/* Hero Section */}
        <section className="py-20 bg-[#0D0D0D]">
          <div className="container mx-auto px-4">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <h1 className="text-3xl md:text-5xl mb-6">TRAINING <span className="text-[#FF1A1A]">PROGRAMS</span></h1>
              <p className="text-lg md:text-xl">
                Discover our specialized training programs designed to help you reach your performance goals through scientifically-backed periodization methods.
              </p>
            </div>
          </div>
        </section>
        
        {/* Programs Section */}
        <section className="py-16 bg-[#121212]">
          <div className="container mx-auto px-4">
            <h2 className="font-oswald font-bold uppercase text-2xl md:text-3xl text-center mb-8">CHOOSE YOUR <span className="text-[#FF1A1A]">PROGRAM</span></h2>
            <ProgramSlider />
          </div>
        </section>
        
        {/* Custom Program Section */}
        <section className="py-16">
          <div className="container mx-auto px-4">
            <div className="bg-[#1A1A1A] p-6 md:p-10 rounded-lg">
              <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="md:w-2/3">
                  <h2 className="font-oswald font-bold uppercase text-2xl md:text-3xl mb-4">NEED A <span className="text-[#FF1A1A]">CUSTOM PROGRAM?</span></h2>
                  <p className="mb-6">
                    Our coaches can create a fully personalized training program tailored to your specific needs, goals, and schedule. 
                    Contact us today to discuss how we can help you achieve optimal performance.
                  </p>
                </div>
                <div className="md:w-1/3 flex justify-center">
                  <Button className="bg-[#FF1A1A] hover:bg-[#cc0000] text-white px-8 py-6 text-lg">
                    Contact Us
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default Programs;

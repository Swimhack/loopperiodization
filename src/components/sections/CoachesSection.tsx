
import React from 'react';

const CoachesSection = () => {
  return (
    <section id="coaches" className="py-20">
      <div className="container mx-auto px-4">
        <h2 className="font-oswald font-bold uppercase text-3xl md:text-4xl text-center mb-10">MEET YOUR <span className="text-[#FF1A1A]">COACH</span></h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="bg-[#1A1A1A] rounded-lg overflow-hidden">
            <img 
              src="/lovable-uploads/coach-taylor.jpg"
              alt="Coach Taylor Gohn"
              className="w-full h-[400px] object-cover object-center"
            />
          </div>
          <div className="flex flex-col justify-center">
            <h3 className="font-oswald font-bold text-2xl md:text-3xl mb-2">Taylor Gohn</h3>
            <p className="text-[#FF1A1A] text-lg font-bold uppercase tracking-wider mb-4">Performance Specialist</p>
            <div className="space-y-4">
              <p>
                As a seasoned athlete and coach, I bring a wealth of experience and expertise to the world of strength and performance. 
                My athletic background includes competing at the NCAA level in wrestling and representing my country on the world stage 
                in wrestling, strongman, and stone lifting.
              </p>
              <p>
                I've had the privilege of training with and being coached by Olympic gold medalists, which has given me a unique 
                understanding of what it takes to perform at the highest level. As a coach, I've worked with an impressive range of clients, 
                including Olympian bodybuilders, professional powerlifters, strongmen, and MMA fighters.
              </p>
              <p>
                My coaching has helped numerous athletes achieve world records, and I'm proud to have played a part in their success. 
                One of my areas of specialization is dieting and weight cutting. Having navigated the challenges of weight classes myself, 
                I'm well-equipped to help athletes optimize their nutrition and achieve their weight goals.
              </p>
              <p>
                Whether you're a seasoned competitor or just starting out on your fitness journey, I'm committed to helping you unlock 
                your full potential and achieve your goals.
              </p>
              <div className="flex flex-wrap gap-3 mt-4">
                <span className="bg-[#1A1A1A] px-3 py-1 rounded-full text-sm">Olympic Lifting</span>
                <span className="bg-[#1A1A1A] px-3 py-1 rounded-full text-sm">Strength & Conditioning</span>
                <span className="bg-[#1A1A1A] px-3 py-1 rounded-full text-sm">Sports Performance</span>
                <span className="bg-[#1A1A1A] px-3 py-1 rounded-full text-sm">Mobility</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default CoachesSection;

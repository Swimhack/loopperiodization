import React from 'react';
import athlete1 from '@/assets/athlete-1.jpg';
import athlete2 from '@/assets/athlete-2.jpg';
import athlete3 from '@/assets/athlete-3.jpg';
import athlete4 from '@/assets/athlete-4.jpg';
import athlete5 from '@/assets/athlete-5.jpg';
import athlete6 from '@/assets/athlete-6.jpg';

const AthletesSection = () => {
  return (
    <section className="py-20 bg-[#0D0D0D]">
      <div className="container mx-auto px-4">
        <h2 className="font-oswald font-bold uppercase text-3xl md:text-4xl text-center mb-4">
          MY <span className="text-[#FF1A1A]">ATHLETES</span>
        </h2>
        <p className="text-center text-[#CFCFCF] text-lg mb-12 max-w-3xl mx-auto">
          Success stories from dedicated athletes I've had the privilege to coach
        </p>
        
        <div className="flex flex-col gap-8 max-w-md mx-auto">
          <div>
            <div className="relative overflow-hidden rounded-lg">
              <img 
                src={athlete1}
                alt="Jennifer Lyle, Arnold Amateur champion"
                className="w-full h-[400px] object-cover hover:scale-105 transition-transform duration-300"
                style={{ objectPosition: '50% 40%' }}
              />
            </div>
            <p className="text-center text-white mt-4 font-oswald text-lg">
              Jennifer Lyle, Arnold Amateur champion 2024, 2025 Arnold Classic 7th place, 2025 Shaw Classic champion
            </p>
          </div>

          <div>
            <div className="relative overflow-hidden rounded-lg">
              <img 
                src={athlete2}
                alt="Ben Pollack, Mr. USA and IFBB PRO"
                className="w-full h-[400px] object-cover hover:scale-105 transition-transform duration-300"
              />
            </div>
            <p className="text-center text-white mt-4 font-oswald text-lg">
              Ben Pollack, Mr. USA 2022, IFBB PRO
            </p>
          </div>

          <div>
            <div className="relative overflow-hidden rounded-lg">
              <img 
                src={athlete3}
                alt="Derek Lunsford, Mr Olympia and IFBB PRO"
                className="w-full h-[400px] object-cover hover:scale-105 transition-transform duration-300"
                style={{ objectPosition: '50% 30%' }}
              />
            </div>
            <p className="text-center text-white mt-4 font-oswald text-lg">
              Derek Lunsford, Mr Olympia 2023, IFBB PRO
            </p>
          </div>

          <div>
            <div className="relative overflow-hidden rounded-lg">
              <img 
                src={athlete4}
                alt="Adam Derks, 105kg atlas stone world record holder"
                className="w-full h-[400px] object-cover hover:scale-105 transition-transform duration-300"
                style={{ objectPosition: '50% 30%' }}
              />
            </div>
            <p className="text-center text-white mt-4 font-oswald text-lg">
              Adam Derks, 105kg atlas stone world record holder
            </p>
          </div>

          <div>
            <div className="relative overflow-hidden rounded-lg">
              <img 
                src={athlete5}
                alt="Sean Fuller, 2023 USS National Champion"
                className="w-full h-[400px] object-cover hover:scale-105 transition-transform duration-300"
              />
            </div>
            <p className="text-center text-white mt-4 font-oswald text-lg">
              Sean Fuller, 2023 USS National Champion
            </p>
          </div>

          <div>
            <div className="relative overflow-hidden rounded-lg">
              <img 
                src={athlete6}
                alt="Josh Hatfield, 2023 Rainier champion, SC PRO"
                className="w-full h-[400px] object-cover hover:scale-105 transition-transform duration-300"
              />
            </div>
            <p className="text-center text-white mt-4 font-oswald text-lg">
              Josh Hatfield, 2023 Rainier champion, SC PRO
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};

export default AthletesSection;

import React from 'react';
import { Link } from 'react-router-dom';

const navItems = [
  { name: 'About', path: '/about' },
  { name: '1-on-1 Coaching', path: '/coaching' },
  { name: 'Massage', path: '/massage' },
  { name: 'Consultations', path: '/consultations' },
  { name: 'Contact', path: '/contact' },
];

const Index = () => {
  return (
    <div className="min-h-screen bg-[#0D0D0D] text-white font-roboto flex flex-col items-center justify-center px-4 py-12">
      <img
        src="/lovable-uploads/6fcd8360-bc4f-4a24-9769-f7a20cfbe984.png"
        alt="LoopPeriodization Logo"
        className="w-64 md:w-96 h-auto object-contain mb-4"
      />
      <h1 className="font-oswald font-bold uppercase text-3xl md:text-5xl mb-10 text-center">
        Loop<span className="text-[#FF1A1A]">Periodization</span>
      </h1>

      <nav className="flex flex-col items-center gap-4 w-full max-w-xs">
        {navItems.map((item) => (
          <Link
            key={item.name}
            to={item.path}
            className="w-full text-center font-oswald font-bold uppercase tracking-wider text-lg md:text-xl py-3 border-2 border-[#FF1A1A]/40 rounded-md hover:bg-[#FF1A1A] hover:border-[#FF1A1A] transition-colors"
          >
            {item.name}
          </Link>
        ))}
      </nav>
    </div>
  );
};

export default Index;

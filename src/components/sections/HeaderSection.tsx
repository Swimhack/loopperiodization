
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Logo from '@/components/Logo';

const HeaderSection = () => {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };
    
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <header className={`fixed top-0 left-0 w-full h-[90px] z-50 transition-all duration-300 ${scrolled ? 'bg-[#0D0D0D] shadow-lg' : 'bg-transparent'}`}>
      <div className="container mx-auto h-full flex items-center justify-between px-4">
        <div className="flex items-center">
          <Logo />
        </div>
        
        <nav className="hidden md:block">
          <ul className="flex space-x-6">
            {['Home', 'About', 'Coaches', 'Groups', 'Contact'].map((item) => (
              <li key={item}>
                <Link 
                  to={item === 'Home' ? '/' : `#${item.toLowerCase()}`}
                  className="font-bold uppercase tracking-wider relative group"
                >
                  {item}
                  <span className="absolute bottom-0 left-1/2 w-0 h-0.5 bg-[#FF1A1A] group-hover:w-full group-hover:left-0 transition-all duration-300"></span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        
        <div className="md:hidden">
          <button className="text-white p-2">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16m-7 6h7" />
            </svg>
          </button>
        </div>
      </div>
    </header>
  );
};

export default HeaderSection;

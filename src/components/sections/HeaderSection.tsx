import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import Logo from '@/components/Logo';

const HeaderSection = () => {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [menuOpen]);

  const navItems = [
    { name: 'Home', path: '/' },
    { name: 'About', path: '/about' },
    { name: '1-on-1 Coaching', path: '/coaching' },
    { name: 'Massage', path: '/massage' },
    { name: 'Consultations', path: '/consultations' },
    { name: 'Contact', path: '/contact' },
  ];


  return (
    <header className={`fixed top-0 left-0 w-full h-[90px] z-50 transition-all duration-300 ${scrolled ? 'bg-background-dark shadow-lg' : 'bg-transparent'}`}>
      <div className="container mx-auto h-full flex items-center justify-between px-4">
        <Logo />

        <div className="relative" ref={menuRef}>
          <button
            className="text-white p-3 border border-transparent hover:border-[#FF1A1A]/30 rounded-md transition-all flex items-center gap-2"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Toggle menu"
            aria-expanded={menuOpen}
          >
            <span className="font-bold uppercase tracking-wider hidden sm:inline">Menu</span>
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={menuOpen ? 'M6 18L18 6M6 6l12 12' : 'M4 6h16M4 12h16M4 18h16'} />
            </svg>
          </button>

          {menuOpen && (
            <nav className="absolute right-0 mt-2 w-64 bg-background-dark shadow-lg rounded-md border border-white/10 animate-fade-in overflow-hidden">
              <ul className="flex flex-col py-2">
                {navItems.map((item) => (
                  <li key={item.name}>
                    <Link
                      to={item.path}
                      className="block px-6 py-3 font-bold uppercase tracking-wider text-white hover:bg-[#FF1A1A]/10 hover:text-[#FF1A1A] transition-colors"
                      onClick={() => setMenuOpen(false)}
                    >
                      {item.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </div>
      </div>
    </header>
  );
};

export default HeaderSection;

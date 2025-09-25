
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Logo from '@/components/Logo';
import { useIsMobile } from '@/hooks/use-mobile';

const HeaderSection = () => {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const isMobile = useIsMobile();

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };
    
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close menu when clicking outside
  useEffect(() => {
    if (!menuOpen) return;
    
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (!target.closest('nav') && !target.closest('button')) {
        setMenuOpen(false);
      }
    };

    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, [menuOpen]);

  // Prevent body scroll when mobile menu is open
  useEffect(() => {
    if (isMobile) {
      document.body.style.overflow = menuOpen ? 'hidden' : 'auto';
    }
    return () => {
      document.body.style.overflow = 'auto';
    };
  }, [menuOpen, isMobile]);

  // Navigation items with proper routes
  const navItems = [
    { name: 'Home', path: '/' },
    { name: 'About', path: '/#about' },
    { name: 'Meet Your Coach', path: '/#coaches' },
    { name: '1-on-1 Coaching', path: '/#virtual-coaching' },
    { name: 'Consultations', path: '/#consultations' },
    { name: 'Contact', path: '/#contact' }
  ];

  return (
    <header className={`fixed top-0 left-0 w-full h-[90px] z-50 transition-all duration-300 ${scrolled ? 'bg-background-dark shadow-lg' : 'bg-transparent'}`}>
      <div className="container mx-auto h-full flex items-center justify-between px-4">
        <div className="flex items-center">
          <Logo />
        </div>
        
        <nav className={`${isMobile ? (menuOpen ? 'flex' : 'hidden') : 'flex'} ${isMobile ? 'fixed top-[90px] left-0 w-full bg-background-dark p-6 shadow-lg animate-fade-in' : ''} md:block`}>
          <ul className={`${isMobile ? 'flex-col space-y-6' : 'flex space-x-6'}`}>
            {navItems.map((item) => (
              <li key={item.name}>
                <Link 
                  to={item.path}
                  className="font-bold uppercase tracking-wider relative group block py-2 text-lg"
                  onClick={() => setMenuOpen(false)}
                >
                  {item.name}
                  <span className="absolute bottom-0 left-1/2 w-0 h-0.5 bg-[#FF1A1A] group-hover:w-full group-hover:left-0 transition-all duration-300"></span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        
        <button 
          className="md:hidden text-white p-3 z-50 border border-transparent hover:border-[#FF1A1A]/30 rounded-md transition-all"
          onClick={(e) => {
            e.stopPropagation();
            setMenuOpen(!menuOpen);
          }}
          aria-label="Toggle menu"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={menuOpen ? "M6 18L18 6M6 6l12 12" : "M4 6h16M4 12h16m-7 6h7"} />
          </svg>
        </button>
      </div>
    </header>
  );
};

export default HeaderSection;

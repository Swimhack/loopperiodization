
import React from 'react';
import { Link } from 'react-router-dom';
import { useIsMobile } from '@/hooks/use-mobile';

const Logo = () => {
  const isMobile = useIsMobile();

  return (
    <Link to="/" className="flex items-center">
      <img 
        src="/lovable-uploads/6fcd8360-bc4f-4a24-9769-f7a20cfbe984.png" 
        alt="LoopPeriodization Logo" 
        className={`w-auto ${isMobile ? 'h-[40px]' : 'h-[50px]'} object-contain`}
      />
      <span className="ml-2 font-oswald font-bold text-xl uppercase hidden sm:inline-block">
        Loop<span className="text-[#FF1A1A]">Periodization</span>
      </span>
    </Link>
  );
};

export default Logo;

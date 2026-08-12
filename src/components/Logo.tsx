
import React from 'react';
import { Link } from 'react-router-dom';
import { useIsMobile } from '@/hooks/use-mobile';
import { cmsField, useContent } from '@/content/cms';

const Logo = () => {
  const isMobile = useIsMobile();
  const content = useContent<{ brandName: string; logoUrl: string }>('site');

  return (
    <Link to="/" className="flex items-center">
      <img 
        src={content.logoUrl}
        alt={`${content.brandName} Logo`}
        {...cmsField('site', 'logoUrl')}
        className={`w-auto ${isMobile ? 'h-[40px]' : 'h-[50px]'} object-contain`}
      />
      <span className="ml-2 font-oswald font-bold text-xl uppercase hidden sm:inline-block">
        <span {...cmsField('site', 'brandName')}>{content.brandName}</span>
      </span>
    </Link>
  );
};

export default Logo;

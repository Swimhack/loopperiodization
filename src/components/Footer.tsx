
import React from 'react';
import { Link } from 'react-router-dom';
import { Separator } from '@/components/ui/separator';
import { Facebook, Instagram, Twitter, Linkedin } from 'lucide-react';
import { cmsField, useContent } from '@/content/cms';

const socialIcons = { facebook: Facebook, instagram: Instagram, twitter: Twitter, linkedin: Linkedin } as const;

const Footer = () => {
  const site = useContent<{ brandName: string; logoUrl: string }>('site');
  const content = useContent<{
    description: string;
    socialLinks: Array<{ network: keyof typeof socialIcons; label: string; href: string }>;
    quickLinks: Array<{ label: string; href: string }>;
    addressLines: string[];
    copyright: string;
    attributionLabel: string;
    attributionUrl: string;
    legalLinks: Array<{ label: string; href: string }>;
  }>('footer');

  return (
    <footer data-cms-section="footer" className="bg-[#0D0D0D] py-12">
      <Separator className="bg-[#CFCFCF]/30" />
      
      <div className="container mx-auto px-4 pt-10">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2">
            <Link to="/" className="flex items-center mb-4">
              <img 
                src={site.logoUrl}
                alt={`${site.brandName} Logo`}
                className="h-[50px] w-auto"
              />
              <span className="ml-2 font-oswald font-bold text-xl uppercase">
                {site.brandName}
              </span>
            </Link>
            <p {...cmsField('footer', 'description')} className="text-gray-400 mb-6">
              {content.description}
            </p>
            <div className="flex space-x-4">
              {content.socialLinks.filter(link => link.href).map(link => {
                const Icon = socialIcons[link.network] ?? Instagram;
                return (
                  <a key={link.network} href={link.href} aria-label={link.label} className="text-[#CFCFCF] hover:text-[#FF1A1A] transition-colors">
                    <Icon className="h-5 w-5" />
                  </a>
                );
              })}
            </div>
          </div>
          
          <div>
            <h3 className="font-oswald text-lg uppercase mb-4">Quick Links</h3>
            <ul className="space-y-2">
              {content.quickLinks.map((item) => (
                <li key={`${item.label}-${item.href}`}>
                  <Link 
                    to={item.href}
                    className="text-gray-400 hover:text-[#FF1A1A] transition-colors"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          
          <div>
            <h3 className="font-oswald text-lg uppercase mb-4">Contact</h3>
            <address className="not-italic text-gray-400">
              {content.addressLines.map((line, index) => (
                <p key={index} {...cmsField('footer', `addressLines.${index}`)} className={index < content.addressLines.length - 1 ? 'mb-2' : ''}>{line}</p>
              ))}
            </address>
          </div>
        </div>
        
        <div className="mt-12 pt-4 border-t border-[#CFCFCF]/30 flex flex-col md:flex-row justify-between items-center">
          <p className="text-gray-500 text-sm mb-4 md:mb-0">
            &copy; {new Date().getFullYear()} {content.copyright}
            <span className="block mt-1">
              Website by{' '}
              <a href={content.attributionUrl} target="_blank" rel="noopener noreferrer" className="hover:text-[#FF1A1A] transition-colors">
                {content.attributionLabel}
              </a>.
            </span>
          </p>
          <div className="flex space-x-6 text-sm text-gray-500">
            {content.legalLinks.filter(link => link.href).map(link => (
              <a key={link.label} href={link.href} className="hover:text-[#FF1A1A] transition-colors">{link.label}</a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;

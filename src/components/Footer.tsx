
import React from 'react';
import { Link } from 'react-router-dom';
import { Separator } from '@/components/ui/separator';
import { Facebook, Instagram, Twitter, Linkedin } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="bg-[#0D0D0D] py-12">
      <Separator className="bg-[#CFCFCF]/30" />
      
      <div className="container mx-auto px-4 pt-10">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2">
            <Link to="/" className="flex items-center mb-4">
              <img 
                src="/lovable-uploads/6fcd8360-bc4f-4a24-9769-f7a20cfbe984.png" 
                alt="LoopPeriodization Logo" 
                className="h-[50px] w-auto"
              />
              <span className="ml-2 font-oswald font-bold text-xl uppercase">
                Loop<span className="text-[#FF1A1A]">Periodization</span>
              </span>
            </Link>
            <p className="text-gray-400 mb-6">
              Elite coaching and periodized training programs designed to maximize your performance
              and help you achieve your fitness goals.
            </p>
            <div className="flex space-x-4">
              <a href="#" className="text-[#CFCFCF] hover:text-[#FF1A1A] transition-colors">
                <Facebook className="h-5 w-5" />
              </a>
              <a href="#" className="text-[#CFCFCF] hover:text-[#FF1A1A] transition-colors">
                <Instagram className="h-5 w-5" />
              </a>
              <a href="#" className="text-[#CFCFCF] hover:text-[#FF1A1A] transition-colors">
                <Twitter className="h-5 w-5" />
              </a>
              <a href="#" className="text-[#CFCFCF] hover:text-[#FF1A1A] transition-colors">
                <Linkedin className="h-5 w-5" />
              </a>
            </div>
          </div>
          
          <div>
            <h3 className="font-oswald text-lg uppercase mb-4">Quick Links</h3>
            <ul className="space-y-2">
              {[
                { name: 'About', path: '/' },
                { name: 'How I Can Help', path: '/#how-i-help' },
                { name: 'Schedule', path: '/schedule' },
                { name: 'Contact', path: '/contact' },
              ].map((item) => (
                <li key={item.name}>
                  <Link 
                    to={item.path} 
                    className="text-gray-400 hover:text-[#FF1A1A] transition-colors"
                  >
                    {item.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          
          <div>
            <h3 className="font-oswald text-lg uppercase mb-4">Contact</h3>
            <address className="not-italic text-gray-400">
              <p className="mb-2">123 Fitness Avenue</p>
              <p className="mb-2">Strength City, SC 10001</p>
              <p className="mb-2">info@loopperiodization.com</p>
              <p>(123) 456-7890</p>
            </address>
          </div>
        </div>
        
        <div className="mt-12 pt-4 border-t border-[#CFCFCF]/30 flex flex-col md:flex-row justify-between items-center">
          <p className="text-gray-500 text-sm mb-4 md:mb-0">
            &copy; {new Date().getFullYear()} LoopPeriodization.com. All rights reserved.
          </p>
          <div className="flex space-x-6 text-sm text-gray-500">
            <a href="#" className="hover:text-[#FF1A1A] transition-colors">Privacy Policy</a>
            <a href="#" className="hover:text-[#FF1A1A] transition-colors">Terms of Service</a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;

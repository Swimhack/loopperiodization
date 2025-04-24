
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import CoachCard from '@/components/CoachCard';
import ProgramSlider from '@/components/ProgramSlider';
import ContactForm from '@/components/ContactForm';
import Logo from '@/components/Logo';
import Footer from '@/components/Footer';

const Index = () => {
  const [scrolled, setScrolled] = useState(false);

  // Handle header transparency based on scroll
  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };
    
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className="min-h-screen bg-[#0D0D0D] text-white font-roboto">
      {/* Header */}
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
            {/* Mobile menu button */}
            <button className="text-white p-2">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16m-7 6h7" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="min-h-screen relative flex items-center justify-center pt-[90px]">
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-[70vh] h-[70vh] rounded-full border-2 border-[#FF1A1A] opacity-10 animate-pulse"></div>
          <div className="absolute w-[50vh] h-[50vh] rounded-full border-2 border-[#FF1A1A] opacity-20"></div>
          <div className="absolute w-[30vh] h-[30vh] rounded-full border-2 border-[#FF1A1A] opacity-30"></div>
        </div>
        
        <div className="container mx-auto px-4 text-center relative z-10">
          <h1 className="font-oswald font-bold uppercase text-4xl md:text-6xl lg:text-7xl mb-4 animate-fade-in">
            UNLEASH YOUR POTENTIAL.
          </h1>
          <p className="text-xl md:text-2xl mb-8 text-gray-300 max-w-3xl mx-auto animate-fade-in">
            Elite coaching & group programs built for real results.
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-4">
            <Button 
              size="lg" 
              className="bg-gradient-to-r from-[#FF1A1A] to-[#cc0000] hover:from-[#cc0000] hover:to-[#990000] transform hover:scale-103 transition-all font-bold text-lg"
            >
              Start Coaching <ArrowRight className="ml-2" />
            </Button>
            <Button 
              variant="outline"
              size="lg"
              className="border-[#FF1A1A] hover:bg-[#FF1A1A]/10 text-white font-bold text-lg"
            >
              Learn More
            </Button>
          </div>
        </div>
        
        <div className="absolute bottom-8 left-0 right-0 flex justify-center animate-bounce">
          <a href="#about" className="text-[#FF1A1A]">
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
            </svg>
          </a>
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="py-20">
        <div className="container mx-auto px-4">
          <Card className="bg-[#1A1A1A] border-t-4 border-t-[#FF1A1A] overflow-hidden">
            <CardContent className="p-0">
              <div className="grid md:grid-cols-2 gap-0">
                <div className="h-full">
                  <img 
                    src="https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?ixlib=rb-4.0.3&auto=format&fit=crop&q=80" 
                    alt="Fitness training" 
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                </div>
                <div className="p-6 md:p-10">
                  <h2 className="font-oswald font-bold uppercase text-3xl md:text-4xl mb-6">ABOUT LOOP<span className="text-[#FF1A1A]">PERIODIZATION</span></h2>
                  <p className="mb-4 text-[#FFFFFF]">
                    Founded by elite coaches with over 20 years of experience in competitive athletics, 
                    LoopPeriodization represents the evolution of fitness training methodology.
                  </p>
                  <p className="mb-4 text-[#FFFFFF]">
                    Our proprietary system combines cutting-edge exercise science with personalized programming, 
                    creating results-driven cycles that continuously adapt to your progress.
                  </p>
                  <p className="mb-6 text-[#FFFFFF]">
                    We believe in sustainable progress through intelligent programming - no quick fixes, 
                    just consistent improvement through scientifically-backed methods.
                  </p>
                  <Button 
                    variant="default" 
                    className="bg-[#FF1A1A] hover:bg-[#cc0000] text-white font-bold"
                    onClick={() => document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' })}
                  >
                    Learn More
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Coaches Section */}
      <section id="coaches" className="py-20">
        <div className="container mx-auto px-4">
          <h2 className="font-oswald font-bold uppercase text-3xl md:text-4xl text-center mb-10">EXPERT <span className="text-[#FF1A1A]">COACHES</span></h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <CoachCard 
              name="Alex Rivera" 
              specialty="Strength & Conditioning" 
              photo="https://images.unsplash.com/photo-1579758629938-03607ccdbaba?ixlib=rb-4.0.3&auto=format&fit=crop&q=80"
            />
            <CoachCard 
              name="Sarah Chen" 
              specialty="Nutrition & Recovery" 
              photo="https://images.unsplash.com/photo-1594381898411-846e7d193883?ixlib=rb-4.0.3&auto=format&fit=crop&q=80"
            />
            <CoachCard 
              name="Marcus Johnson" 
              specialty="Olympic Lifting" 
              photo="https://images.unsplash.com/photo-1567013127542-490d757e6349?ixlib=rb-4.0.3&auto=format&fit=crop&q=80"
            />
            <CoachCard 
              name="Elena Rodriguez" 
              specialty="Mobility & Movement" 
              photo="https://images.unsplash.com/photo-1566241440091-ec10de8db2e1?ixlib=rb-4.0.3&auto=format&fit=crop&q=80"
            />
            <CoachCard 
              name="David Kim" 
              specialty="Sport-Specific Training" 
              photo="https://images.unsplash.com/photo-1597346908500-28cda8acfe4e?ixlib=rb-4.0.3&auto=format&fit=crop&q=80"
            />
            <CoachCard 
              name="Amara Patel" 
              specialty="Mental Performance" 
              photo="https://images.unsplash.com/photo-1552058544-f2b08422138a?ixlib=rb-4.0.3&auto=format&fit=crop&q=80"
            />
          </div>
        </div>
      </section>

      {/* Programs Section */}
      <section id="groups" className="py-20">
        <div className="container mx-auto px-4">
          <h2 className="font-oswald font-bold uppercase text-3xl md:text-4xl text-center mb-10">TRAINING <span className="text-[#FF1A1A]">PROGRAMS</span></h2>
          <ProgramSlider />
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className="py-20 bg-[#1A1A1A]">
        <div className="container mx-auto px-4">
          <h2 className="font-oswald font-bold uppercase text-3xl md:text-4xl text-center mb-10">READY TO <span className="text-[#FF1A1A]">ELEVATE YOUR GAME?</span></h2>
          <div className="grid md:grid-cols-2 gap-8">
            <ContactForm />
            <div className="h-full min-h-[400px] bg-gray-800 relative overflow-hidden">
              <img 
                src="https://images.unsplash.com/photo-1593079831268-3381b0db4a77?ixlib=rb-4.0.3&auto=format&fit=crop&q=80" 
                alt="Training facility" 
                className="w-full h-full object-cover" 
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent flex flex-col justify-end p-6">
                <h3 className="font-oswald text-xl mb-2 text-white">VISIT OUR FACILITY</h3>
                <p className="text-[#FFFFFF]">123 Fitness Avenue, Strength City</p>
                <p className="text-[#FFFFFF]">Open 5AM-10PM Daily</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <Footer />
    </div>
  );
};

export default Index;


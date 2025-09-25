import React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Clock, MessageSquare, Target, CheckCircle } from 'lucide-react';

const ConsultationsSection = () => {
  return (
    <section id="consultations" className="py-20">
      <div className="container mx-auto px-4">
        <h2 className="font-oswald font-bold uppercase text-3xl md:text-4xl text-center mb-4">
          STRATEGY <span className="text-[#FF1A1A]">CONSULTATIONS</span>
        </h2>
        <p className="text-center text-[#CFCFCF] text-lg mb-12 max-w-3xl mx-auto">
          Get expert guidance tailored to your specific needs. Whether you're looking to break through plateaus, 
          plan for competition, or optimize your training approach, I'm here to help.
        </p>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
          <Card className="bg-[#1A1A1A] border-[#333]">
            <CardContent className="p-6">
              <div className="flex items-center gap-4 mb-4">
                <Clock className="w-8 h-8 text-[#FF1A1A]" />
                <h3 className="font-oswald font-bold text-xl">60-Minute Deep Dive</h3>
              </div>
              <p className="text-[#CFCFCF] mb-4">
                Comprehensive assessment of your current training, nutrition, and goals. Perfect for 
                athletes looking for a complete program overhaul or detailed competition strategy.
              </p>
              <ul className="space-y-2 mb-6">
                <li className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-[#FF1A1A]" />
                  <span className="text-sm text-[#CFCFCF]">Complete training analysis</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-[#FF1A1A]" />
                  <span className="text-sm text-[#CFCFCF]">Nutrition optimization plan</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-[#FF1A1A]" />
                  <span className="text-sm text-[#CFCFCF]">Competition timeline strategy</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-[#FF1A1A]" />
                  <span className="text-sm text-[#CFCFCF]">Follow-up action plan</span>
                </li>
              </ul>
              <Button 
                variant="default" 
                className="w-full bg-[#FF1A1A] hover:bg-[#cc0000] text-white font-bold"
                onClick={() => document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' })}
              >
                Book Deep Dive Session
              </Button>
            </CardContent>
          </Card>
          
          <Card className="bg-[#1A1A1A] border-[#333]">
            <CardContent className="p-6">
              <div className="flex items-center gap-4 mb-4">
                <MessageSquare className="w-8 h-8 text-[#FF1A1A]" />
                <h3 className="font-oswald font-bold text-xl">30-Minute Focus Session</h3>
              </div>
              <p className="text-[#CFCFCF] mb-4">
                Targeted consultation for specific questions or challenges. Ideal for quick strategy 
                adjustments, technique troubleshooting, or competition prep check-ins.
              </p>
              <ul className="space-y-2 mb-6">
                <li className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-[#FF1A1A]" />
                  <span className="text-sm text-[#CFCFCF]">Specific problem solving</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-[#FF1A1A]" />
                  <span className="text-sm text-[#CFCFCF]">Technique refinement</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-[#FF1A1A]" />
                  <span className="text-sm text-[#CFCFCF]">Quick program adjustments</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-[#FF1A1A]" />
                  <span className="text-sm text-[#CFCFCF]">Competition mindset coaching</span>
                </li>
              </ul>
              <Button 
                variant="outline" 
                className="w-full border-[#FF1A1A] text-white hover:bg-[#FF1A1A]/20"
                onClick={() => document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' })}
              >
                Book Focus Session
              </Button>
            </CardContent>
          </Card>
        </div>
        
        <Card className="bg-[#1A1A1A] border-t-4 border-t-[#FF1A1A]">
          <CardContent className="p-8 md:p-12">
            <div className="grid md:grid-cols-2 gap-8 items-center">
              <div className="text-center md:text-left">
                <Target className="w-16 h-16 text-[#FF1A1A] mx-auto md:mx-0 mb-6" />
                <h3 className="font-oswald font-bold uppercase text-2xl md:text-3xl mb-4">
                  READY TO LEVEL UP?
                </h3>
                <p className="text-[#CFCFCF] text-lg mb-6">
                  Whether you're preparing for your first competition or looking to break through to the next level, 
                  a strategic consultation can provide the clarity and direction you need to achieve your goals.
                </p>
                <Button 
                  variant="default" 
                  size="lg"
                  className="bg-[#FF1A1A] hover:bg-[#cc0000] text-white font-bold"
                  onClick={() => document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' })}
                >
                  Schedule Your Consultation
                </Button>
              </div>
              <div className="bg-[#0D0D0D] rounded-lg overflow-hidden">
                <img 
                  src="/lovable-uploads/virtual-coaching.jpg"
                  alt="Strategic coaching consultation"
                  className="w-full h-[400px] object-cover"
                />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
};

export default ConsultationsSection;
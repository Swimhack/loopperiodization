import React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Video, Calendar, Trophy, Users } from 'lucide-react';

const VirtualCoachingSection = () => {
  return (
    <section id="virtual-coaching" className="py-20 bg-[#111111]">
      <div className="container mx-auto px-4">
        <h2 className="font-oswald font-bold uppercase text-3xl md:text-4xl text-center mb-4">
          1-ON-1 <span className="text-[#FF1A1A]">VIRTUAL COACHING</span>
        </h2>
        <p className="text-center text-[#CFCFCF] text-lg mb-12 max-w-3xl mx-auto">
          Get personalized training and nutrition guidance from anywhere in the world. 
          Work directly with me to achieve your strength and performance goals.
        </p>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          <Card className="bg-[#1A1A1A] border-[#333]">
            <CardContent className="p-6 text-center">
              <Video className="w-12 h-12 text-[#FF1A1A] mx-auto mb-4" />
              <h3 className="font-oswald font-bold text-xl mb-2">Live Sessions</h3>
              <p className="text-[#CFCFCF] text-sm">
                Real-time coaching via video calls for form checks and technique refinement
              </p>
            </CardContent>
          </Card>
          
          <Card className="bg-[#1A1A1A] border-[#333]">
            <CardContent className="p-6 text-center">
              <Calendar className="w-12 h-12 text-[#FF1A1A] mx-auto mb-4" />
              <h3 className="font-oswald font-bold text-xl mb-2">Custom Programs</h3>
              <p className="text-[#CFCFCF] text-sm">
                Personalized training and nutrition plans tailored to your specific goals
              </p>
            </CardContent>
          </Card>
          
          <Card className="bg-[#1A1A1A] border-[#333]">
            <CardContent className="p-6 text-center">
              <Trophy className="w-12 h-12 text-[#FF1A1A] mx-auto mb-4" />
              <h3 className="font-oswald font-bold text-xl mb-2">Competition Prep</h3>
              <p className="text-[#CFCFCF] text-sm">
                Specialized coaching for powerlifting, strongman, and MMA competitions
              </p>
            </CardContent>
          </Card>
          
          <Card className="bg-[#1A1A1A] border-[#333]">
            <CardContent className="p-6 text-center">
              <Users className="w-12 h-12 text-[#FF1A1A] mx-auto mb-4" />
              <h3 className="font-oswald font-bold text-xl mb-2">24/7 Support</h3>
              <p className="text-[#CFCFCF] text-sm">
                Direct access to me for questions, adjustments, and ongoing motivation
              </p>
            </CardContent>
          </Card>
        </div>
        
        <Card className="bg-[#1A1A1A] border-t-4 border-t-[#FF1A1A]">
          <CardContent className="p-8 md:p-12">
            <div className="grid md:grid-cols-2 gap-8 items-center">
              <div>
                <h3 className="font-oswald font-bold uppercase text-2xl md:text-3xl mb-6">
                  TRANSFORM YOUR <span className="text-[#FF1A1A]">TRAINING</span>
                </h3>
                <div className="space-y-4 mb-6">
                  <div className="flex items-start gap-3">
                    <div className="w-2 h-2 bg-[#FF1A1A] rounded-full mt-2 flex-shrink-0"></div>
                    <p className="text-[#CFCFCF]">Individualized programming based on your experience level and goals</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="w-2 h-2 bg-[#FF1A1A] rounded-full mt-2 flex-shrink-0"></div>
                    <p className="text-[#CFCFCF]">Weekly check-ins and program adjustments</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="w-2 h-2 bg-[#FF1A1A] rounded-full mt-2 flex-shrink-0"></div>
                    <p className="text-[#CFCFCF]">Nutrition guidance and meal planning support</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="w-2 h-2 bg-[#FF1A1A] rounded-full mt-2 flex-shrink-0"></div>
                    <p className="text-[#CFCFCF]">Form analysis through video submissions</p>
                  </div>
                </div>
                <Button 
                  variant="default" 
                  className="bg-[#FF1A1A] hover:bg-[#cc0000] text-white font-bold"
                  onClick={() => document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' })}
                >
                  Start Your Journey
                </Button>
              </div>
              <div className="bg-[#0D0D0D] rounded-lg overflow-hidden">
                <img 
                  src="/lovable-uploads/wrestling-coaching.jpg"
                  alt="Wrestling coaching and performance training"
                  className="w-full h-[300px] object-cover"
                  style={{ objectPosition: '50% 30%' }}
                />
                <div className="p-6">
                  <h4 className="font-oswald font-bold text-xl mb-4 text-center">COACHING PACKAGES</h4>
                  <div className="space-y-4">
                    <div className="border-l-4 border-[#FF1A1A] pl-4">
                      <h5 className="font-bold text-lg">Elite Package</h5>
                      <p className="text-[#CFCFCF] text-sm">weekly program updates, weekly video reviews, 24/7 support, unlimited nutrition/supplement advice</p>
                    </div>
                    <div className="border-l-4 border-[#FF1A1A] pl-4">
                      <h5 className="font-bold text-lg">Performance Package</h5>
                      <p className="text-[#CFCFCF] text-sm">weekly program update, weekly video review, 24/7 support. (same as elite except no nutrition help)</p>
                    </div>
                    <div className="border-l-4 border-[#FF1A1A] pl-4">
                      <h5 className="font-bold text-lg">Foundation Package</h5>
                      <p className="text-[#CFCFCF] text-sm">monthly program updates, monthly video reviews, 24/7 support</p>
                    </div>
                    <div className="border-l-4 border-[#FF1A1A] pl-4">
                      <h5 className="font-bold text-lg">Diet Only Package</h5>
                      <p className="text-[#CFCFCF] text-sm">custom diet and nutrition coaching, weekly check ins and updates, 24/7 support</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
};

export default VirtualCoachingSection;
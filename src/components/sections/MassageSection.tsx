import React from 'react';
import { Hand, Heart, Clock, Calendar } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

const MassageSection = () => {
  return (
    <section id="massage" className="py-20 bg-[#111111]">
      <div className="container mx-auto px-4">
        <h2 className="font-oswald font-bold uppercase text-3xl md:text-4xl text-center mb-4">
          LICENSED <span className="text-[#FF1A1A]">MASSAGE THERAPY</span>
        </h2>
        <p className="text-center text-[#CFCFCF] text-lg mb-12 max-w-3xl mx-auto">
          Recovery is just as important as training. As a licensed massage therapist, I offer targeted bodywork to help athletes recover faster, move better, and stay pain-free.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          <Card className="bg-[#1A1A1A] border-[#333]">
            <CardContent className="p-6 text-center">
              <Hand className="w-12 h-12 text-[#FF1A1A] mx-auto mb-4" />
              <h3 className="font-oswald font-bold text-xl mb-2">Sports Massage</h3>
              <p className="text-[#CFCFCF] text-sm">
                Targeted work for athletes dealing with tightness, soreness, or training-related pain
              </p>
            </CardContent>
          </Card>

          <Card className="bg-[#1A1A1A] border-[#333]">
            <CardContent className="p-6 text-center">
              <Heart className="w-12 h-12 text-[#FF1A1A] mx-auto mb-4" />
              <h3 className="font-oswald font-bold text-xl mb-2">Recovery Focused</h3>
              <p className="text-[#CFCFCF] text-sm">
                Improve circulation, reduce inflammation, and speed up recovery between hard sessions
              </p>
            </CardContent>
          </Card>

          <Card className="bg-[#1A1A1A] border-[#333]">
            <CardContent className="p-6 text-center">
              <Clock className="w-12 h-12 text-[#FF1A1A] mx-auto mb-4" />
              <h3 className="font-oswald font-bold text-xl mb-2">Flexible Sessions</h3>
              <p className="text-[#CFCFCF] text-sm">
                30, 60, and 90-minute sessions to fit your schedule and recovery needs
              </p>
            </CardContent>
          </Card>

          <Card className="bg-[#1A1A1A] border-[#333]">
            <CardContent className="p-6 text-center">
              <Calendar className="w-12 h-12 text-[#FF1A1A] mx-auto mb-4" />
              <h3 className="font-oswald font-bold text-xl mb-2">Easy Booking</h3>
              <p className="text-[#CFCFCF] text-sm">
                Schedule directly through the contact page and we’ll find a time that works
              </p>
            </CardContent>
          </Card>
        </div>

        <Card className="bg-[#1A1A1A] border-t-4 border-t-[#FF1A1A] max-w-4xl mx-auto">
          <CardContent className="p-8 md:p-12">
            <div className="grid md:grid-cols-2 gap-8 items-center">
              <div>
                <h3 className="font-oswald font-bold uppercase text-2xl md:text-3xl mb-6">
                  TAKE CARE OF YOUR <span className="text-[#FF1A1A]">BODY</span>
                </h3>
                <div className="space-y-4 mb-6">
                  <div className="flex items-start gap-3">
                    <div className="w-2 h-2 bg-[#FF1A1A] rounded-full mt-2 flex-shrink-0"></div>
                    <p className="text-[#CFCFCF]">Licensed massage therapist with a performance and recovery background</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="w-2 h-2 bg-[#FF1A1A] rounded-full mt-2 flex-shrink-0"></div>
                    <p className="text-[#CFCFCF]">Customized sessions based on your training demands and problem areas</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="w-2 h-2 bg-[#FF1A1A] rounded-full mt-2 flex-shrink-0"></div>
                    <p className="text-[#CFCFCF]">Great for pre-competition prep, post-event recovery, or ongoing maintenance</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="w-2 h-2 bg-[#FF1A1A] rounded-full mt-2 flex-shrink-0"></div>
                    <p className="text-[#CFCFCF]">Combine with coaching for a complete training and recovery plan</p>
                  </div>
                </div>
                <Button
                  variant="default"
                  className="bg-[#FF1A1A] hover:bg-[#cc0000] text-white font-bold"
                  onClick={() => window.location.href = '/contact'}
                >
                  Book a Session
                </Button>
              </div>
              <div className="bg-[#0D0D0D] rounded-lg overflow-hidden">
                <img
                  src="/lovable-uploads/massage-therapy.jpg"
                  alt="Licensed massage therapy for athletes"
                  className="w-full h-[300px] object-cover"
                />
                <div className="p-6">
                  <h4 className="font-oswald font-bold text-xl mb-4 text-center">SESSION OPTIONS</h4>
                  <div className="space-y-4">
                    <div className="border-l-4 border-[#FF1A1A] pl-4">
                      <h5 className="font-bold text-lg">30-Minute Session</h5>
                      <p className="text-[#CFCFCF] text-sm">Focused work on one or two problem areas</p>
                    </div>
                    <div className="border-l-4 border-[#FF1A1A] pl-4">
                      <h5 className="font-bold text-lg">60-Minute Session</h5>
                      <p className="text-[#CFCFCF] text-sm">Full-body recovery or targeted deep work</p>
                    </div>
                    <div className="border-l-4 border-[#FF1A1A] pl-4">
                      <h5 className="font-bold text-lg">90-Minute Session</h5>
                      <p className="text-[#CFCFCF] text-sm">Comprehensive treatment for full recovery</p>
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

export default MassageSection;

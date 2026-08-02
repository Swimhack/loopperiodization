import React from 'react';
import { Target, Heart, Trophy, Users } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

const MissionSection = () => {
  return (
    <section id="mission" className="py-6 md:py-8 bg-[#111111]">
      <div className="container mx-auto px-4">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="font-oswald font-bold uppercase text-3xl md:text-4xl mb-6">
            MY <span className="text-[#FF1A1A]">MISSION</span>
          </h2>
          <p className="text-[#CFCFCF] text-lg md:text-xl leading-relaxed mb-12">
            To help athletes of every level build lasting strength, resilience, and confidence through coaching, recovery, and education that meets them where they are and pushes them toward what they’re capable of.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="bg-[#1A1A1A] border-[#333]">
              <CardContent className="p-6 text-center">
                <Target className="w-10 h-10 text-[#FF1A1A] mx-auto mb-4" />
                <h3 className="font-oswald font-bold text-xl mb-2">Purpose-Driven Training</h3>
                <p className="text-[#CFCFCF] text-sm">
                  Every program is built with intent — no guesswork, just progress toward your goals.
                </p>
              </CardContent>
            </Card>

            <Card className="bg-[#1A1A1A] border-[#333]">
              <CardContent className="p-6 text-center">
                <Heart className="w-10 h-10 text-[#FF1A1A] mx-auto mb-4" />
                <h3 className="font-oswald font-bold text-xl mb-2">Longevity First</h3>
                <p className="text-[#CFCFCF] text-sm">
                  Train hard, recover smarter. My approach prioritizes staying healthy and competitive long-term.
                </p>
              </CardContent>
            </Card>

            <Card className="bg-[#1A1A1A] border-[#333]">
              <CardContent className="p-6 text-center">
                <Trophy className="w-10 h-10 text-[#FF1A1A] mx-auto mb-4" />
                <h3 className="font-oswald font-bold text-xl mb-2">Championship Standards</h3>
                <p className="text-[#CFCFCF] text-sm">
                  From beginners to world-class competitors, I coach with the same attention to detail and commitment to excellence.
                </p>
              </CardContent>
            </Card>

            <Card className="bg-[#1A1A1A] border-[#333]">
              <CardContent className="p-6 text-center">
                <Users className="w-10 h-10 text-[#FF1A1A] mx-auto mb-4" />
                <h3 className="font-oswald font-bold text-xl mb-2">Built Around You</h3>
                <p className="text-[#CFCFCF] text-sm">
                  Your goals, your schedule, your body. Coaching and recovery are tailored to the individual, not a template.
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="mt-12 max-w-4xl mx-auto">
            <div className="bg-[#1A1A1A] rounded-lg overflow-hidden">
              <img
                src="/lovable-uploads/wrestling-coaching.jpg"
                alt="Coach Taylor Gohn in the corner with a wrestler at a tournament"
                className="w-full h-[300px] md:h-[400px] object-cover object-[50%_25%]"
                loading="lazy"
              />
            </div>
            <p className="text-center text-[#CFCFCF] text-sm mt-3">
              In the corner at a wrestling tournament.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};

export default MissionSection;

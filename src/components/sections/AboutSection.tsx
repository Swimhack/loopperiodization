import React from 'react';
import { Button } from '@/components/ui/button';

const AboutSection = () => {
  return (
    <section id="about" className="pt-16 md:pt-20 pb-20 md:pb-28">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-16 items-start">
          <div className="bg-[#1A1A1A] rounded-lg overflow-hidden flex items-center justify-center">
            <img
              src="/lovable-uploads/coach-taylor.jpg"
              alt="Coach Taylor Gohn"
              className="w-full h-[420px] md:h-[520px] object-cover object-[50%_15%]"
              loading="lazy"
            />
          </div>

          <div className="flex flex-col justify-center">
            <p className="text-[#FF1A1A] font-bold uppercase tracking-wider mb-2">About</p>
            <h2 className="font-oswald font-bold uppercase text-3xl md:text-4xl lg:text-5xl mb-6">
              Performance & Recovery<br />
              for <span className="text-[#FF1A1A]">Every Body</span>
            </h2>

            <div className="space-y-5 text-[#CFCFCF]">
              <p>
                I believe performance is for everyone — not just elite athletes, and not just one sport. Whether you are a powerlifter, a strongman, a martial artist, a runner, or someone trying to feel better in daily life, the same principles apply: move well, recover well, and build consistency over time.
              </p>
              <p>
                As a performance specialist and a licensed massage therapist, I work across the full picture. Coaching builds your capacity. Massage and tissue work protect it. Together, they keep you training, competing, and living without hitting the same walls over and over.
              </p>
              <p>
                That training background also sits alongside deep tissue and spa work, so you don't need to be an athlete to book a session.
              </p>
              <p>
                My background comes from international and world-level competition in wrestling, strongman, and stone lifting, plus years of training alongside Olympic-level coaches. That experience taught me that the best results come from meeting people where they are, not forcing them into a template.
              </p>
              <p>
                As a coach, I've worked with professional and elite athletes across ten different sports, and I've held multiple world records and world titles across strongman, wrestling, stone lifting, and powerlifting. That range — across disciplines and levels — is what shapes how I read an athlete and adapt a plan.
              </p>
              <p>
                This work is guided by five values: equanimity, discernment, excellence, fairness, and gratitude. They shape how I coach, how I treat people, and how I approach every session.
              </p>
            </div>

            <div className="flex flex-wrap gap-3 mt-8">
              <span className="bg-[#1A1A1A] px-3 py-1 rounded-full text-sm">Performance Coaching</span>
              <span className="bg-[#1A1A1A] px-3 py-1 rounded-full text-sm">Sports Massage</span>
              <span className="bg-[#1A1A1A] px-3 py-1 rounded-full text-sm">Competition Prep</span>
              <span className="bg-[#1A1A1A] px-3 py-1 rounded-full text-sm">Mobility & Recovery</span>
            </div>

            <div className="mt-8">
              <Button
                variant="default"
                className="bg-[#FF1A1A] hover:bg-[#cc0000] text-white font-bold"
                onClick={() => document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' })}
              >
                Work With Me
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default AboutSection;

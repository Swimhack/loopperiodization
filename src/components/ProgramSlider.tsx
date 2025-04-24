
import React from 'react';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useIsMobile } from '@/hooks/use-mobile';

const programs = [
  {
    title: "Foundation",
    price: "$99/mo",
    benefits: [
      "2 Group Sessions Weekly",
      "Basic Movement Assessment",
      "App Access & Tracking",
      "Monthly Progress Report"
    ]
  },
  {
    title: "Performance",
    price: "$199/mo",
    benefits: [
      "3 Group Sessions Weekly",
      "1 Private Session Monthly",
      "Full Movement Assessment",
      "Personalized Mobility Protocol",
      "Weekly Progress Check-ins"
    ]
  },
  {
    title: "Elite",
    price: "$349/mo",
    benefits: [
      "Unlimited Group Access",
      "2 Private Sessions Weekly",
      "Comprehensive Assessment",
      "Personalized Training Plan",
      "Nutrition Consultation",
      "24/7 Coach Support"
    ]
  },
  {
    title: "Remote Coaching",
    price: "$149/mo",
    benefits: [
      "Custom Training Program",
      "Video Analysis & Feedback",
      "Weekly Virtual Check-ins",
      "Nutrition Guidance",
      "Priority Support"
    ]
  }
];

const ProgramSlider = () => {
  const isMobile = useIsMobile();
  
  return (
    <div className="relative">
      <Carousel
        opts={{ 
          loop: true,
          align: "start",
          skipSnaps: false,
          slidesToScroll: isMobile ? 1 : 2
        }}
      >
        <CarouselContent className="-ml-4">
          {programs.map((program, index) => (
            <CarouselItem key={index} className={`pl-4 ${isMobile ? 'basis-full' : 'basis-1/2 lg:basis-1/3'}`}>
              <div className="h-full">
                <Card className="bg-[#1A1A1A] border-0 h-full">
                  <CardContent className="p-6">
                    <div className="h-full flex flex-col">
                      <h3 className="font-oswald font-bold text-2xl uppercase mb-2">{program.title}</h3>
                      <p className="text-[#FF1A1A] text-xl font-bold mb-6">{program.price}</p>
                      
                      <ul className="mb-6 flex-grow">
                        {program.benefits.map((benefit, i) => (
                          <li key={i} className="flex items-center mb-2">
                            <span className="text-[#FF1A1A] mr-2">✓</span>
                            {benefit}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </CardContent>
                  <CardFooter className="p-6 pt-0">
                    <Button className="w-full bg-[#FF1A1A] hover:bg-[#cc0000]">
                      Join Program
                    </Button>
                  </CardFooter>
                </Card>
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>
        <CarouselPrevious className="left-0 bg-[#1A1A1A] border-[#CFCFCF] text-white hover:bg-[#FF1A1A] hover:text-white" />
        <CarouselNext className="right-0 bg-[#1A1A1A] border-[#CFCFCF] text-white hover:bg-[#FF1A1A] hover:text-white" />
      </Carousel>
      
      <div className="flex justify-center mt-8 gap-2">
        {programs.map((_, index) => (
          <div 
            key={index}
            className="w-2 h-2 rounded-full bg-[#CFCFCF] opacity-50 hover:bg-[#FF1A1A] hover:opacity-100"
          />
        ))}
      </div>
    </div>
  );
};

export default ProgramSlider;


import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

interface CoachCardProps {
  name: string;
  specialty: string;
  photo: string;
}

const CoachCard = ({ name, specialty, photo }: CoachCardProps) => {
  return (
    <Card className="bg-[#1A1A1A] border-0 overflow-hidden group hover:shadow-[0_0_15px_rgba(255,26,26,0.3)] transition-all duration-300">
      <CardContent className="p-6 flex flex-col items-center text-center">
        <div className="relative mb-4">
          <div className="w-[140px] h-[140px] rounded-full overflow-hidden border-2 border-[#FF1A1A] p-1">
            <img 
              src={photo} 
              alt={name}
              className="w-full h-full object-cover rounded-full"
              loading="lazy"
            />
          </div>
          <div className="absolute inset-0 rounded-full border-2 border-transparent group-hover:border-[#FF1A1A] group-hover:scale-110 transition-all duration-500"></div>
        </div>
        
        <h3 className="font-oswald font-bold text-xl mb-1">{name}</h3>
        <p className="text-[#FF1A1A] text-sm font-bold uppercase tracking-wider mb-4">{specialty}</p>
        <p className="text-gray-400 text-sm mb-6">
          Elite coach specializing in personalized programs to help you reach your peak performance.
        </p>
        <Button 
          variant="outline" 
          className="border-[#CFCFCF] text-white hover:bg-[#FF1A1A] hover:text-white hover:border-transparent w-full"
        >
          View Profile
        </Button>
      </CardContent>
    </Card>
  );
};

export default CoachCard;

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Calendar as CalendarIcon, Send, Clock, ChevronDown } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { z } from 'zod';
import { format } from 'date-fns';

const consultationSchema = z.object({
  name: z.string().trim().min(1, { message: "Name is required" }).max(100, { message: "Name must be less than 100 characters" }),
  email: z.string().trim().email({ message: "Invalid email address" }).max(255, { message: "Email must be less than 255 characters" }),
  level: z.enum(['beginner', 'intermediate', 'advanced', 'professional'], { message: "Please select your experience level" }),
  goals: z.string().trim().min(10, { message: "Please provide at least 10 characters describing your goals" }).max(1000, { message: "Goals must be less than 1000 characters" }),
  date: z.string().min(1, { message: "Please select a date" }),
  timeSlot: z.string().min(1, { message: "Please select a time slot" })
});

const timeSlots = [
  '9:00 AM', '10:00 AM', '11:00 AM', '12:00 PM',
  '1:00 PM', '2:00 PM', '3:00 PM', '4:00 PM', '5:00 PM'
];

// Generate next 30 days (excluding weekends)
const generateAvailableDates = () => {
  const dates = [];
  const today = new Date();
  let daysAdded = 0;
  let currentDate = new Date(today);
  
  while (daysAdded < 30) {
    currentDate.setDate(currentDate.getDate() + 1);
    const dayOfWeek = currentDate.getDay();
    if (dayOfWeek !== 0 && dayOfWeek !== 6) { // Skip weekends
      dates.push(new Date(currentDate));
      daysAdded++;
    }
  }
  return dates;
};

const ConsultationsSection = () => {
  const { toast } = useToast();
  const [isScheduleOpen, setIsScheduleOpen] = useState(false);
  const availableDates = generateAvailableDates();
  const [formData, setFormData] = useState<{
    name: string;
    email: string;
    level: 'beginner' | 'intermediate' | 'advanced' | 'professional' | undefined;
    goals: string;
    date: string;
    timeSlot: string;
  }>({
    name: '',
    email: '',
    level: undefined,
    goals: '',
    date: '',
    timeSlot: ''
  });
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    
    try {
      const validatedData = consultationSchema.parse(formData);
      setIsSubmitting(true);
      
      // Here you would send the data to your backend or email service
      // For now, we'll just show a success message
      const message = `Name: ${encodeURIComponent(validatedData.name)}%0AEmail: ${encodeURIComponent(validatedData.email)}%0ALevel: ${encodeURIComponent(validatedData.level)}%0AGoals: ${encodeURIComponent(validatedData.goals)}%0ADate: ${encodeURIComponent(validatedData.date)}%0ATime: ${encodeURIComponent(validatedData.timeSlot)}`;
      
      toast({
        title: "Consultation Request Submitted!",
        description: "I'll get back to you within 24 hours to discuss your goals.",
      });
      
      setFormData({ name: '', email: '', level: undefined, goals: '', date: '', timeSlot: '' });
      setIsScheduleOpen(false);
      setIsSubmitting(false);
    } catch (error) {
      if (error instanceof z.ZodError) {
        const fieldErrors: { [key: string]: string } = {};
        error.errors.forEach((err) => {
          if (err.path) {
            fieldErrors[err.path[0]] = err.message;
          }
        });
        setErrors(fieldErrors);
      }
      setIsSubmitting(false);
    }
  };

  return (
    <section id="consultations" className="py-20">
      <div className="container mx-auto px-4">
        <h2 className="font-oswald font-bold uppercase text-3xl md:text-4xl text-center mb-4">
          STRATEGY <span className="text-[#FF1A1A]">CONSULTATIONS</span>
        </h2>
        <p className="text-center text-[#CFCFCF] text-lg mb-12 max-w-3xl mx-auto">
          Whether you're learning to build your own programs, a coach optimizing your training system, 
          or an athlete needing nutrition guidance from the basics to competition weight cuts - I provide 
          expert consulting for every level and goal.
        </p>
        
        <div className="max-w-3xl mx-auto mb-12">
          <Card className="bg-[#1A1A1A] border-[#333]">
            <CardContent className="p-8">
              <h3 className="font-oswald font-bold uppercase text-2xl mb-6 text-center">
                Tell Me What You're <span className="text-[#FF1A1A]">Looking For</span>
              </h3>
              <p className="text-[#CFCFCF] mb-8 text-center">
                Every athlete has unique goals and challenges. Share what you want to achieve, and we'll create 
                a custom consultation strategy to get you there.
              </p>
              
              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <Label htmlFor="name" className="text-white mb-2 block">Name</Label>
                  <Input
                    id="name"
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="bg-[#0D0D0D] border-[#333] text-white focus:border-[#FF1A1A]"
                    placeholder="Your name"
                  />
                  {errors.name && <p className="text-[#FF1A1A] text-sm mt-1">{errors.name}</p>}
                </div>
                
                <div>
                  <Label htmlFor="email" className="text-white mb-2 block">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="bg-[#0D0D0D] border-[#333] text-white focus:border-[#FF1A1A]"
                    placeholder="your.email@example.com"
                  />
                  {errors.email && <p className="text-[#FF1A1A] text-sm mt-1">{errors.email}</p>}
                </div>
                
                <div>
                  <Label htmlFor="level" className="text-white mb-2 block">Experience Level</Label>
                  <Select
                    value={formData.level}
                    onValueChange={(value) => setFormData({ ...formData, level: value as 'beginner' | 'intermediate' | 'advanced' | 'professional' })}
                  >
                    <SelectTrigger id="level" className="bg-[#0D0D0D] border-[#333] text-white focus:border-[#FF1A1A]">
                      <SelectValue placeholder="Select your experience level" />
                    </SelectTrigger>
                    <SelectContent className="bg-[#1A1A1A] border-[#333] z-50">
                      <SelectItem value="beginner" className="text-white hover:bg-[#FF1A1A]/20 focus:bg-[#FF1A1A]/20">Beginner</SelectItem>
                      <SelectItem value="intermediate" className="text-white hover:bg-[#FF1A1A]/20 focus:bg-[#FF1A1A]/20">Intermediate</SelectItem>
                      <SelectItem value="advanced" className="text-white hover:bg-[#FF1A1A]/20 focus:bg-[#FF1A1A]/20">Advanced</SelectItem>
                      <SelectItem value="professional" className="text-white hover:bg-[#FF1A1A]/20 focus:bg-[#FF1A1A]/20">Professional</SelectItem>
                    </SelectContent>
                  </Select>
                  {errors.level && <p className="text-[#FF1A1A] text-sm mt-1">{errors.level}</p>}
                </div>
                
                
                <div>
                  <Label htmlFor="goals" className="text-white mb-2 block">What Are Your Goals?</Label>
                  <Textarea
                    id="goals"
                    value={formData.goals}
                    onChange={(e) => setFormData({ ...formData, goals: e.target.value })}
                    className="bg-[#0D0D0D] border-[#333] text-white focus:border-[#FF1A1A] min-h-[150px]"
                    placeholder="Tell me about your training goals, challenges you're facing, competition prep needs, or anything specific you'd like to work on..."
                  />
                  {errors.goals && <p className="text-[#FF1A1A] text-sm mt-1">{errors.goals}</p>}
                  <p className="text-[#888] text-sm mt-2">
                    Be as detailed as you'd like - the more I know, the better I can help you.
                  </p>
                </div>
                
                <Collapsible open={isScheduleOpen} onOpenChange={setIsScheduleOpen}>
                  <CollapsibleTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full border-[#333] text-white hover:bg-[#FF1A1A]/20 flex items-center justify-between"
                    >
                      <span className="flex items-center gap-2">
                        <CalendarIcon className="w-4 h-4" />
                        Schedule Your Time
                      </span>
                      <ChevronDown className={`w-4 h-4 transition-transform ${isScheduleOpen ? 'rotate-180' : ''}`} />
                    </Button>
                  </CollapsibleTrigger>
                  <CollapsibleContent className="space-y-4 mt-4">
                    <div>
                      <Label className="text-white mb-2 block">Select Date</Label>
                      <Select
                        value={formData.date}
                        onValueChange={(value) => setFormData({ ...formData, date: value })}
                      >
                        <SelectTrigger className="bg-[#0D0D0D] border-[#333] text-white focus:border-[#FF1A1A]">
                          <SelectValue placeholder="Choose a date" />
                        </SelectTrigger>
                        <SelectContent className="bg-[#1A1A1A] border-[#333] z-50 max-h-[300px]">
                          {availableDates.map((date) => {
                            const dateStr = format(date, 'PPP');
                            return (
                              <SelectItem key={dateStr} value={dateStr} className="text-white hover:bg-[#FF1A1A]/20 focus:bg-[#FF1A1A]/20">
                                {dateStr}
                              </SelectItem>
                            );
                          })}
                        </SelectContent>
                      </Select>
                      {errors.date && <p className="text-[#FF1A1A] text-sm mt-1">{errors.date}</p>}
                    </div>
                    
                    <div>
                      <Label className="text-white mb-2 block flex items-center gap-2">
                        <Clock className="w-4 h-4" />
                        Available Time Slots
                      </Label>
                      <div className="grid grid-cols-3 gap-2">
                        {timeSlots.map((slot) => (
                          <Button
                            key={slot}
                            type="button"
                            variant={formData.timeSlot === slot ? "default" : "outline"}
                            className={
                              formData.timeSlot === slot
                                ? "bg-[#FF1A1A] hover:bg-[#cc0000] text-white"
                                : "border-[#333] text-white hover:bg-[#FF1A1A]/20"
                            }
                            onClick={() => setFormData({ ...formData, timeSlot: slot })}
                          >
                            {slot}
                          </Button>
                        ))}
                      </div>
                      {errors.timeSlot && <p className="text-[#FF1A1A] text-sm mt-1">{errors.timeSlot}</p>}
                    </div>
                  </CollapsibleContent>
                </Collapsible>
                
                <Button 
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-[#FF1A1A] hover:bg-[#cc0000] text-white font-bold"
                >
                  <Send className="w-4 h-4 mr-2" />
                  {isSubmitting ? 'Submitting...' : 'Request Consultation'}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
};

export default ConsultationsSection;
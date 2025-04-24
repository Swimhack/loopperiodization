
import React from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

const ContactForm = () => {
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Form submission logic would go here
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="name">Name</Label>
          <Input
            id="name"
            name="name"
            placeholder="Your name"
            className="border-[#CFCFCF] bg-transparent focus:border-[#FF1A1A] focus:ring-[#FF1A1A]"
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            name="email"
            type="email"
            placeholder="your.email@example.com"
            className="border-[#CFCFCF] bg-transparent focus:border-[#FF1A1A] focus:ring-[#FF1A1A]"
            required
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="goal">Your Goal</Label>
        <Input
          id="goal"
          name="goal"
          placeholder="What do you want to achieve?"
          className="border-[#CFCFCF] bg-transparent focus:border-[#FF1A1A] focus:ring-[#FF1A1A]"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="message">Message</Label>
        <Textarea
          id="message"
          name="message"
          placeholder="Tell us more about your fitness goals and questions..."
          className="border-[#CFCFCF] bg-transparent focus:border-[#FF1A1A] focus:ring-[#FF1A1A] min-h-[120px]"
          required
        />
      </div>

      <Button 
        type="submit" 
        className="w-full bg-gradient-to-r from-[#FF1A1A] to-[#cc0000] hover:from-[#cc0000] hover:to-[#990000] transform hover:scale-103 transition-all font-bold"
      >
        Send Message
      </Button>
    </form>
  );
};

export default ContactForm;

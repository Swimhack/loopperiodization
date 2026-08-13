import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { api } from '@/lib/api';

const contactSchema = z.object({
  name: z.string().trim().min(1, { message: 'Please enter your name' }).max(100, { message: 'Name must be under 100 characters' }),
  email: z.string().trim().email({ message: 'Please enter a valid email address' }).max(255, { message: 'Email must be under 255 characters' }),
  goal: z.string().trim().max(200, { message: 'Goal must be under 200 characters' }),
  message: z.string().trim().min(1, { message: 'Please include a message' }).max(2000, { message: 'Message must be under 2000 characters' }),
});

const ContactForm = () => {
  const { toast } = useToast();
  const [searchParams] = useSearchParams();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    goal: '',
    message: ''
  });

  // Pre-fill the goal when arriving from a "Book Now" button on the Schedule page.
  useEffect(() => {
    const service = searchParams.get('service');
    if (service) {
      setFormData(prev => (prev.goal ? prev : { ...prev, goal: service.slice(0, 200) }));
    }
  }, [searchParams]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const parsed = contactSchema.safeParse(formData);
    if (!parsed.success) {
      toast({
        title: 'Please check the form',
        description: parsed.error.issues[0].message,
        variant: 'destructive',
      });
      return;
    }

    setIsSubmitting(true);

    try {
      await api.submitContact({
        name: parsed.data.name,
        email: parsed.data.email,
        goal: parsed.data.goal,
        message: parsed.data.message,
      });
    } catch (error) {
      toast({
        title: "Message didn't send",
        description:
          error instanceof Error && error.message
            ? error.message
            : 'Something went wrong. Please try again, or email loopperiodization@gmail.com directly.',
        variant: 'destructive',
      });
      return;
    } finally {
      setIsSubmitting(false);
    }

    toast({
      title: 'Message sent!',
      description: "Thanks for reaching out — I'll get back to you soon.",
    });
    setFormData({ name: '', email: '', goal: '', message: '' });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="name">Name</Label>
          <Input
            id="name"
            name="name"
            value={formData.name}
            onChange={handleChange}
            placeholder="Your name"
            maxLength={100}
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
            value={formData.email}
            onChange={handleChange}
            placeholder="your.email@example.com"
            maxLength={255}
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
          value={formData.goal}
          onChange={handleChange}
          placeholder="What do you want to achieve?"
          maxLength={200}
          className="border-[#CFCFCF] bg-transparent focus:border-[#FF1A1A] focus:ring-[#FF1A1A]"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="message">Message</Label>
        <Textarea
          id="message"
          name="message"
          value={formData.message}
          onChange={handleChange}
          placeholder="Tell us more about your fitness goals and questions..."
          maxLength={2000}
          className="border-[#CFCFCF] bg-transparent focus:border-[#FF1A1A] focus:ring-[#FF1A1A] min-h-[120px]"
          required
        />
      </div>

      <Button 
        type="submit" 
        className="w-full bg-gradient-to-r from-[#FF1A1A] to-[#cc0000] hover:from-[#cc0000] hover:to-[#990000] transform hover:scale-103 transition-all font-bold"
        disabled={isSubmitting}
      >
        {isSubmitting ? 'Sending...' : 'Send Message'}
      </Button>
    </form>
  );
};

export default ContactForm;

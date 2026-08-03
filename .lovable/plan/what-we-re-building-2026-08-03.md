Make the site's interactive pieces actually do something: real message delivery from the contact form, and booking buttons that don't lead to dead pages.

## What we're building

1. **Working contact form**
   - Enable Lovable Cloud (built-in backend) for this project.
   - Store every submission in a `contact_submissions` table so nothing is lost.
   - Send you an email notification for each new message at `loopperiodization@gmail.com`.
   - Show real success/error feedback instead of the current fake 1.5s delay.
   - Validate name, email, goal, and message before anything is saved.

2. **Booking buttons that behave correctly**
   - The three Book Now buttons currently point at made-up URLs (`booking.loopperiodization.com/...`) that would 404.
   - Add a single "booking not live yet" switch in the existing booking config. While it's off, each button routes to the Contact page with the service pre-filled in the goal field ("Coaching", "Massage Therapy", "Consultations").
   - When you paste your real Calendly/Square/Acuity links into that config and flip the switch, the buttons open the live booking pages in a new tab. No component changes needed.

## Technical notes

- `supabase--enable` to provision the backend.
- Migration: `contact_submissions` (id, name, email, goal, message, created_at) with grants + RLS — public `INSERT` allowed for `anon`, no public `SELECT`, so submissions can be written by visitors but not read by them.
- Edge function `send-contact-message`: zod-style validation, insert row, then send the notification email.
- Email delivery needs a provider key (Resend API key) stored as a secret. If you'd rather skip email for now, the form still saves every submission to the database and I'll surface them for you later.
- `src/lib/booking.ts` gains `BOOKING_ENABLED` plus a `getBookingHref(service)` helper; `ScheduleSection.tsx` uses that helper and renders a `Link` (internal) or `<a target="_blank">` (external) accordingly.
- `ContactForm.tsx` switches to a real async submit calling the edge function, with disabled state and error toast.

## Files to change

- `src/lib/booking.ts`
- `src/components/sections/ScheduleSection.tsx`
- `src/components/ContactForm.tsx`
- `supabase/functions/send-contact-message/index.ts` (new)
- One database migration

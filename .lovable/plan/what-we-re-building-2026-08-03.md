Add a new Schedule page with three service cards, update navigation, and make booking links easy to swap later.

## What we're building

- New `/schedule` route with a full page of service cards (Coaching, Massage Therapy, Consultations).
- Each card shows the existing service description, a price-friendly "Book Now" CTA, and links to a configurable placeholder booking URL.
- The page includes a heading, subtitle, and a contact/help section at the bottom.
- "Schedule" is added to the hamburger dropdown menu and the footer quick links.

## Plan

1. Create booking URL config
   - Add `src/lib/booking.ts` with a `BOOKING_LINKS` object for Coaching, Massage, and Consultation placeholders.
   - This keeps the future Calendly/Square/Acuity swap in one place.

2. Create the Schedule section
   - Add `src/components/sections/ScheduleSection.tsx`.
   - Use the same card style as `HowIHelpSection` (dark cards, red accents, white/gray body text).
   - Add a subtle hover lift/scale animation.
   - Responsive grid: 1 column on mobile, 3 columns on desktop.
   - Include a heading block: "Schedule an Appointment" / "Choose the service that best fits your goals and reserve your session online."
   - At the bottom add a contact strip with email `loopperiodization@gmail.com` and the note: "Questions before booking? Reach out and I'll help you choose the right service."

3. Create the Schedule page
   - Add `src/pages/Schedule.tsx` following the same wrapper pattern as `About.tsx` and `Contact.tsx` (`HeaderSection` + `pt-[90px]` + section).

4. Update routing
   - In `src/App.tsx`, add `import Schedule from "./pages/Schedule";` and a `<Route path="/schedule" element={<Schedule />} />` route.

5. Update navigation
   - In `src/components/sections/HeaderSection.tsx`, add `{ name: 'Schedule', path: '/schedule' }` to `navItems` between About and Contact.
   - In `src/components/Footer.tsx`, add a "Schedule" link to the quick links list.

6. Verify
   - Run the build and check the preview for responsive layout, hover states, and navigation.

## Files to change

- `src/lib/booking.ts` (new)
- `src/components/sections/ScheduleSection.tsx` (new)
- `src/pages/Schedule.tsx` (new)
- `src/App.tsx`
- `src/components/sections/HeaderSection.tsx`
- `src/components/Footer.tsx`

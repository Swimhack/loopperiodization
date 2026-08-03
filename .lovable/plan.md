Turn on live booking using your Setmore page.

## What we're building

- Set the booking config to live and point all three Book Now buttons at your Setmore booking page: `https://taylor154z.setmore.com`.
- Each button opens Setmore in a new tab instead of routing to the Contact page.
- Update the Booking card on the Contact page: replace the "send your booking URL over" placeholder text with a real link to the Schedule page so the two pages point at each other.

## Notes

- All three services share one Setmore link for now. Setmore also supports per-service deep links; if you send me the individual service URLs from your Setmore dashboard, I can drop them into the same config so each card opens its own service.
- The tracking parameters on the link you sent (`utm_source=in-app...`) come from the Setmore mobile app share sheet and describe how *you* shared it, not how visitors arrive. I'll use the clean base URL so your Setmore analytics stay accurate.
- The Contact form keeps working as-is; booking and messaging are separate paths.

## Technical notes

- `src/lib/booking.ts`: `BOOKING_ENABLED = true`, all three `BOOKING_LINKS` entries set to the Setmore URL.
- `src/components/sections/ContactSection.tsx`: Booking card copy updated with a `Link` to `/schedule`.
- `ScheduleSection.tsx` needs no change — it already switches to an external new-tab link when booking is enabled.
- Verify in the preview that the three buttons resolve to the Setmore URL with `target="_blank"`.

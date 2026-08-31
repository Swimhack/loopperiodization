-- LoopPeriodization CMS - seed content.
--
-- Applied as lp_owner after db/001-schema.sql. Re-runnable: document rows are
-- upserted on key and the initial revision is inserted only when absent.
--
-- The document bodies are carried over verbatim from the Supabase migration,
-- which generated them from src/content/default-content.ts.
--
-- cms_documents and cms_revisions force row-level security, which applies to
-- the table owner as well. Seeding is an owner-level deployment step with no
-- request identity, so FORCE is lifted for the duration of this transaction
-- and restored before it commits. ALTER TABLE is transactional, so a failure
-- anywhere below rolls the tables back to forced.

\set ON_ERROR_STOP on

begin;

set role lp_owner;

alter table public.cms_documents no force row level security;
alter table public.cms_revisions no force row level security;

-- No administrator is seeded here. A cms_admins row on its own grants nothing
-- without a matching app.users row, and hard-coding an address would put a real
-- person's email in the repository. Run scripts/create-admin.mjs instead, which
-- writes both.

insert into public.cms_documents (key, title, description, published_content, draft_content)
values
(
  'site',
  'Site settings',
  'Brand, navigation, and shared contact details.',
  '{"brandName":"LoopPeriodization","logoUrl":"/lovable-uploads/6fcd8360-bc4f-4a24-9769-f7a20cfbe984.png","navigation":[{"label":"About","href":"/"},{"label":"Schedule","href":"/schedule"},{"label":"Contact","href":"/contact"}],"email":"info@loopperiodization.com","bookingEmail":"loopperiodization@gmail.com","instagramUrl":"https://instagram.com"}'::jsonb,
  '{"brandName":"LoopPeriodization","logoUrl":"/lovable-uploads/6fcd8360-bc4f-4a24-9769-f7a20cfbe984.png","navigation":[{"label":"About","href":"/"},{"label":"Schedule","href":"/schedule"},{"label":"Contact","href":"/contact"}],"email":"info@loopperiodization.com","bookingEmail":"loopperiodization@gmail.com","instagramUrl":"https://instagram.com"}'::jsonb
),
(
  'about',
  'About',
  'Homepage introduction and coach biography.',
  '{"eyebrow":"About","heading":"Performance & Recovery","headingAccent":"Every Body","imageUrl":"/lovable-uploads/coach-taylor.jpg","imageAlt":"Coach Taylor Gohn","paragraphs":["I believe performance is for everyone — not just elite athletes, and not just one sport. Whether you''re a powerlifter, strongman, martial artist, runner, or someone trying to feel better in daily life, the same principles apply: move well, recover well, and build consistency over time.","As a performance specialist, licensed massage therapist, and kinesiology practitioner with formal training in anatomy and nutrition, I work across the full picture: programming, fueling, recovery, and hands-on tissue work. Coaching builds your capacity. Nutrition and massage protect it. My massage background includes sports, deep tissue, and spa work — so you don''t need to be an athlete to book a session.","My own background comes from international and world-level competition in wrestling, strongman, and stone lifting, plus years of training alongside Olympic-level coaches. As a coach, I''ve worked with professional and elite athletes across ten different sports, and I''ve held multiple world records and world titles across strongman, wrestling, stone lifting, and powerlifting. That range — across disciplines and levels — is what shapes how I read an athlete and adapt a plan."]}'::jsonb,
  '{"eyebrow":"About","heading":"Performance & Recovery","headingAccent":"Every Body","imageUrl":"/lovable-uploads/coach-taylor.jpg","imageAlt":"Coach Taylor Gohn","paragraphs":["I believe performance is for everyone — not just elite athletes, and not just one sport. Whether you''re a powerlifter, strongman, martial artist, runner, or someone trying to feel better in daily life, the same principles apply: move well, recover well, and build consistency over time.","As a performance specialist, licensed massage therapist, and kinesiology practitioner with formal training in anatomy and nutrition, I work across the full picture: programming, fueling, recovery, and hands-on tissue work. Coaching builds your capacity. Nutrition and massage protect it. My massage background includes sports, deep tissue, and spa work — so you don''t need to be an athlete to book a session.","My own background comes from international and world-level competition in wrestling, strongman, and stone lifting, plus years of training alongside Olympic-level coaches. As a coach, I''ve worked with professional and elite athletes across ten different sports, and I''ve held multiple world records and world titles across strongman, wrestling, stone lifting, and powerlifting. That range — across disciplines and levels — is what shapes how I read an athlete and adapt a plan."]}'::jsonb
),
(
  'mission',
  'Mission',
  'Mission statement and supporting principles.',
  '{"heading":"My Mission","statement":"To help athletes of every level build lasting strength, resilience, and confidence through coaching, recovery, and education that meets them where they are and pushes them toward what they’re capable of.","cards":[{"icon":"target","title":"Purpose-Driven Training","body":"Every program is built with intent — no guesswork, just progress toward your goals."},{"icon":"heart","title":"Longevity First","body":"Train hard, recover smarter. My approach prioritizes staying healthy and competitive long-term."},{"icon":"trophy","title":"Championship Standards","body":"From beginners to world-class competitors, I coach with the same attention to detail and commitment to excellence."},{"icon":"users","title":"Built Around You","body":"Your goals, your schedule, your body. Coaching and recovery are tailored to the individual, not a template."}],"imageUrl":"/lovable-uploads/wrestling-coaching.jpg","imageAlt":"Coach Taylor Gohn in the corner with a wrestler at a tournament"}'::jsonb,
  '{"heading":"My Mission","statement":"To help athletes of every level build lasting strength, resilience, and confidence through coaching, recovery, and education that meets them where they are and pushes them toward what they’re capable of.","cards":[{"icon":"target","title":"Purpose-Driven Training","body":"Every program is built with intent — no guesswork, just progress toward your goals."},{"icon":"heart","title":"Longevity First","body":"Train hard, recover smarter. My approach prioritizes staying healthy and competitive long-term."},{"icon":"trophy","title":"Championship Standards","body":"From beginners to world-class competitors, I coach with the same attention to detail and commitment to excellence."},{"icon":"users","title":"Built Around You","body":"Your goals, your schedule, your body. Coaching and recovery are tailored to the individual, not a template."}],"imageUrl":"/lovable-uploads/wrestling-coaching.jpg","imageAlt":"Coach Taylor Gohn in the corner with a wrestler at a tournament"}'::jsonb
),
(
  'values',
  'Values',
  'The five values displayed on the homepage.',
  '{"heading":"My Values","intro":"These five values operate the same way a training program does — each one builds on the one before it. Skip a step and the whole structure gets shaky. This is the loop.","items":[{"icon":"scale","title":"Equanimity","description":"The foundation. Stay steady through the highs and lows. Without a level head, nothing else can be built on top."},{"icon":"eye","title":"Discernment","description":"Clear judgment about what your body and mind actually need. You can only see the situation honestly once you are calm enough to look at it."},{"icon":"trophy","title":"Excellence","description":"A high standard for the work itself. Excellence is only real when it comes from steady composure and sound judgment, not ego or force."},{"icon":"handshake","title":"Fairness","description":"Honest treatment of yourself and the people you work with. Fairness depends on a calm mind, clear judgment, and a real standard to measure against."},{"icon":"heart","title":"Gratitude","description":"The result of the four before it. When you train with composure, judgment, excellence, and fairness, gratitude follows naturally — and it is the key ingredient to lasting success."}],"imageUrl":"/lovable-uploads/about-image.jpg","imageAlt":"Coach Taylor Gohn working with a professional bodybuilder in the gym"}'::jsonb,
  '{"heading":"My Values","intro":"These five values operate the same way a training program does — each one builds on the one before it. Skip a step and the whole structure gets shaky. This is the loop.","items":[{"icon":"scale","title":"Equanimity","description":"The foundation. Stay steady through the highs and lows. Without a level head, nothing else can be built on top."},{"icon":"eye","title":"Discernment","description":"Clear judgment about what your body and mind actually need. You can only see the situation honestly once you are calm enough to look at it."},{"icon":"trophy","title":"Excellence","description":"A high standard for the work itself. Excellence is only real when it comes from steady composure and sound judgment, not ego or force."},{"icon":"handshake","title":"Fairness","description":"Honest treatment of yourself and the people you work with. Fairness depends on a calm mind, clear judgment, and a real standard to measure against."},{"icon":"heart","title":"Gratitude","description":"The result of the four before it. When you train with composure, judgment, excellence, and fairness, gratitude follows naturally — and it is the key ingredient to lasting success."}],"imageUrl":"/lovable-uploads/about-image.jpg","imageAlt":"Coach Taylor Gohn working with a professional bodybuilder in the gym"}'::jsonb
),
(
  'services',
  'Services',
  'Homepage service cards and call to action.',
  '{"eyebrow":"How I Can Help","heading":"Three Ways To Work Together","intro":"Training, nutrition, recovery, and hands-on tissue work are not separate services to me — they are one system. Most people use some combination of the three below.","items":[{"key":"coaching","icon":"dumbbell","title":"Coaching","body":"Individualized training and nutrition programming built on kinesiology and applied anatomy — periodized for your sport, your schedule, and your recovery capacity. Strength, hypertrophy, conditioning, weight class management, or general health."},{"key":"massage","icon":"hand-heart","title":"Massage Therapy","body":"Licensed massage therapy with a working knowledge of functional anatomy — sports massage, deep tissue, and spa work. Used to restore tissue quality, manage load, and keep you training without interruption. You do not need to be an athlete."},{"key":"consultation","icon":"message-square","title":"Consultations","body":"A single session to audit your training, nutrition, and recovery, then map out what to change first. Ideal if you already have a program or coach and want an expert set of eyes on the whole system."}],"outro":"Scheduling happens directly with me — reach out and we will find a time.","ctaLabel":"Get In Touch","ctaHref":"/contact"}'::jsonb,
  '{"eyebrow":"How I Can Help","heading":"Three Ways To Work Together","intro":"Training, nutrition, recovery, and hands-on tissue work are not separate services to me — they are one system. Most people use some combination of the three below.","items":[{"key":"coaching","icon":"dumbbell","title":"Coaching","body":"Individualized training and nutrition programming built on kinesiology and applied anatomy — periodized for your sport, your schedule, and your recovery capacity. Strength, hypertrophy, conditioning, weight class management, or general health."},{"key":"massage","icon":"hand-heart","title":"Massage Therapy","body":"Licensed massage therapy with a working knowledge of functional anatomy — sports massage, deep tissue, and spa work. Used to restore tissue quality, manage load, and keep you training without interruption. You do not need to be an athlete."},{"key":"consultation","icon":"message-square","title":"Consultations","body":"A single session to audit your training, nutrition, and recovery, then map out what to change first. Ideal if you already have a program or coach and want an expert set of eyes on the whole system."}],"outro":"Scheduling happens directly with me — reach out and we will find a time.","ctaLabel":"Get In Touch","ctaHref":"/contact"}'::jsonb
),
(
  'schedule',
  'Schedule',
  'Schedule page copy and booking destinations.',
  '{"eyebrow":"Book Online","heading":"Schedule An Appointment","intro":"Choose the service that best fits your goals and reserve your session online.","items":[{"key":"coaching","cta":"Book Coaching Session","bookingUrl":"https://taylor154z.setmore.com"},{"key":"massage","cta":"Book Massage","bookingUrl":"https://taylor154z.setmore.com"},{"key":"consultation","cta":"Book Consultation","bookingUrl":"https://taylor154z.setmore.com"}],"questionsHeading":"Questions Before Booking?","questionsBody":"Reach out and I''ll help you choose the right service.","questionsEmail":"loopperiodization@gmail.com"}'::jsonb,
  '{"eyebrow":"Book Online","heading":"Schedule An Appointment","intro":"Choose the service that best fits your goals and reserve your session online.","items":[{"key":"coaching","cta":"Book Coaching Session","bookingUrl":"https://taylor154z.setmore.com"},{"key":"massage","cta":"Book Massage","bookingUrl":"https://taylor154z.setmore.com"},{"key":"consultation","cta":"Book Consultation","bookingUrl":"https://taylor154z.setmore.com"}],"questionsHeading":"Questions Before Booking?","questionsBody":"Reach out and I''ll help you choose the right service.","questionsEmail":"loopperiodization@gmail.com"}'::jsonb
),
(
  'contact',
  'Contact',
  'Contact page headings, channels, and booking copy.',
  '{"heading":"Let''s Talk","intro":"Coaching, massage, or a one-off consultation — send a message or reach me directly and we''ll get something on the calendar.","instagramHeading":"Instagram","instagramBody":"Fastest way to reach me. DM for availability and questions.","instagramUrl":"https://instagram.com","emailHeading":"Email","email":"info@loopperiodization.com","bookingHeading":"Booking","bookingBody":"Coaching, massage, and consultation times are booked online.","bookingCta":"Schedule an appointment"}'::jsonb,
  '{"heading":"Let''s Talk","intro":"Coaching, massage, or a one-off consultation — send a message or reach me directly and we''ll get something on the calendar.","instagramHeading":"Instagram","instagramBody":"Fastest way to reach me. DM for availability and questions.","instagramUrl":"https://instagram.com","emailHeading":"Email","email":"info@loopperiodization.com","bookingHeading":"Booking","bookingBody":"Coaching, massage, and consultation times are booked online.","bookingCta":"Schedule an appointment"}'::jsonb
),
(
  'footer',
  'Footer',
  'Footer description, links, contact details, and legal links.',
  '{"description":"Elite coaching and periodized training programs designed to maximize your performance and help you achieve your fitness goals.","socialLinks":[{"network":"facebook","label":"Facebook","href":""},{"network":"instagram","label":"Instagram","href":""},{"network":"twitter","label":"Twitter","href":""},{"network":"linkedin","label":"LinkedIn","href":""}],"quickLinks":[{"label":"About","href":"/"},{"label":"How I Can Help","href":"/#how-i-help"},{"label":"Schedule","href":"/schedule"},{"label":"Contact","href":"/contact"}],"addressLines":["info@loopperiodization.com"],"copyright":"LoopPeriodization.com. All rights reserved.","attributionLabel":"Strickland Technology","attributionUrl":"https://stricklandtechnology.net","legalLinks":[{"label":"Privacy Policy","href":""},{"label":"Terms of Service","href":""}]}'::jsonb,
  '{"description":"Elite coaching and periodized training programs designed to maximize your performance and help you achieve your fitness goals.","socialLinks":[{"network":"facebook","label":"Facebook","href":""},{"network":"instagram","label":"Instagram","href":""},{"network":"twitter","label":"Twitter","href":""},{"network":"linkedin","label":"LinkedIn","href":""}],"quickLinks":[{"label":"About","href":"/"},{"label":"How I Can Help","href":"/#how-i-help"},{"label":"Schedule","href":"/schedule"},{"label":"Contact","href":"/contact"}],"addressLines":["info@loopperiodization.com"],"copyright":"LoopPeriodization.com. All rights reserved.","attributionLabel":"Strickland Technology","attributionUrl":"https://stricklandtechnology.net","legalLinks":[{"label":"Privacy Policy","href":""},{"label":"Terms of Service","href":""}]}'::jsonb
)
on conflict (key) do update set
  title = excluded.title,
  description = excluded.description;

insert into public.cms_revisions (document_id, version, content, note)
select id, version, published_content, 'Initial site content'
from public.cms_documents
on conflict (document_id, version) do nothing;

alter table public.cms_documents force row level security;
alter table public.cms_revisions force row level security;

commit;

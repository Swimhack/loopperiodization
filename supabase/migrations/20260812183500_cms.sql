-- LoopPeriodization CMS
-- Published content is public. Drafts, revisions, and writes are admin-only.

create table public.cms_admins (
  email text primary key check (email = lower(email)),
  created_at timestamptz not null default now()
);

insert into public.cms_admins (email)
values ('swimhack@gmail.com')
on conflict do nothing;

create or replace function public.is_cms_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.cms_admins
    where email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

revoke all on function public.is_cms_admin() from public;
grant execute on function public.is_cms_admin() to anon, authenticated;

create table public.cms_documents (
  id uuid primary key default gen_random_uuid(),
  key text not null unique check (key ~ '^[a-z][a-z0-9_-]*$'),
  title text not null check (char_length(title) between 1 and 120),
  description text not null default '' check (char_length(description) <= 500),
  published_content jsonb not null default '{}'::jsonb
    check (jsonb_typeof(published_content) = 'object'),
  draft_content jsonb not null default '{}'::jsonb
    check (jsonb_typeof(draft_content) = 'object'),
  version integer not null default 1 check (version > 0),
  published_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);

create table public.cms_revisions (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.cms_documents(id) on delete cascade,
  version integer not null check (version > 0),
  content jsonb not null check (jsonb_typeof(content) = 'object'),
  note text not null default '' check (char_length(note) <= 500),
  created_at timestamptz not null default now(),
  created_by uuid references auth.users(id) on delete set null,
  unique (document_id, version)
);

create index cms_revisions_document_created_idx
  on public.cms_revisions (document_id, created_at desc);

create or replace function public.touch_cms_document()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  new.updated_at = now();
  new.updated_by = auth.uid();
  return new;
end;
$$;

create trigger cms_documents_touch
before update on public.cms_documents
for each row execute function public.touch_cms_document();

create or replace function public.publish_cms_document(
  document_key text,
  revision_note text default ''
)
returns public.cms_documents
language plpgsql
security definer
set search_path = public
as $$
declare
  next_document public.cms_documents;
begin
  if not public.is_cms_admin() then
    raise exception 'CMS administrator access required' using errcode = '42501';
  end if;

  update public.cms_documents
  set
    published_content = draft_content,
    version = version + 1,
    published_at = now()
  where key = document_key
  returning * into next_document;

  if next_document.id is null then
    raise exception 'Unknown CMS document: %', document_key using errcode = 'P0002';
  end if;

  insert into public.cms_revisions (
    document_id,
    version,
    content,
    note,
    created_by
  ) values (
    next_document.id,
    next_document.version,
    next_document.published_content,
    left(coalesce(revision_note, ''), 500),
    auth.uid()
  );

  return next_document;
end;
$$;

create or replace function public.restore_cms_revision(revision_id uuid)
returns public.cms_documents
language plpgsql
security definer
set search_path = public
as $$
declare
  revision public.cms_revisions;
  next_document public.cms_documents;
begin
  if not public.is_cms_admin() then
    raise exception 'CMS administrator access required' using errcode = '42501';
  end if;

  select * into revision
  from public.cms_revisions
  where id = revision_id;

  if revision.id is null then
    raise exception 'Unknown CMS revision' using errcode = 'P0002';
  end if;

  update public.cms_documents
  set draft_content = revision.content
  where id = revision.document_id
  returning * into next_document;

  return next_document;
end;
$$;

revoke all on function public.publish_cms_document(text, text) from public;
revoke all on function public.restore_cms_revision(uuid) from public;
grant execute on function public.publish_cms_document(text, text) to authenticated;
grant execute on function public.restore_cms_revision(uuid) to authenticated;

alter table public.cms_admins enable row level security;
alter table public.cms_documents enable row level security;
alter table public.cms_revisions enable row level security;

create policy "Admins can read their CMS access"
  on public.cms_admins for select to authenticated
  using (public.is_cms_admin());

create policy "Published CMS documents are public"
  on public.cms_documents for select to anon
  using (true);

create policy "Admins can read CMS documents including drafts"
  on public.cms_documents for select to authenticated
  using (public.is_cms_admin());

create policy "Admins can update CMS drafts"
  on public.cms_documents for update to authenticated
  using (public.is_cms_admin())
  with check (public.is_cms_admin());

create policy "Admins can read CMS revisions"
  on public.cms_revisions for select to authenticated
  using (public.is_cms_admin());

grant select on public.cms_documents to anon;
grant select, update on public.cms_documents to authenticated;
grant select on public.cms_revisions to authenticated;
grant select on public.cms_admins to authenticated;

-- Public media bucket. Upload/delete is admin-only.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'cms-media',
  'cms-media',
  true,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "CMS media is public"
  on storage.objects for select
  to public
  using (bucket_id = 'cms-media');

create policy "Admins can upload CMS media"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'cms-media' and public.is_cms_admin());

create policy "Admins can update CMS media"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'cms-media' and public.is_cms_admin())
  with check (bucket_id = 'cms-media' and public.is_cms_admin());

create policy "Admins can delete CMS media"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'cms-media' and public.is_cms_admin());

-- Seed inserts are generated below from src/content/default-content.ts.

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
  '{"eyebrow":"Book Online","heading":"Schedule An Appointment","intro":"Choose the service that best fits your goals and reserve your session online.","items":[{"key":"coaching","icon":"dumbbell","title":"Coaching","body":"Individualized training and nutrition programming built on kinesiology and applied anatomy — periodized for your sport, your schedule, and your recovery capacity. Strength, hypertrophy, conditioning, weight class management, or general health.","cta":"Book Coaching Session","bookingUrl":"https://taylor154z.setmore.com"},{"key":"massage","icon":"hand-heart","title":"Massage Therapy","body":"Licensed massage therapy with a working knowledge of functional anatomy — sports massage, deep tissue, and spa work. Used to restore tissue quality, manage load, and keep you training without interruption. You do not need to be an athlete.","cta":"Book Massage","bookingUrl":"https://taylor154z.setmore.com"},{"key":"consultation","icon":"message-square","title":"Consultations","body":"A single session to audit your training, nutrition, and recovery, then map out what to change first. Ideal if you already have a program or coach and want an expert set of eyes on the whole system.","cta":"Book Consultation","bookingUrl":"https://taylor154z.setmore.com"}],"questionsHeading":"Questions Before Booking?","questionsBody":"Reach out and I''ll help you choose the right service.","questionsEmail":"loopperiodization@gmail.com"}'::jsonb,
  '{"eyebrow":"Book Online","heading":"Schedule An Appointment","intro":"Choose the service that best fits your goals and reserve your session online.","items":[{"key":"coaching","icon":"dumbbell","title":"Coaching","body":"Individualized training and nutrition programming built on kinesiology and applied anatomy — periodized for your sport, your schedule, and your recovery capacity. Strength, hypertrophy, conditioning, weight class management, or general health.","cta":"Book Coaching Session","bookingUrl":"https://taylor154z.setmore.com"},{"key":"massage","icon":"hand-heart","title":"Massage Therapy","body":"Licensed massage therapy with a working knowledge of functional anatomy — sports massage, deep tissue, and spa work. Used to restore tissue quality, manage load, and keep you training without interruption. You do not need to be an athlete.","cta":"Book Massage","bookingUrl":"https://taylor154z.setmore.com"},{"key":"consultation","icon":"message-square","title":"Consultations","body":"A single session to audit your training, nutrition, and recovery, then map out what to change first. Ideal if you already have a program or coach and want an expert set of eyes on the whole system.","cta":"Book Consultation","bookingUrl":"https://taylor154z.setmore.com"}],"questionsHeading":"Questions Before Booking?","questionsBody":"Reach out and I''ll help you choose the right service.","questionsEmail":"loopperiodization@gmail.com"}'::jsonb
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
  '{"description":"Elite coaching and periodized training programs designed to maximize your performance and help you achieve your fitness goals.","socialLinks":[{"network":"facebook","label":"Facebook","href":""},{"network":"instagram","label":"Instagram","href":""},{"network":"twitter","label":"Twitter","href":""},{"network":"linkedin","label":"LinkedIn","href":""}],"quickLinks":[{"label":"About","href":"/"},{"label":"How I Can Help","href":"/#how-i-help"},{"label":"Schedule","href":"/schedule"},{"label":"Contact","href":"/contact"}],"addressLines":["123 Fitness Avenue","Strength City, SC 10001","info@loopperiodization.com","(123) 456-7890"],"copyright":"LoopPeriodization.com. All rights reserved.","legalLinks":[{"label":"Privacy Policy","href":""},{"label":"Terms of Service","href":""}]}'::jsonb,
  '{"description":"Elite coaching and periodized training programs designed to maximize your performance and help you achieve your fitness goals.","socialLinks":[{"network":"facebook","label":"Facebook","href":""},{"network":"instagram","label":"Instagram","href":""},{"network":"twitter","label":"Twitter","href":""},{"network":"linkedin","label":"LinkedIn","href":""}],"quickLinks":[{"label":"About","href":"/"},{"label":"How I Can Help","href":"/#how-i-help"},{"label":"Schedule","href":"/schedule"},{"label":"Contact","href":"/contact"}],"addressLines":["123 Fitness Avenue","Strength City, SC 10001","info@loopperiodization.com","(123) 456-7890"],"copyright":"LoopPeriodization.com. All rights reserved.","legalLinks":[{"label":"Privacy Policy","href":""},{"label":"Terms of Service","href":""}]}'::jsonb
)
on conflict (key) do update set
  title = excluded.title,
  description = excluded.description;

insert into public.cms_revisions (document_id, version, content, note)
select id, version, published_content, 'Initial site content'
from public.cms_documents
on conflict (document_id, version) do nothing;

export type CmsDocumentKey =
  | 'site'
  | 'about'
  | 'mission'
  | 'values'
  | 'services'
  | 'schedule'
  | 'contact'
  | 'footer';

export type CmsValue = string | number | boolean | null | CmsValue[] | { [key: string]: CmsValue };
export type CmsDocumentContent = Record<string, CmsValue>;

export interface CmsDocumentDefinition {
  key: CmsDocumentKey;
  title: string;
  description: string;
  content: CmsDocumentContent;
}

export const DEFAULT_DOCUMENTS: CmsDocumentDefinition[] = [
  {
    key: 'site',
    title: 'Site settings',
    description: 'Brand, navigation, and shared contact details.',
    content: {
      brandName: 'LoopPeriodization',
      logoUrl: '/lovable-uploads/6fcd8360-bc4f-4a24-9769-f7a20cfbe984.png',
      navigation: [
        { label: 'About', href: '/' },
        { label: 'Schedule', href: '/schedule' },
        { label: 'Contact', href: '/contact' },
      ],
      email: 'info@loopperiodization.com',
      bookingEmail: 'loopperiodization@gmail.com',
      instagramUrl: 'https://instagram.com',
    },
  },
  {
    key: 'about',
    title: 'About',
    description: 'Homepage introduction and coach biography.',
    content: {
      eyebrow: 'About',
      heading: 'Performance & Recovery',
      headingAccent: 'Every Body',
      imageUrl: '/lovable-uploads/coach-taylor.jpg',
      imageAlt: 'Coach Taylor Gohn',
      paragraphs: [
        "I believe performance is for everyone — not just elite athletes, and not just one sport. Whether you're a powerlifter, strongman, martial artist, runner, or someone trying to feel better in daily life, the same principles apply: move well, recover well, and build consistency over time.",
        "As a performance specialist, licensed massage therapist, and kinesiology practitioner with formal training in anatomy and nutrition, I work across the full picture: programming, fueling, recovery, and hands-on tissue work. Coaching builds your capacity. Nutrition and massage protect it. My massage background includes sports, deep tissue, and spa work — so you don't need to be an athlete to book a session.",
        "My own background comes from international and world-level competition in wrestling, strongman, and stone lifting, plus years of training alongside Olympic-level coaches. As a coach, I've worked with professional and elite athletes across ten different sports, and I've held multiple world records and world titles across strongman, wrestling, stone lifting, and powerlifting. That range — across disciplines and levels — is what shapes how I read an athlete and adapt a plan.",
      ],
    },
  },
  {
    key: 'mission',
    title: 'Mission',
    description: 'Mission statement and supporting principles.',
    content: {
      heading: 'My Mission',
      statement: 'To help athletes of every level build lasting strength, resilience, and confidence through coaching, recovery, and education that meets them where they are and pushes them toward what they’re capable of.',
      cards: [
        { icon: 'target', title: 'Purpose-Driven Training', body: 'Every program is built with intent — no guesswork, just progress toward your goals.' },
        { icon: 'heart', title: 'Longevity First', body: 'Train hard, recover smarter. My approach prioritizes staying healthy and competitive long-term.' },
        { icon: 'trophy', title: 'Championship Standards', body: 'From beginners to world-class competitors, I coach with the same attention to detail and commitment to excellence.' },
        { icon: 'users', title: 'Built Around You', body: 'Your goals, your schedule, your body. Coaching and recovery are tailored to the individual, not a template.' },
      ],
      imageUrl: '/lovable-uploads/wrestling-coaching.jpg',
      imageAlt: 'Coach Taylor Gohn in the corner with a wrestler at a tournament',
    },
  },
  {
    key: 'values',
    title: 'Values',
    description: 'The five values displayed on the homepage.',
    content: {
      heading: 'My Values',
      intro: 'These five values operate the same way a training program does — each one builds on the one before it. Skip a step and the whole structure gets shaky. This is the loop.',
      items: [
        { icon: 'scale', title: 'Equanimity', description: 'The foundation. Stay steady through the highs and lows. Without a level head, nothing else can be built on top.' },
        { icon: 'eye', title: 'Discernment', description: 'Clear judgment about what your body and mind actually need. You can only see the situation honestly once you are calm enough to look at it.' },
        { icon: 'trophy', title: 'Excellence', description: 'A high standard for the work itself. Excellence is only real when it comes from steady composure and sound judgment, not ego or force.' },
        { icon: 'handshake', title: 'Fairness', description: 'Honest treatment of yourself and the people you work with. Fairness depends on a calm mind, clear judgment, and a real standard to measure against.' },
        { icon: 'heart', title: 'Gratitude', description: 'The result of the four before it. When you train with composure, judgment, excellence, and fairness, gratitude follows naturally — and it is the key ingredient to lasting success.' },
      ],
      imageUrl: '/lovable-uploads/about-image.jpg',
      imageAlt: 'Coach Taylor Gohn working with a professional bodybuilder in the gym',
    },
  },
  {
    key: 'services',
    title: 'Services',
    description: 'Homepage service cards and call to action.',
    content: {
      eyebrow: 'How I Can Help',
      heading: 'Three Ways To Work Together',
      intro: 'Training, nutrition, recovery, and hands-on tissue work are not separate services to me — they are one system. Most people use some combination of the three below.',
      items: [
        { key: 'coaching', icon: 'dumbbell', title: 'Coaching', body: 'Individualized training and nutrition programming built on kinesiology and applied anatomy — periodized for your sport, your schedule, and your recovery capacity. Strength, hypertrophy, conditioning, weight class management, or general health.' },
        { key: 'massage', icon: 'hand-heart', title: 'Massage Therapy', body: 'Licensed massage therapy with a working knowledge of functional anatomy — sports massage, deep tissue, and spa work. Used to restore tissue quality, manage load, and keep you training without interruption. You do not need to be an athlete.' },
        { key: 'consultation', icon: 'message-square', title: 'Consultations', body: 'A single session to audit your training, nutrition, and recovery, then map out what to change first. Ideal if you already have a program or coach and want an expert set of eyes on the whole system.' },
      ],
      outro: 'Scheduling happens directly with me — reach out and we will find a time.',
      ctaLabel: 'Get In Touch',
      ctaHref: '/contact',
    },
  },
  {
    key: 'schedule',
    title: 'Schedule',
    description: 'Schedule page copy and booking destinations.',
    content: {
      eyebrow: 'Book Online',
      heading: 'Schedule An Appointment',
      intro: 'Choose the service that best fits your goals and reserve your session online.',
      items: [
        { key: 'coaching', icon: 'dumbbell', title: 'Coaching', body: 'Individualized training and nutrition programming built on kinesiology and applied anatomy — periodized for your sport, your schedule, and your recovery capacity. Strength, hypertrophy, conditioning, weight class management, or general health.', cta: 'Book Coaching Session', bookingUrl: 'https://taylor154z.setmore.com' },
        { key: 'massage', icon: 'hand-heart', title: 'Massage Therapy', body: 'Licensed massage therapy with a working knowledge of functional anatomy — sports massage, deep tissue, and spa work. Used to restore tissue quality, manage load, and keep you training without interruption. You do not need to be an athlete.', cta: 'Book Massage', bookingUrl: 'https://taylor154z.setmore.com' },
        { key: 'consultation', icon: 'message-square', title: 'Consultations', body: 'A single session to audit your training, nutrition, and recovery, then map out what to change first. Ideal if you already have a program or coach and want an expert set of eyes on the whole system.', cta: 'Book Consultation', bookingUrl: 'https://taylor154z.setmore.com' },
      ],
      questionsHeading: 'Questions Before Booking?',
      questionsBody: "Reach out and I'll help you choose the right service.",
      questionsEmail: 'loopperiodization@gmail.com',
    },
  },
  {
    key: 'contact',
    title: 'Contact',
    description: 'Contact page headings, channels, and booking copy.',
    content: {
      heading: "Let's Talk",
      intro: "Coaching, massage, or a one-off consultation — send a message or reach me directly and we'll get something on the calendar.",
      instagramHeading: 'Instagram',
      instagramBody: 'Fastest way to reach me. DM for availability and questions.',
      instagramUrl: 'https://instagram.com',
      emailHeading: 'Email',
      email: 'info@loopperiodization.com',
      bookingHeading: 'Booking',
      bookingBody: 'Coaching, massage, and consultation times are booked online.',
      bookingCta: 'Schedule an appointment',
    },
  },
  {
    key: 'footer',
    title: 'Footer',
    description: 'Footer description, links, contact details, and legal links.',
    content: {
      description: 'Elite coaching and periodized training programs designed to maximize your performance and help you achieve your fitness goals.',
      socialLinks: [
        { network: 'facebook', label: 'Facebook', href: '' },
        { network: 'instagram', label: 'Instagram', href: '' },
        { network: 'twitter', label: 'Twitter', href: '' },
        { network: 'linkedin', label: 'LinkedIn', href: '' },
      ],
      quickLinks: [
        { label: 'About', href: '/' },
        { label: 'How I Can Help', href: '/#how-i-help' },
        { label: 'Schedule', href: '/schedule' },
        { label: 'Contact', href: '/contact' },
      ],
      addressLines: ['123 Fitness Avenue', 'Strength City, SC 10001', 'info@loopperiodization.com', '(123) 456-7890'],
      copyright: 'LoopPeriodization.com. All rights reserved.',
      legalLinks: [
        { label: 'Privacy Policy', href: '' },
        { label: 'Terms of Service', href: '' },
      ],
    },
  },
];

export const DEFAULT_CONTENT = Object.fromEntries(
  DEFAULT_DOCUMENTS.map(({ key, content }) => [key, content]),
) as Record<CmsDocumentKey, CmsDocumentContent>;

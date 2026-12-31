import { ComponentNode } from '../core/models';
import type { Template } from './templates';

const n = (type: string, props: Record<string, unknown>): ComponentNode => ({ id: '', type, props });

const nav = (brand: string, links: string, background: string, color = '#ffffff') => n('navbar', { brand, links, background, color });
const hero = (p: Record<string, unknown>) => n('hero', { align: 'left', color: '#ffffff', buttonLink: '#', ...p });
const features = (title: string, items: string[], background = '#ffffff', color = '#111827', columns = 3) =>
  n('features', { title, items: items.join('\n'), columns, background, color });
const pricing = (title: string, items: string[], highlight: number, buttonLabel: string) =>
  n('pricing', { title, items: items.join('\n'), highlight, buttonLabel, buttonLink: '#', background: '#f8fafc', color: '#111827' });
const testimonials = (items: string[], background = '#ffffff') =>
  n('testimonials', { title: 'What people say', items: items.join('\n'), background, color: '#111827' });
const faq = (items: string[]) => n('faq', { title: 'Questions, answered', items: items.join('\n'), background: '#ffffff', color: '#111827' });
const gallery = (title: string, images: string[], columns = 3) =>
  n('gallery', { title, images: images.join('\n'), columns, radius: 12, background: '#ffffff', color: '#111827' });
const contact = (p: Record<string, unknown>) =>
  n('contact', { title: 'Get in touch', buttonLabel: 'Email us', background: '#f8fafc', color: '#111827', ...p });
const footer = (brand: string, background: string) =>
  n('footer', { brand, text: `\u00a9 ${new Date().getFullYear()} ${brand}. All rights reserved.`, links: 'Home | #\nContact | #', background, color: '#e5e7eb' });

const img = (w: number, h: number, hex: string, text: string) => `https://placehold.co/${w}x${h}/${hex}/ffffff?text=${encodeURIComponent(text)}`;

export const BUSINESS_TEMPLATES: Template[] = [
  {
    id: 'restaurant',
    name: 'Restaurant',
    description: 'Hero, menu highlights, gallery, reviews and a contact block.',
    category: 'Business',
    emoji: '\ud83c\udf7d\ufe0f',
    gradient: 'linear-gradient(135deg,#b91c1c,#f59e0b)',
    theme: { primary: '#b91c1c', background: '#fffaf5', text: '#2b1308', font: 'serif' },
    collections: [{ name: 'reservations', fields: [{ name: 'name', type: 'text' }, { name: 'guests', type: 'number' }, { name: 'date', type: 'date' }] }],
    pages: [
      {
        name: 'Home',
        path: 'home',
        content: [
          nav('Casa Rosso', 'Menu | #\nGallery | #\nVisit | #', '#2b1308'),
          hero({
            heading: 'Authentic flavours, made fresh every day',
            subheading: 'Wood-fired pizza, handmade pasta and a menu that follows the seasons.',
            buttonLabel: 'Book a table',
            background: '#7f1d1d',
            background2: '#b45309',
            image: img(520, 360, 'b91c1c', 'Signature dish'),
          }),
          features('From our kitchen', [
            '\ud83c\udf55 | Wood-fired pizza | Crisp, blistered crust with San Marzano tomatoes.',
            '\ud83c\udf5d | Fresh pasta | Rolled by hand every morning.',
            '\ud83c\udf70 | Desserts | Tiramisu and panna cotta made in-house.',
          ], '#fffaf5', '#2b1308'),
          gallery('A taste of the place', [img(400, 300, '9a3412', 'Dining room'), img(400, 300, 'b45309', 'Pizza'), img(400, 300, '7f1d1d', 'Pasta')]),
          testimonials([
            'Best pizza in town, hands down. | Maria S. | Regular',
            'Warm service and a gorgeous patio. | Tom H. | Food blogger',
            'We celebrate every birthday here. | The Patel family | Guests',
          ], '#fffaf5'),
          contact({ title: 'Visit us', text: 'Open daily 12:00 \u2013 23:00. Walk-ins welcome.', email: 'hello@casarosso.example', phone: '+1 555 0100', address: '12 Olive Street', buttonLabel: 'Email us' }),
          footer('Casa Rosso', '#2b1308'),
        ],
      },
    ],
  },
  {
    id: 'gym',
    name: 'Gym & fitness',
    description: 'Bold hero, class highlights, membership pricing and FAQ.',
    category: 'Business',
    emoji: '\ud83c\udfcb\ufe0f',
    gradient: 'linear-gradient(135deg,#0f172a,#f97316)',
    theme: { primary: '#f97316', background: '#ffffff', text: '#0f172a', font: 'default' },
    collections: [{ name: 'trial_requests', fields: [{ name: 'name', type: 'text' }, { name: 'email', type: 'text' }, { name: 'goal', type: 'text' }] }],
    pages: [
      {
        name: 'Home',
        path: 'home',
        content: [
          nav('IronWorks', 'Classes | #\nPricing | #\nJoin | #', '#0f172a'),
          hero({
            heading: 'Stronger every single week',
            subheading: 'Coached classes, open gym and a community that keeps you showing up.',
            buttonLabel: 'Start free trial',
            background: '#0f172a',
            background2: '#c2410c',
            image: img(520, 360, '334155', 'Train hard'),
          }),
          features('Classes for every level', [
            '\ud83d\udcaa | Strength | Barbell fundamentals with a coach.',
            '\ud83d\udd25 | HIIT | 40 minutes, maximum effort.',
            '\ud83e\uddd8 | Mobility | Recover, stretch and move better.',
          ]),
          pricing('Membership', [
            'Basic | $29/mo | Open gym; Locker room',
            'Plus | $49/mo | Open gym; Unlimited classes; Free towel service',
            'Pro | $79/mo | Everything in Plus; Personal training session; Nutrition plan',
          ], 2, 'Join now'),
          testimonials([
            'Lost 8 kg and gained a second family. | Dana R. | Member since 2022',
            'The coaches actually care. | Luis M. | Member since 2023',
          ]),
          faq(['Do I need experience? | No. Every class has beginner options.', 'Can I freeze my membership? | Yes, for up to 3 months per year.']),
          n('form', { title: 'Claim your free trial', collection: 'trial_requests', buttonLabel: 'Request trial' }),
          footer('IronWorks', '#0f172a'),
        ],
      },
    ],
  },
  {
    id: 'salon',
    name: 'Salon & spa',
    description: 'Soft, elegant site with services, gallery and bookings.',
    category: 'Business',
    emoji: '\ud83d\udc87',
    gradient: 'linear-gradient(135deg,#f472b6,#a78bfa)',
    theme: { primary: '#db2777', background: '#fff7fb', text: '#3b0a26', font: 'serif' },
    collections: [{ name: 'bookings', fields: [{ name: 'name', type: 'text' }, { name: 'service', type: 'text' }, { name: 'date', type: 'date' }] }],
    pages: [
      {
        name: 'Home',
        path: 'home',
        content: [
          nav('Bloom Studio', 'Services | #\nGallery | #\nBook | #', '#3b0a26'),
          hero({
            heading: 'Feel renewed, leave radiant',
            subheading: 'Hair, nails and skincare by a team that loves what they do.',
            buttonLabel: 'Book a visit',
            background: '#be185d',
            background2: '#7c3aed',
            align: 'center',
          }),
          features('Our services', [
            '\u2702\ufe0f | Hair | Cuts, colour and styling.',
            '\ud83d\udc85 | Nails | Manicures and gel finishes.',
            '\ud83e\uddd6 | Skincare | Facials tailored to your skin.',
          ], '#fff7fb', '#3b0a26'),
          gallery('Recent work', [img(400, 400, 'db2777', 'Colour'), img(400, 400, 'a78bfa', 'Styling'), img(400, 400, 'f472b6', 'Nails'), img(400, 400, '7c3aed', 'Spa')], 4),
          testimonials(['I never want to go anywhere else. | Chloe | Client', 'Calm, clean and beautiful results. | Priya | Client'], '#fff7fb'),
          n('form', { title: 'Book an appointment', collection: 'bookings', buttonLabel: 'Request booking' }),
          footer('Bloom Studio', '#3b0a26'),
        ],
      },
    ],
  },
  {
    id: 'photographer',
    name: 'Photographer',
    description: 'A gallery-first portfolio with an about section and inquiries.',
    category: 'Business',
    emoji: '\ud83d\udcf7',
    gradient: 'linear-gradient(135deg,#111827,#6b7280)',
    theme: { primary: '#111827', background: '#fafafa', text: '#111827', font: 'mono' },
    collections: [{ name: 'inquiries', fields: [{ name: 'name', type: 'text' }, { name: 'email', type: 'text' }, { name: 'details', type: 'text' }] }],
    pages: [
      {
        name: 'Home',
        path: 'home',
        content: [
          nav('Mira Lens', 'Work | #\nAbout | #\nHire me | #', '#111827'),
          hero({
            heading: 'Moments, honestly framed',
            subheading: 'Weddings, portraits and travel stories shot on film and digital.',
            buttonLabel: 'View portfolio',
            background: '#111827',
            background2: '#4b5563',
            align: 'center',
          }),
          gallery('Selected work', [
            img(500, 340, '374151', 'Wedding'), img(500, 340, '4b5563', 'Portrait'), img(500, 340, '6b7280', 'Travel'),
            img(500, 340, '1f2937', 'Street'), img(500, 340, '9ca3af', 'Studio'), img(500, 340, '111827', 'Nature'),
          ]),
          features('How I work', [
            '\ud83d\udcac | Chat | We talk about your story and style.',
            '\ud83d\udcf8 | Shoot | Relaxed, natural direction on the day.',
            '\ud83d\udce6 | Deliver | Edited gallery within two weeks.',
          ], '#fafafa'),
          n('form', { title: 'Tell me about your shoot', collection: 'inquiries', buttonLabel: 'Send inquiry' }),
          footer('Mira Lens', '#111827'),
        ],
      },
    ],
  },
  {
    id: 'agency',
    name: 'Agency / startup',
    description: 'A SaaS-style landing page with features, pricing and FAQ.',
    category: 'Business',
    emoji: '\ud83d\ude80',
    gradient: 'linear-gradient(135deg,#4f46e5,#06b6d4)',
    theme: { primary: '#4f46e5', background: '#ffffff', text: '#0f172a', font: 'rounded' },
    collections: [{ name: 'leads', fields: [{ name: 'name', type: 'text' }, { name: 'email', type: 'text' }, { name: 'message', type: 'text' }] }],
    pages: [
      {
        name: 'Home',
        path: 'home',
        content: [
          nav('Launchly', 'Features | #\nPricing | #\nFAQ | #', '#0f172a'),
          hero({
            heading: 'Ship your idea faster than ever',
            subheading: 'Everything your team needs to plan, build and launch \u2014 in one place.',
            buttonLabel: 'Get started',
            background: '#4f46e5',
            background2: '#06b6d4',
            image: img(520, 360, '312e81', 'Product preview'),
          }),
          features('Why teams love us', [
            '\u26a1 | Fast | Go from idea to live in days.',
            '\ud83d\udd12 | Secure | Built with best-practice security.',
            '\ud83d\udcc8 | Insightful | See what is working at a glance.',
          ]),
          pricing('Simple pricing', ['Starter | $0 | 1 project; Community support', 'Team | $19/mo | Unlimited projects; Priority support; Analytics', 'Scale | $99/mo | Everything in Team; SSO; Dedicated manager'], 2, 'Choose plan'),
          testimonials(['We launched in a week instead of a quarter. | Jordan K. | CTO, Nimbus', 'The cleanest tool our team has adopted. | Aiko T. | Product lead']),
          faq(['Is there a free plan? | Yes, the Starter plan is free forever.', 'Can I cancel anytime? | Yes, no contracts.']),
          contact({ title: 'Talk to us', text: 'Tell us about your project and we will reply within a day.', email: 'hello@launchly.example', buttonLabel: 'Email us' }),
          footer('Launchly', '#0f172a'),
        ],
      },
    ],
  },
  {
    id: 'event',
    name: 'Event page',
    description: 'Promote a conference or party with agenda, FAQ and RSVP.',
    category: 'Business',
    emoji: '\ud83c\udf89',
    gradient: 'linear-gradient(135deg,#7c3aed,#ec4899)',
    theme: { primary: '#7c3aed', background: '#faf5ff', text: '#2e1065', font: 'rounded' },
    collections: [{ name: 'rsvps', fields: [{ name: 'name', type: 'text' }, { name: 'email', type: 'text' }, { name: 'guests', type: 'number' }] }],
    pages: [
      {
        name: 'Home',
        path: 'home',
        content: [
          nav('Spark Summit', 'Agenda | #\nRSVP | #', '#2e1065'),
          hero({
            heading: 'Spark Summit 2026',
            subheading: 'One day of talks, workshops and good people. Seats are limited.',
            buttonLabel: 'Reserve your seat',
            background: '#6d28d9',
            background2: '#db2777',
            align: 'center',
          }),
          features('The agenda', [
            '\ud83d\udd59 | 10:00 Keynote | Opening talk on building in public.',
            '\ud83e\udde0 | 12:00 Workshops | Hands-on sessions in small groups.',
            '\ud83c\udf7b | 18:00 Social | Drinks and demos.',
          ], '#faf5ff', '#2e1065'),
          faq(['Where is it? | At the Riverside Hall, 5 River Road.', 'Is food included? | Lunch and snacks are included.']),
          n('form', { title: 'RSVP', collection: 'rsvps', buttonLabel: 'Count me in' }),
          footer('Spark Summit', '#2e1065'),
        ],
      },
    ],
  },
  {
    id: 'course',
    name: 'Online course',
    description: 'Sell a course: promise, curriculum, pricing, reviews and sign-up.',
    category: 'Business',
    emoji: '\ud83c\udf93',
    gradient: 'linear-gradient(135deg,#0ea5e9,#6366f1)',
    theme: { primary: '#4f46e5', background: '#f8fafc', text: '#0f172a', font: 'modern' },
    collections: [{ name: 'signups', fields: [{ name: 'name', type: 'text' }, { name: 'email', type: 'text' }, { name: 'level', type: 'text' }] }],
    pages: [
      {
        name: 'Home',
        path: 'home',
        content: [
          nav('LearnLoop', 'Curriculum | #\nPricing | #\nEnrol | #', '#0f172a'),
          hero({
            heading: 'Learn web development in 8 weeks',
            subheading: 'Live mentors, real projects and a portfolio you can show employers.',
            buttonLabel: 'Enrol now',
            background: '#4f46e5',
            background2: '#0ea5e9',
          }),
          features('What you will learn', [
            '\ud83e\udde9 | HTML & CSS | Build responsive pages from scratch.',
            '\u2699\ufe0f | JavaScript | Logic, APIs and real interactivity.',
            '\ud83d\ude80 | Ship it | Deploy and share your own projects.',
          ]),
          pricing('Choose your plan', ['Self-paced | $49 | Video lessons, Community access', 'Mentored | $149 | Everything in Self-paced, Weekly live reviews, Career coaching', 'Team | $399 | Up to 5 seats, Custom projects'], 2, 'Enrol'),
          testimonials(['I landed my first internship after week 7. | Aanya | Student', 'Clear, practical and fun. | Rohan | Designer']),
          n('form', { title: 'Join the next cohort', collection: 'signups', buttonLabel: 'Reserve my seat' }),
          footer('LearnLoop', '#0f172a'),
        ],
      },
    ],
  },
  {
    id: 'realestate',
    name: 'Real estate',
    description: 'Showcase listings with a gallery, highlights and enquiry form.',
    category: 'Business',
    emoji: '\ud83c\udfe0',
    gradient: 'linear-gradient(135deg,#0f766e,#14b8a6)',
    theme: { primary: '#0f766e', background: '#f8fafc', text: '#0f172a', font: 'modern' },
    collections: [{ name: 'enquiries', fields: [{ name: 'name', type: 'text' }, { name: 'phone', type: 'text' }, { name: 'message', type: 'text' }] }],
    pages: [
      {
        name: 'Home',
        path: 'home',
        content: [
          nav('Haven Homes', 'Listings | #\nAbout | #\nContact | #', '#134e4a'),
          hero({
            heading: 'Find a home you will love',
            subheading: 'Hand-picked apartments and houses, with honest advice from local agents.',
            buttonLabel: 'View listings',
            background: '#0f766e',
            background2: '#134e4a',
            image: img(640, 420, '0f766e', 'Dream home'),
          }),
          gallery('Featured listings', [img(480, 320, '14b8a6', '2BHK Apartment'), img(480, 320, '0d9488', 'Garden Villa'), img(480, 320, '115e59', 'City Studio')]),
          features('Why choose us', [
            '\ud83d\udd0e | Verified listings | Every property is checked in person.',
            '\ud83e\udd1d | Local experts | Agents who know the neighbourhood.',
            '\ud83d\udcdd | Simple paperwork | We handle the boring parts.',
          ], '#f0fdfa'),
          n('form', { title: 'Book a viewing', collection: 'enquiries', buttonLabel: 'Send enquiry' }),
          contact({ email: 'hello@havenhomes.example', phone: '+1 555 0100', address: '12 Park Lane' }),
          footer('Haven Homes', '#134e4a'),
        ],
      },
    ],
  },
];

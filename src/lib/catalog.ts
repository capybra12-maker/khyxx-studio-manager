import type { AddonKey, EventType, ServiceType, StudioSettings } from '../types';

export interface EventCatalogItem {
  id: EventType;
  label: string;
  shortLabel: string;
  tagline: string;
  badgeColor: string;
  accentBg: string;
  frontNameLabel: string;
  frontNamePlaceholder: string;
  dateLabel: string;
  themeLabel: string;
  availableServices: ServiceType[];
  inclusions: string[];
  addons: AddonKey[];
}

export interface ServiceCatalogItem {
  id: ServiceType;
  label: string;
  shortLabel: string;
  description: string;
}

export interface AddonCatalogItem {
  id: AddonKey;
  label: string;
  weddingLabel?: string;
}

export const SERVICE_CATALOG: Record<ServiceType, ServiceCatalogItem> = {
  template: {
    id: 'template',
    label: 'Printable (Ready-to-Print)',
    shortLabel: 'Template',
    description: 'High-resolution digital file ready for printing or sharing',
  },
  website: {
    id: 'website',
    label: 'Digital Website Invitation',
    shortLabel: 'Website',
    description: 'Interactive mobile-friendly invitation website link',
  },
  web_print: {
    id: 'web_print',
    label: 'Web + Print Combo',
    shortLabel: 'Web/Print',
    description: 'Both digital website invitation and printable files',
  },
  save_the_date: {
    id: 'save_the_date',
    label: 'Digital Website Save the Date',
    shortLabel: 'Save the Date',
    description: 'Simple teaser website to announce your celebration date',
  },
};

export const ADDON_CATALOG: Record<AddonKey, AddonCatalogItem> = {
  music: { id: 'music', label: 'Background Music (YouTube link)' },
  rsvp_form: { id: 'rsvp_form', label: 'RSVP Form' },
  map_links: { id: 'map_links', label: 'Google Map Links' },
  venue_illustration: { id: 'venue_illustration', label: 'Enhanced Venue Illustration' },
  elegant_attire: { id: 'elegant_attire', label: 'Elegant Attire Guide' },
  love_story: { id: 'love_story', label: 'Love Story Section' },
  timeline: { id: 'timeline', label: 'Timeline of the Program' },
  countdown: { id: 'countdown', label: 'Countdown Timer' },
  video: { id: 'video', label: 'Video Feature', weddingLabel: 'Prenup Video' },
  album: { id: 'album', label: 'Gallery / Photo Album', weddingLabel: 'Prenup Album' },
  faqs: { id: 'faqs', label: 'FAQs Section' },
};

export const EVENT_CATALOG: Record<EventType, EventCatalogItem> = {
  wedding: {
    id: 'wedding',
    label: 'Wedding Invitation',
    shortLabel: 'Wedding',
    tagline: 'Couple details, venues, entourage & motif',
    badgeColor: 'bg-[#f4e8f6] text-[#6a3f72] border-[#e5d2e9]',
    accentBg: 'from-[#f6eff8] to-[#fdf9f6]',
    frontNameLabel: 'Bride & groom / Front names',
    frontNamePlaceholder: 'e.g. Elijah & Sophia',
    dateLabel: 'Wedding date',
    themeLabel: 'Wedding theme',
    availableServices: ['template', 'website', 'web_print'],
    inclusions: [
      'Cover Page',
      'Front Invitation',
      'Entourage List',
      'Location Guide',
      'Basic Attire Guide',
      'Gifts & RSVP Notes',
    ],
    addons: [
      'music',
      'rsvp_form',
      'map_links',
      'venue_illustration',
      'elegant_attire',
      'love_story',
      'countdown',
      'video',
      'album',
      'faqs',
    ],
  },
  debut: {
    id: 'debut',
    label: 'Debut Invitation',
    shortLabel: 'Debut',
    tagline: '18 Roses, Candles, Treasures, Dances & Cotillion',
    badgeColor: 'bg-[#ebe8fa] text-[#4c4287] border-[#d8d2f4]',
    accentBg: 'from-[#f0edfb] to-[#fdf9f6]',
    frontNameLabel: 'Debutant front name',
    frontNamePlaceholder: 'e.g. Chloe at 18',
    dateLabel: 'Debut date',
    themeLabel: 'Debut theme',
    availableServices: ['template', 'website', 'web_print'],
    inclusions: [
      'Cover Page',
      'Front Invitation',
      'Participants of the Program',
      'Location Guide',
      'Basic Attire Guide',
      'Gifts & RSVP Notes',
    ],
    addons: [
      'music',
      'rsvp_form',
      'map_links',
      'venue_illustration',
      'elegant_attire',
      'timeline',
      'countdown',
      'video',
      'album',
      'faqs',
    ],
  },
  birthday_7th: {
    id: 'birthday_7th',
    label: '7th Birthday Invitation',
    shortLabel: '7th Bday',
    tagline: '7 Gifts, Chocolates, Toys, Wishes & Dances',
    badgeColor: 'bg-[#fdf5dc] text-[#7a5d0c] border-[#f2e2ac]',
    accentBg: 'from-[#fef9e8] to-[#fdf9f6]',
    frontNameLabel: 'Celebrant front name',
    frontNamePlaceholder: "e.g. Mika's 7th",
    dateLabel: 'Birthday date',
    themeLabel: 'Birthday theme',
    availableServices: ['template', 'website', 'web_print'],
    inclusions: [
      'Cover Page',
      'Front Invitation',
      'Participants of the Program',
      'Location Guide',
      'Basic Attire Guide',
      'Gifts & RSVP Notes',
    ],
    addons: [
      'music',
      'rsvp_form',
      'map_links',
      'venue_illustration',
      'elegant_attire',
      'timeline',
      'countdown',
      'video',
      'album',
      'faqs',
    ],
  },
  christening: {
    id: 'christening',
    label: 'Christening Invitation',
    shortLabel: 'Christening',
    tagline: "Baby's baptism details, parents & godparents",
    badgeColor: 'bg-[#fceaf7] text-[#83386f] border-[#f2cee7]',
    accentBg: 'from-[#fdf1fa] to-[#fdf9f6]',
    frontNameLabel: "Baby's front name",
    frontNamePlaceholder: "e.g. Baby Lucas' Baptism",
    dateLabel: 'Baptism date',
    themeLabel: 'Christening theme',
    availableServices: ['template', 'website', 'web_print'],
    inclusions: [
      'Cover Page',
      'Front Invitation',
      'Participants of the Program',
      'Location Guide',
      'Basic Attire Guide',
      'Gifts & RSVP Notes',
    ],
    addons: [
      'music',
      'rsvp_form',
      'map_links',
      'venue_illustration',
      'elegant_attire',
      'timeline',
      'countdown',
      'video',
      'album',
      'faqs',
    ],
  },
  baby_shower: {
    id: 'baby_shower',
    label: 'Baby Shower Invitation',
    shortLabel: 'Baby Shower',
    tagline: 'Mom & Dad details, reveal info & shower styling',
    badgeColor: 'bg-[#fdece9] text-[#8c3d31] border-[#f4d0ca]',
    accentBg: 'from-[#fef3f0] to-[#fdf9f6]',
    frontNameLabel: 'Event / Baby front name',
    frontNamePlaceholder: "e.g. Oh Baby! Reyes Shower",
    dateLabel: 'Shower date',
    themeLabel: 'Shower theme',
    availableServices: ['template', 'website', 'web_print'],
    inclusions: [
      'Cover Page',
      'Front Invitation',
      'Participants of the Program',
      'Location Guide',
      'Basic Attire Guide',
      'Gifts & RSVP Notes',
    ],
    addons: [
      'music',
      'rsvp_form',
      'map_links',
      'venue_illustration',
      'elegant_attire',
      'timeline',
      'countdown',
      'video',
      'album',
      'faqs',
    ],
  },
  save_the_date: {
    id: 'save_the_date',
    label: 'Save the Date Website',
    shortLabel: 'Save the Date',
    tagline: 'Clean teaser website for any upcoming event',
    badgeColor: 'bg-[#eff2e1] text-[#4b531b] border-[#d8dfc0]',
    accentBg: 'from-[#f4f6ea] to-[#fdf9f6]',
    frontNameLabel: 'Couple / Celebrant name',
    frontNamePlaceholder: 'e.g. Noah & Bianca',
    dateLabel: 'Event date',
    themeLabel: 'Event theme',
    availableServices: ['save_the_date'],
    inclusions: ['Cover Page', 'Front Invitation', 'Location Guide'],
    addons: ['music', 'map_links', 'venue_illustration', 'countdown', 'album'],
  },
};

export const EVENT_LIST: EventCatalogItem[] = Object.values(EVENT_CATALOG);

export const DEFAULT_SETTINGS: StudioSettings = {
  id: 1,
  studio_name: 'Khyxx Digitals',
  studio_subtitle: 'STUDIOMANAGER',
  contact_note:
    'Send your Order ID to our Facebook Page or Messenger to confirm payment and start production.',
  commission_rate: 40,
  max_bookings_per_day: 3,
  editors: ['Shayra', 'Milky'],
  platforms: ['FB Page', 'TikTok', 'Instagram', 'Messenger', 'Referral', 'Other'],
  package_prices: {
    template: 499,
    website: 899,
    web_print: 1299,
    save_the_date: 699,
  },
  addon_prices: {
    music: 100,
    rsvp_form: 100,
    map_links: 60,
    venue_illustration: 100,
    elegant_attire: 100,
    love_story: 60,
    timeline: 100,
    countdown: 60,
    video: 50,
    album: 100,
    faqs: 100,
  },
};

export const THEME_SUGGESTIONS = [
  'Whimsical Garden',
  'Sage',
  'Spring',
  'Dusty Blue',
  'Burgundy',
  'Olive',
  'Blush Pink',
  'Minimalist Cream',
];

export interface FormFieldDef {
  key: string;
  label: string;
  type: 'text' | 'textarea' | 'select' | 'time';
  placeholder?: string;
  options?: string[];
  span?: 1 | 2;
  showWhenAddon?: AddonKey;
}

export interface FormSectionDef {
  id: string;
  title: string;
  subtitle?: string;
  fields: FormFieldDef[];
}

export function getAddonLabel(addon: AddonKey, eventType: EventType): string {
  const item = ADDON_CATALOG[addon];
  if (eventType === 'wedding' && item.weddingLabel) {
    return item.weddingLabel;
  }
  return item.label;
}

export function calculateOrderTotal(
  service: ServiceType,
  addons: AddonKey[],
  settings: StudioSettings,
): number {
  const base = Number(settings.package_prices[service] ?? 0);
  const extras = addons.reduce(
    (sum, key) => sum + Number(settings.addon_prices[key] ?? 0),
    0,
  );
  return base + extras;
}

export function getOrderFormSections(
  eventType: EventType,
  selectedAddons: AddonKey[],
): FormSectionDef[] {
  const hasAddon = (key: AddonKey) => selectedAddons.includes(key);

  const invitationDetailsSection: FormSectionDef = {
    id: 'invitation_details',
    title: 'Invitation Details',
    subtitle: 'Text shown on your cover and RSVP section',
    fields: [
      { key: 'invitation_title', label: 'Invitation title', type: 'text', placeholder: 'e.g. Together With Our Families' },
      { key: 'hashtag', label: eventType === 'wedding' ? 'Wedding hashtag' : 'Event hashtag', type: 'text', placeholder: 'e.g. #ElijahAndSophia2027' },
      { key: 'rsvp_deadline', label: 'RSVP deadline', type: 'text', placeholder: 'e.g. March 15, 2027' },
      { key: 'rsvp_contact_person', label: 'RSVP contact person', type: 'text', placeholder: 'Full name' },
      { key: 'rsvp_contact_info', label: 'RSVP contact number / FB link', type: 'text', placeholder: 'e.g. 0917-000-0000 / Messenger', span: 2 },
    ],
  };

  const stylingSection = (themePlaceholder: string, isWedding = false): FormSectionDef => ({
    id: 'styling',
    title: 'Style & Motif',
    subtitle: 'Colors, attire guide, and Pinterest inspiration',
    fields: [
      { key: 'color_palette', label: 'Color palette / motif', type: 'text', placeholder: 'e.g. Sage Green, Cream & Gold' },
      { key: 'envelope_color', label: 'Envelope color', type: 'text', placeholder: 'e.g. Sage Green or Ivory' },
      { key: 'guest_dress_code', label: 'Guest dress code', type: 'text', placeholder: 'e.g. Semi-formal, pastel tones' },
      ...(isWedding
        ? [
            { key: 'ninong_ninang_attire', label: 'Ninong & Ninang attire', type: 'text' as const, placeholder: 'e.g. Barong Tagalog / Champagne Gown' },
            { key: 'bridesmaids_attire', label: 'Bridesmaids / Secondary attire', type: 'text' as const, placeholder: 'e.g. Sage Satin Dresses' },
          ]
        : []),
      { key: 'reference_links', label: `Reference photos / Pinterest links (${themePlaceholder})`, type: 'textarea', placeholder: 'Paste any Pinterest or Google Drive links here', span: 2 },
    ],
  });

  const notesFields = (extra: FormFieldDef[] = []): FormFieldDef[] => [
    { key: 'gifts_notes', label: 'Gifts notes', type: 'textarea', placeholder: 'Optional short note about gifts or monetary wishes', span: 2 },
    ...extra,
    ...(hasAddon('music')
      ? [{ key: 'music_link', label: 'Background music (YouTube link only)', type: 'text' as const, placeholder: 'https://www.youtube.com/watch?v=...', span: 2 as const }]
      : []),
    ...(hasAddon('faqs')
      ? [{ key: 'faqs_notes', label: 'FAQs details', type: 'textarea' as const, placeholder: 'Common questions and answers for your guests', span: 2 as const }]
      : []),
    ...(hasAddon('timeline')
      ? [{ key: 'program_timeline', label: 'Program timeline', type: 'textarea' as const, placeholder: 'e.g. 5:00 PM Registration\n6:00 PM Dinner\n7:00 PM 18 Roses', span: 2 as const }]
      : []),
    { key: 'additional_requests', label: 'Additional requests / notes', type: 'textarea', placeholder: 'Anything else our editors should know', span: 2 },
  ];

  if (eventType === 'wedding') {
    return [
      {
        id: 'couple',
        title: 'Couple Information',
        subtitle: 'Double-check spelling and preferred titles (Mr., Mrs., Dr., Engr., etc.)',
        fields: [
          { key: 'grooms_full_name', label: "Groom's full name", type: 'text', placeholder: 'e.g. Elijah Marco Santos' },
          { key: 'brides_full_name', label: "Bride's full name", type: 'text', placeholder: 'e.g. Sophia Claire Reyes' },
          { key: 'preferred_name_format', label: 'Preferred name format', type: 'text', placeholder: 'e.g. John & Jane • Mr. & Mrs. Dela Cruz • Jane & John', span: 2 },
        ],
      },
      {
        id: 'venues',
        title: 'Ceremony & Reception',
        fields: [
          { key: 'ceremony_time', label: 'Ceremony time', type: 'text', placeholder: 'e.g. 2:00 PM' },
          { key: 'ceremony_venue', label: 'Ceremony venue', type: 'text', placeholder: 'Church or chapel name' },
          { key: 'ceremony_address', label: 'Ceremony address', type: 'text', placeholder: 'Full street, city, province', span: 2 },
          { key: 'reception_venue', label: 'Reception venue', type: 'text', placeholder: 'Hall, garden, or hotel name' },
          { key: 'reception_address', label: 'Reception address', type: 'text', placeholder: 'Full street, city, province' },
        ],
      },
      stylingSection('wedding look', true),
      {
        id: 'entourage',
        title: 'Wedding Entourage',
        subtitle: 'Tip: Put one name per line for lists like Sponsors, Groomsmen, and Bridesmaids',
        fields: [
          { key: 'parents_groom', label: 'Parents of the groom', type: 'textarea', placeholder: 'Mr. & Mrs. ...' },
          { key: 'parents_bride', label: 'Parents of the bride', type: 'textarea', placeholder: 'Mr. & Mrs. ...' },
          { key: 'principal_ninong', label: 'Principal sponsors — Ninong', type: 'textarea', placeholder: 'One name per line' },
          { key: 'principal_ninang', label: 'Principal sponsors — Ninang', type: 'textarea', placeholder: 'One name per line' },
          { key: 'best_man', label: 'Best man', type: 'text', placeholder: 'Full name' },
          { key: 'maid_of_honor', label: 'Maid of honor', type: 'text', placeholder: 'Full name' },
          { key: 'matron_of_honor', label: 'Matron of honor (optional)', type: 'text', placeholder: 'Full name', span: 2 },
          { key: 'groomsmen', label: 'Groomsmen', type: 'textarea', placeholder: 'One name per line' },
          { key: 'bridesmaids', label: 'Bridesmaids', type: 'textarea', placeholder: 'One name per line' },
          { key: 'sponsor_candle', label: 'Candle', type: 'text', placeholder: 'Names' },
          { key: 'sponsor_veil', label: 'Veil', type: 'text', placeholder: 'Names' },
          { key: 'sponsor_cord', label: 'Cord', type: 'text', placeholder: 'Names' },
          { key: 'sponsor_ring', label: 'Ring bearer', type: 'text', placeholder: 'Name' },
          { key: 'sponsor_coin', label: 'Coin bearer', type: 'text', placeholder: 'Name' },
          { key: 'sponsor_bible', label: 'Bible bearer', type: 'text', placeholder: 'Name' },
          { key: 'sponsor_banner', label: 'Banner (optional)', type: 'text', placeholder: 'Name' },
          { key: 'flower_girls', label: 'Flower girl(s)', type: 'textarea', placeholder: 'One name per line' },
        ],
      },
      invitationDetailsSection,
      {
        id: 'notes',
        title: 'Notes & Other Details',
        fields: notesFields(
          hasAddon('love_story')
            ? [{ key: 'love_story', label: 'Love story', type: 'textarea', placeholder: 'Share how you met and your favorite milestone', span: 2 }]
            : [],
        ),
      },
    ];
  }

  if (eventType === 'debut') {
    return [
      {
        id: 'debutant',
        title: "Debutant's Information",
        fields: [
          { key: 'full_name', label: 'Full name', type: 'text', placeholder: 'e.g. Chloe Mae Navarro' },
          { key: 'preferred_name_format', label: 'Preferred name format', type: 'text', placeholder: 'e.g. Chloe Mae • Chloe at 18' },
        ],
      },
      {
        id: 'event_details',
        title: 'Event Details',
        fields: [
          { key: 'event_time', label: 'Event time', type: 'text', placeholder: 'e.g. 5:30 PM' },
          { key: 'venue_name', label: 'Venue name', type: 'text', placeholder: 'Venue or ballroom name' },
          { key: 'venue_address', label: 'Venue address', type: 'text', placeholder: 'Full street, city, province', span: 2 },
        ],
      },
      stylingSection('debut motif'),
      {
        id: 'participants',
        title: 'Program Participants',
        subtitle: 'Put one name per line for each 18-list you want included',
        fields: [
          { key: 'parents_name', label: 'Parents of the debutant', type: 'textarea', placeholder: 'Mr. & Mrs. ...', span: 2 },
          { key: 'participants_18_roses', label: '18 Roses', type: 'textarea', placeholder: 'One name per line' },
          { key: 'participants_18_candles', label: '18 Candles', type: 'textarea', placeholder: 'One name per line' },
          { key: 'participants_18_treasures', label: '18 Treasures', type: 'textarea', placeholder: 'One name per line' },
          { key: 'participants_18_blue_bills', label: '18 Blue Bills', type: 'textarea', placeholder: 'One name per line' },
          { key: 'participants_18_gifts', label: '18 Gifts', type: 'textarea', placeholder: 'One name per line' },
          { key: 'participants_18_dances', label: '18 Dances', type: 'textarea', placeholder: 'One name per line' },
          { key: 'participants_cotillion', label: 'Cotillion (optional)', type: 'textarea', placeholder: 'One name or pair per line', span: 2 },
        ],
      },
      invitationDetailsSection,
      { id: 'notes', title: 'Notes & Other Details', fields: notesFields() },
    ];
  }

  if (eventType === 'birthday_7th') {
    return [
      {
        id: 'celebrant',
        title: "Celebrant's Information",
        fields: [
          { key: 'full_name', label: 'Full name', type: 'text', placeholder: 'e.g. Mikaela Rose Torres' },
          { key: 'preferred_name_format', label: 'Preferred name format', type: 'text', placeholder: "e.g. Mika • Mika's 7th" },
        ],
      },
      {
        id: 'event_details',
        title: 'Event Details',
        fields: [
          { key: 'event_time', label: 'Event time', type: 'text', placeholder: 'e.g. 2:00 PM' },
          { key: 'venue_name', label: 'Venue name', type: 'text', placeholder: 'Party venue name' },
          { key: 'venue_address', label: 'Venue address', type: 'text', placeholder: 'Full street, city, province', span: 2 },
        ],
      },
      stylingSection('birthday theme'),
      {
        id: 'participants',
        title: 'Program Participants',
        subtitle: 'Put one name per line for each 7-list you want included',
        fields: [
          { key: 'parents_name', label: 'Parents of the celebrant', type: 'textarea', placeholder: 'Mom & Dad names', span: 2 },
          { key: 'participants_7_gifts', label: '7 Gifts', type: 'textarea', placeholder: 'One name per line' },
          { key: 'participants_7_chocolates', label: '7 Chocolates', type: 'textarea', placeholder: 'One name per line' },
          { key: 'participants_7_toys', label: '7 Toys', type: 'textarea', placeholder: 'One name per line' },
          { key: 'participants_7_blue_bills', label: '7 Blue Bills', type: 'textarea', placeholder: 'One name per line' },
          { key: 'participants_7_wish', label: '7 Wishes', type: 'textarea', placeholder: 'One name per line' },
          { key: 'participants_7_dances', label: '7 Dances', type: 'textarea', placeholder: 'One name per line' },
        ],
      },
      invitationDetailsSection,
      { id: 'notes', title: 'Notes & Other Details', fields: notesFields() },
    ];
  }

  if (eventType === 'christening') {
    return [
      {
        id: 'info',
        title: 'Baby & Parent Information',
        fields: [
          { key: 'full_name', label: 'Contact / full name', type: 'text', placeholder: 'Parent or host name' },
          { key: 'preferred_name_format', label: 'Preferred name format', type: 'text', placeholder: "e.g. Baby Lucas • Lucas Mateo" },
          { key: 'babys_name', label: "Baby's full name", type: 'text', placeholder: "Baby's full name" },
          { key: 'babys_gender', label: "Baby's gender", type: 'select', options: ['Boy', 'Girl', 'Prefer not to say'] },
          { key: 'parents_name', label: 'Parents of the baby', type: 'textarea', placeholder: 'Mother & Father names', span: 2 },
          { key: 'godparents', label: 'Godparents (Ninong & Ninang) — optional', type: 'textarea', placeholder: 'One name per line', span: 2 },
        ],
      },
      {
        id: 'event_details',
        title: 'Baptism Details',
        fields: [
          { key: 'event_time', label: 'Event time', type: 'text', placeholder: 'e.g. 10:00 AM' },
          { key: 'venue_name', label: 'Church / venue name', type: 'text', placeholder: 'Church & reception name' },
          { key: 'venue_address', label: 'Venue address', type: 'text', placeholder: 'Full street, city, province', span: 2 },
        ],
      },
      stylingSection('christening motif'),
      invitationDetailsSection,
      { id: 'notes', title: 'Notes & Other Details', fields: notesFields() },
    ];
  }

  if (eventType === 'baby_shower') {
    return [
      {
        id: 'info',
        title: 'Baby Shower Information',
        fields: [
          { key: 'full_name', label: 'Host / full name', type: 'text', placeholder: 'Mom-to-be or host name' },
          { key: 'preferred_name_format', label: 'Preferred name format', type: 'text', placeholder: "e.g. Oh Baby! • Baby Reyes" },
          { key: 'babys_name', label: "Baby's name (if ready)", type: 'text', placeholder: "Optional" },
          { key: 'babys_gender', label: "Baby's gender (if revealed)", type: 'select', options: ['Surprise / Gender Reveal', 'Boy', 'Girl'] },
          { key: 'parents_name', label: 'Parents of the baby', type: 'textarea', placeholder: 'Mom & Dad names', span: 2 },
        ],
      },
      {
        id: 'event_details',
        title: 'Shower Details',
        fields: [
          { key: 'event_time', label: 'Event time', type: 'text', placeholder: 'e.g. 1:00 PM' },
          { key: 'venue_name', label: 'Venue name', type: 'text', placeholder: 'Venue or restaurant name' },
          { key: 'venue_address', label: 'Venue address', type: 'text', placeholder: 'Full street, city, province', span: 2 },
        ],
      },
      stylingSection('baby shower motif'),
      invitationDetailsSection,
      { id: 'notes', title: 'Notes & Other Details', fields: notesFields() },
    ];
  }

  // Save the Date
  return [
    {
      id: 'std_info',
      title: 'Save the Date Details',
      fields: [
        {
          key: 'std_event_type',
          label: 'Event type',
          type: 'select',
          options: ['Wedding', 'Birthday', 'Debut', 'Baby Shower', 'Christening', 'Other'],
        },
        { key: 'preferred_name_format', label: 'Preferred name format', type: 'text', placeholder: 'e.g. Noah & Bianca' },
        { key: 'couples_name', label: "Couple's name (if applicable)", type: 'text', placeholder: 'e.g. Noah & Bianca' },
        { key: 'celebrants_name', label: "Celebrant's name (if applicable)", type: 'text', placeholder: 'e.g. Chloe Mae' },
      ],
    },
    {
      id: 'event_details',
      title: 'Date & Venue',
      fields: [
        { key: 'event_time', label: 'Event time', type: 'text', placeholder: 'e.g. 3:30 PM' },
        { key: 'venue_name', label: 'Venue name', type: 'text', placeholder: 'Venue or city' },
        { key: 'venue_address', label: 'Venue address', type: 'text', placeholder: 'Full street, city, province', span: 2 },
      ],
    },
    stylingSection('save the date look'),
    invitationDetailsSection,
    {
      id: 'notes',
      title: 'Notes & Other Details',
      fields: [
        ...(hasAddon('music')
          ? [{ key: 'music_link', label: 'Background music (YouTube link only)', type: 'text' as const, placeholder: 'https://www.youtube.com/watch?v=...', span: 2 as const }]
          : []),
        { key: 'additional_requests', label: 'Additional requests', type: 'textarea', placeholder: 'Anything else we should include', span: 2 },
      ],
    },
  ];
}

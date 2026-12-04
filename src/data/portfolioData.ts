export type ProjectCategory =
  | 'All Work'
  | 'Logo & Branding'
  | 'Social Media Design'
  | 'SEO & Research'
  | 'Video Editing'
  | 'AI Creative Work';

export interface ExpertiseItem {
  id: string;
  number: string;
  title: string;
  description: string;
  skills: string[];
  visualType: 'geometry' | 'network' | 'radar' | 'timeline' | 'prism';
}

export interface ServiceItem {
  id: string;
  number: string;
  title: string;
  shortDescription: string;
  deliverables: string[];
  pricingNote: string;
  relatedCategory: ProjectCategory;
}

export interface ProjectVisualShowcase {
  type: 'ai';
  aiStages?: { stage: string; detail: string }[];
}

export interface RealVideoProject {
  id: string;
  number: string;
  title: string;
  format: string;
  duration: string;
  resolution: string;
  description: string;
  src: string;
  thumbnail: string;
  thumbnailAlt: string;
  width: number;
  height: number;
}

export interface ProjectGalleryFrame {
  src: string;
  alt: string;
  caption: string;
}

export interface RealLogoProject {
  id: string;
  number: string;
  title: string;
  style: string;
  sector: string;
  src: string;
  alt: string;
  description: string;
  dimensions: string;
  hasTransparency: boolean;
  defaultBackdrop: 'dark' | 'light';
  plateColor: string;
}

export type SocialDesignCategory =
  | 'Instagram Posts'
  | 'Promotional Designs'
  | 'Marketing Creatives'
  | 'Facebook Designs'
  | 'Advertisement Creatives';

export type SocialDesignFilter = 'All' | SocialDesignCategory;

export interface RealSocialDesign {
  id: string;
  number: string;
  title: string;
  category: SocialDesignCategory;
  platform: string;
  description: string;
  src: string;
  alt: string;
  width: number;
  height: number;
  dimensions: string;
  filterTags: SocialDesignCategory[];
}

export interface ProjectCaseStudy {
  id: string;
  slug: string;
  number: string;
  title: string;
  category: Exclude<ProjectCategory, 'All Work'>;
  isConceptProject: boolean;
  label: string;
  summary: string;
  image: string;
  imageAlt: string;
  gallery: ProjectGalleryFrame[];
  overview: string;
  objective: string;
  challenge: string;
  researchAndDiscovery: string;
  approach: string;
  creativeSolution: string;
  finalDeliverables: string[];
  resultsOrLearnings: string;
  toolsUsed: string[];
  showcase: ProjectVisualShowcase;
}

export interface ProcessStep {
  number: string;
  title: string;
  description: string;
}

export interface TestimonialItem {
  id: string;
  clientName: string;
  role: string;
  feedback: string;
  projectType: string;
}

export interface SocialLinkItem {
  platform: string;
  label: string;
  href: string;
  isPlaceholder: boolean;
}

const BASE_ASSET_PREFIX = (() => {
  const base =
    typeof import.meta !== 'undefined'
      ? (import.meta as ImportMeta & { env?: { BASE_URL?: string } }).env?.BASE_URL
      : undefined;
  if (!base || base === './') return './';
  return base.endsWith('/') ? base : `${base}/`;
})();

function resolveAssetUrl(path: string): string {
  return `${BASE_ASSET_PREFIX}${path.replace(/^\/+/, '')}`;
}

export const personalProfile = {
  name: 'Bilal Barech',
  wordmark: 'BILAL BARECH',
  portraitUrl: resolveAssetUrl('assets/aistudio/Classic_Studio_Portrait_in_White_Shirt_9717222c.png'),
  portraitAlt: 'Official studio portrait of Bilal Barech wearing a white collared shirt',
  roleTitle: 'Graphic Designer | Digital Marketing Professional | SEO & Content Creator',
  location: 'Quetta, Balochistan, Pakistan',
  shortLocation: 'Quetta, Pakistan',
  qualification: 'Diploma in Information Technology (DIT)',
  focus: 'Design & Digital Marketing',
  email: 'BRIX.PIXELL@GMAIL.COM',
  phoneDisplay: '03168165055',
  phoneHref: 'tel:+923168165055',
  whatsappUrl: 'https://wa.me/923168165055',
  heroHeadlineLine1: 'Creativity That Builds',
  heroHeadlineLine2: 'Digital Impact.',
  heroIntro:
    "I'm Bilal Barech — I combine creative design, digital marketing, and technology to help brands build a stronger digital presence.",
  heroTagline: 'Designing meaningful visuals. Building smarter digital strategies.',
  aboutHeading: 'Behind the Creative Work.',
  aboutParagraphs: [
    "I'm Bilal Barech, a creative professional from Quetta with a completed Diploma in Information Technology (DIT) and a focused passion for graphic design, digital marketing, and emerging creative technology.",
    'I enjoy transforming ideas into clear, meaningful visual experiences and helping businesses communicate more effectively online.',
    'My work brings together creative thinking, structured research, practical execution, and modern digital tools. I continuously explore new AI-assisted workflows and sharpen my craft to deliver thoughtful, reliable solutions.',
  ],
  coreInterests: [
    'Creative problem-solving',
    'Visual communication',
    'Digital business growth',
    'AI-powered workflows',
    'Continuous learning',
  ],
  footerTagline: 'Creative thinking. Digital possibilities.',
};

export const expertiseItems: ExpertiseItem[] = [
  {
    id: 'graphic-design',
    number: '01',
    title: 'Graphic Design',
    description:
      'Creating professional and visually engaging designs that communicate brand identity and capture attention.',
    skills: [
      'Logo Design',
      'Brand Identity',
      'Social Media Posts',
      'Marketing Creatives',
      'Promotional Designs',
      'Visual Composition',
    ],
    visualType: 'geometry',
  },
  {
    id: 'digital-marketing',
    number: '02',
    title: 'Digital Marketing',
    description:
      'Developing practical digital marketing approaches that help businesses improve their online presence.',
    skills: [
      'Social Media Strategy',
      'Content Planning',
      'Audience Research',
      'Marketing Research',
      'Digital Campaign Planning',
    ],
    visualType: 'network',
  },
  {
    id: 'seo-keyword-research',
    number: '03',
    title: 'SEO & Keyword Research',
    description:
      'Researching search intent, keywords, and website opportunities to support better search visibility.',
    skills: [
      'Keyword Research',
      'Search Intent Analysis',
      'Competitor Research',
      'On-Page SEO Fundamentals',
      'SEO Audits',
    ],
    visualType: 'radar',
  },
  {
    id: 'video-content-creation',
    number: '04',
    title: 'Video & Content Creation',
    description:
      'Creating engaging short-form video content and visual storytelling experiences for digital platforms.',
    skills: [
      'Short-Form Video Editing',
      'Reels & Shorts',
      'Video Storytelling',
      'Content Creation',
      'Visual Editing',
    ],
    visualType: 'timeline',
  },
  {
    id: 'ai-powered-creativity',
    number: '05',
    title: 'AI-Powered Creativity',
    description:
      'Using modern AI tools to explore ideas, improve creative workflows, and support content production.',
    skills: [
      'AI-Assisted Design',
      'AI Content Workflows',
      'Creative Research',
      'AI Image Generation',
      'Productivity Workflows',
    ],
    visualType: 'prism',
  },
];

export const servicesData: ServiceItem[] = [
  {
    id: 'logo-brand-identity',
    number: '01',
    title: 'Logo & Brand Identity Design',
    shortDescription:
      'Distinctive visual identities engineered to give your business immediate clarity, consistency, and recognition across print and digital touchpoints.',
    deliverables: [
      'Custom logo concepts',
      'Visual identity systems',
      'Brand color and typography direction',
      'Brand presentation mockups',
    ],
    pricingNote: 'Request a Quote',
    relatedCategory: 'Logo & Branding',
  },
  {
    id: 'social-media-design',
    number: '02',
    title: 'Social Media Design',
    shortDescription:
      'Scroll-stopping visual systems tailored for modern feeds, promotional launches, and cohesive brand storytelling.',
    deliverables: [
      'Instagram posts',
      'Facebook creatives',
      'Promotional graphics',
      'Carousel designs',
      'Campaign visuals',
    ],
    pricingNote: 'Request a Quote',
    relatedCategory: 'Social Media Design',
  },
  {
    id: 'seo-keyword-research',
    number: '03',
    title: 'SEO & Keyword Research',
    shortDescription:
      'Structured search research and practical on-page guidance to help your content align with what real audiences are searching for.',
    deliverables: [
      'Keyword discovery',
      'Search intent research',
      'Competitor analysis',
      'SEO recommendations',
      'Content opportunities',
    ],
    pricingNote: 'Request a Quote',
    relatedCategory: 'SEO & Research',
  },
  {
    id: 'short-form-video-editing',
    number: '04',
    title: 'Short-Form Video Editing',
    shortDescription:
      'Sharp pacing, kinetic captions, and vertical storytelling crafted to hold attention in the first three seconds.',
    deliverables: [
      'Instagram Reels',
      'YouTube Shorts',
      'Promotional videos',
      'Captions and motion graphics',
    ],
    pricingNote: 'Request a Quote',
    relatedCategory: 'Video Editing',
  },
  {
    id: 'digital-marketing-support',
    number: '05',
    title: 'Digital Marketing Support',
    shortDescription:
      'Practical content calendars, research-backed messaging, and cohesive campaign execution to strengthen your online presence.',
    deliverables: [
      'Content strategy',
      'Social media planning',
      'Marketing research',
      'Digital presence improvement',
    ],
    pricingNote: 'Request a Quote',
    relatedCategory: 'Social Media Design',
  },
];

export const projectCategories: ProjectCategory[] = [
  'All Work',
  'Logo & Branding',
  'Social Media Design',
  'SEO & Research',
  'Video Editing',
  'AI Creative Work',
];

export const projectsData: ProjectCaseStudy[] = [
  {
    id: 'ai-prism-creative-experiment',
    slug: 'ai-prism-creative-experiment',
    number: '01',
    title: 'Obsidian & Light — AI Creative Direction Study',
    category: 'AI Creative Work',
    isConceptProject: true,
    label: 'Concept Project',
    summary:
      'An experimental visual art direction workflow combining structured prompt engineering, material studies, and human post-curation.',
    image: resolveAssetUrl('src/assets/images/project_ai_creative_1795978207571.jpg'),
    imageAlt:
      'Concept art study of smoked glass prisms intersecting brushed titanium rings on a dark obsidian pedestal with lime rim lighting.',
    gallery: [
      {
        src: resolveAssetUrl('src/assets/images/project_ai_creative_1795978207571.jpg'),
        alt: 'Sculptural smoked glass prisms intersecting brushed titanium rings on an obsidian pedestal.',
        caption: 'Key Art Render · Sculptural glass and titanium form under directional lime rim light.',
      },
      {
        src: resolveAssetUrl('src/assets/images/gallery_ai_material_1795979856703.jpg'),
        alt: 'Macro detail of translucent smoked glass crystal meeting brushed titanium chamfered edge.',
        caption: 'Material Macro Study · Specular refraction and brushed metal edge calibration.',
      },
    ],
    overview:
      'This concept study documents how modern AI image generation can be guided through deliberate art direction—controlling material physics, lighting angles, and color restraint—rather than random prompting.',
    objective:
      'Explore rapid visual concepting for futuristic 3D-inspired product visuals and brand key art while maintaining strict visual consistency.',
    challenge:
      'Unstructured AI outputs often look generic, overly glossy, or disconnected from a brand’s actual color palette.',
    researchAndDiscovery:
      'Tested lighting descriptors, camera focal length prompts, and material contrast rules (brushed titanium vs. smoked glass) to achieve cohesive editorial output.',
    approach:
      'Defined a repeatable four-stage workflow: Creative Brief -> Material & Lighting Prompt Architecture -> Iterative Curation -> Color Calibration & Layout Integration.',
    creativeSolution:
      'Produced a cohesive series of sculptural light studies anchored in dark basalt tones and controlled lime rim light, ready for hero art direction or campaign moodboards.',
    finalDeliverables: [
      'Structured prompt architecture system',
      'Material & lighting consistency guide',
      'Curated key-art concept renders',
      'Integration workflow for web & social campaigns',
    ],
    resultsOrLearnings:
      'Self-initiated AI creative study — demonstrates that AI tools deliver far stronger commercial value when paired with human design judgment, restraint, and brand rules.',
    toolsUsed: ['AI Image Direction', 'Prompt Architecture', 'Color & Composition Curation'],
    showcase: {
      type: 'ai',
      aiStages: [
        {
          stage: '01 · Concept Brief',
          detail: 'Define physical materials (brushed titanium, smoked glass) and strict brand palette (#090B0A + #B7FF38).',
        },
        {
          stage: '02 · Lighting & Lens Framing',
          detail: 'Specify directional rim lighting and matte obsidian pedestal grounding to eliminate generic neon glow.',
        },
        {
          stage: '03 · Human Curation & Layout',
          detail: 'Filter outputs for geometric clarity, crop for responsive frames, and pair with typographic hierarchy.',
        },
      ],
    },
  },
];

export const processSteps: ProcessStep[] = [
  {
    number: '01',
    title: 'Discover',
    description: 'Understand the business, goals, audience, and requirements.',
  },
  {
    number: '02',
    title: 'Research',
    description: 'Explore the market, competitors, trends, and opportunities.',
  },
  {
    number: '03',
    title: 'Strategize',
    description: 'Develop a clear creative or marketing direction.',
  },
  {
    number: '04',
    title: 'Create',
    description: 'Turn the strategy into meaningful design and content.',
  },
  {
    number: '05',
    title: 'Deliver & Improve',
    description: 'Deliver the work, collect feedback, and identify opportunities for improvement.',
  },
];

/**
 * Editable testimonials store.
 * Add verified client feedback objects here as projects are completed.
 * Keep empty until real client feedback is supplied — never fabricate testimonials.
 */
export const testimonialsData: TestimonialItem[] = [];

/**
 * Editable social profile links.
 * Replace placeholder URLs with verified profile links when ready.
 */
export const socialLinks: SocialLinkItem[] = [
  {
    platform: 'Behance',
    label: 'Behance (Profile Link Placeholder)',
    href: '#contact',
    isPlaceholder: true,
  },
  {
    platform: 'Instagram',
    label: 'Instagram (Profile Link Placeholder)',
    href: '#contact',
    isPlaceholder: true,
  },
  {
    platform: 'LinkedIn',
    label: 'LinkedIn (Profile Link Placeholder)',
    href: '#contact',
    isPlaceholder: true,
  },
  {
    platform: 'YouTube',
    label: 'YouTube Shorts (Profile Link Placeholder)',
    href: '#contact',
    isPlaceholder: true,
  },
];

export const realLogoProjects: RealLogoProject[] = [
  {
    id: 'dilorae-logo',
    number: '01',
    title: 'Dilorae',
    style: 'Floral Script & Emblem',
    sector: 'Music & Storytelling',
    src: resolveAssetUrl('assets/aistudio/Dilorae__Where_Words_Become_Feelings_729a95e0.png'),
    alt: 'Dilorae circular rose-gold emblem logo with crescent moon, soundwave bars, floral wreath, and Where Words Become Feelings tagline.',
    description:
      'Rose-gold circular crest pairing flowing custom script with botanical blossoms, a crescent moon, waveform bars, and the tagline "Where Words Become Feelings".',
    dimensions: '1254 × 1254 px',
    hasTransparency: false,
    defaultBackdrop: 'dark',
    plateColor: '#0D080B',
  },
  {
    id: 'usman-gaming-logo',
    number: '02',
    title: 'Usman',
    style: 'Mascot & Esports Crest',
    sector: 'Gaming Identity',
    src: resolveAssetUrl('assets/aistudio/fe88993e-0623-40cb-945e-a7e5351c832c_1c83f012.png'),
    alt: 'Usman circular crimson, silver, and black esports emblem logo with character portrait, crown icon, and Free Fire Player subtitle.',
    description:
      'High-contrast crimson, brushed metallic silver, and obsidian circular esports crest built around custom character artwork, a crown insignia, and distressed lettering.',
    dimensions: '1254 × 1254 px',
    hasTransparency: false,
    defaultBackdrop: 'dark',
    plateColor: '#070708',
  },
  {
    id: 'nexora-computer-academy-logo',
    number: '03',
    title: 'Nexora Computer Academy',
    style: 'Geometric Monogram',
    sector: 'Technology Education',
    src: resolveAssetUrl('assets/aistudio/nexora_logo_18751cf5.png'),
    alt: 'Nexora Computer Academy geometric N monogram logo combining an ascending pathway and progress bars in navy, royal blue, and teal.',
    description:
      'Structured geometric "N" symbol integrating a forward pathway and ascending bars in deep navy, cobalt blue, and teal, paired with balanced sans-serif typography.',
    dimensions: '1254 × 1254 px',
    hasTransparency: false,
    defaultBackdrop: 'light',
    plateColor: '#F7F8F7',
  },
  {
    id: 'velmora-academy-logo',
    number: '04',
    title: 'Velmora Academy',
    style: 'Heraldic Academic Crest',
    sector: 'Education Institution',
    src: resolveAssetUrl('assets/aistudio/Untitled_Design__3__cf6f114f.png'),
    alt: 'Velmora Academy transparent crest logo featuring a shield, laurel wreath, open book, torch flame, and Knowledge Excellence Future Success motto.',
    description:
      'Classic shield seal uniting an open book, laurel wreath, torch flame, and star in deep navy and antique gold, preserved with full transparent background support.',
    dimensions: '677 × 369 px · Transparent PNG',
    hasTransparency: true,
    defaultBackdrop: 'light',
    plateColor: '#FFFFFF',
  },
  {
    id: 'minimalist-ribbon-pixel-logo',
    number: '05',
    title: 'Minimalist Ribbon & Pixel Mark',
    style: 'Monochrome Symbol',
    sector: 'Digital & Tech Brand',
    src: resolveAssetUrl('assets/aistudio/Minimalist_Black_Ribbon_Logo_with_Pixel_Dots_a6018b7b.png'),
    alt: 'Minimalist black folded-ribbon monogram logo with three geometric square pixel dots on a clean white background.',
    description:
      'Bold monochrome folded-ribbon mark paired with three crisp square pixel accents, engineered for high legibility from micro app icons to print collateral.',
    dimensions: '1254 × 1254 px',
    hasTransparency: false,
    defaultBackdrop: 'light',
    plateColor: '#FFFFFF',
  },
];

export const socialDesignFilters: SocialDesignFilter[] = [
  'All',
  'Instagram Posts',
  'Promotional Designs',
  'Marketing Creatives',
  'Facebook Designs',
  'Advertisement Creatives',
];

export const realSocialDesigns: RealSocialDesign[] = [
  {
    id: 'burger-house-ultimate-burger',
    number: '01',
    title: 'Burger House — The Ultimate Burger',
    category: 'Advertisement Creatives',
    platform: 'Instagram & Facebook',
    description:
      'High-contrast restaurant ad pairing double-patty photography with bold amber display typography, a $5.99 limited-time offer callout, and Free Delivery highlights.',
    src: resolveAssetUrl('assets/aistudio/BURGER_AD_F_dd6b3302.png'),
    alt: 'Burger House dark promotional social advertisement showcasing a double cheeseburger with $5.99 offer badge, Free Delivery icon, and Order Now call to action.',
    width: 1254,
    height: 1254,
    dimensions: '1254 × 1254 px',
    filterTags: [
      'Advertisement Creatives',
      'Instagram Posts',
      'Promotional Designs',
    ],
  },
  {
    id: 'luxe-eau-de-parfum-elegance',
    number: '02',
    title: 'Luxe Eau De Parfum — Elegance Campaign',
    category: 'Advertisement Creatives',
    platform: 'Instagram',
    description:
      'Luxury fragrance creative staging a dark glass and gold flacon on natural stone beside serif headline hierarchy, feature icons, and warm sunlit foliage.',
    src: resolveAssetUrl('assets/aistudio/perfume_post_cd9b51ef.png'),
    alt: 'Luxe Eau De Parfum fragrance advertisement featuring a black and gold perfume bottle on stone with Feel The Essence of Elegance serif typography.',
    width: 1254,
    height: 1254,
    dimensions: '1254 × 1254 px',
    filterTags: [
      'Advertisement Creatives',
      'Instagram Posts',
      'Marketing Creatives',
    ],
  },
  {
    id: 'bite-house-crispy-chicken-rice-bowl',
    number: '03',
    title: 'Bite House — Crispy Chicken Rice Bowl',
    category: 'Promotional Designs',
    platform: 'Instagram Story & Poster',
    description:
      'Vertical food promotion combining textured parchment tones, tilted condensed display lettering, a Rs. 499 price callout, and close-up bowl photography.',
    src: resolveAssetUrl('assets/aistudio/0316-8154055_80f888ac.png'),
    alt: 'Bite House Crispy Chicken Rice Bowl vertical promotional poster featuring starting from Rs. 499 badge and dish photography.',
    width: 1054,
    height: 1492,
    dimensions: '1054 × 1492 px',
    filterTags: [
      'Promotional Designs',
      'Instagram Posts',
      'Marketing Creatives',
    ],
  },
  {
    id: 'valori-automatic-watch-campaign',
    number: '04',
    title: 'Valori Automatic — Timepiece Advertisement',
    category: 'Advertisement Creatives',
    platform: 'Instagram',
    description:
      'Editorial luxury watch campaign presenting an emerald-dial and rose-gold timepiece on stone against cream and forest-green architectural panels.',
    src: resolveAssetUrl('assets/aistudio/PERFUME_AD_602cd5c6.png'),
    alt: 'Valori Automatic luxury watch social advertisement showing a green-dial rose-gold watch on stone with Precision That Defines Excellence typography.',
    width: 1254,
    height: 1254,
    dimensions: '1254 × 1254 px',
    filterTags: [
      'Advertisement Creatives',
      'Instagram Posts',
      'Marketing Creatives',
    ],
  },
  {
    id: 'apex-estates-luxury-living',
    number: '05',
    title: 'Apex Estates — Luxury Living Redefined',
    category: 'Marketing Creatives',
    platform: 'Instagram & Facebook',
    description:
      'Architectural real estate creative framing a dusk villa photo with angled navy-and-gold geometric borders, serif pricing callout, and a private tour button.',
    src: resolveAssetUrl('assets/aistudio/REAL_ESTATE_POST_74b576cb.png'),
    alt: 'Apex Estates real estate promotional graphic displaying a modern dusk villa alongside Luxury Living Redefined and $950,000 starting price.',
    width: 1254,
    height: 1254,
    dimensions: '1254 × 1254 px',
    filterTags: [
      'Marketing Creatives',
      'Advertisement Creatives',
      'Instagram Posts',
    ],
  },
  {
    id: 'chicken-biryani-royal-flavors',
    number: '06',
    title: 'Chicken Biryani — A Legacy of Royal Flavors',
    category: 'Instagram Posts',
    platform: 'Instagram & Facebook',
    description:
      'Culinary social creative combining overhead dish photography with ornate gold emblem work, architectural arch silhouettes, and textured brush strokes.',
    src: resolveAssetUrl('assets/aistudio/chicken_biryani_413dc93d.png'),
    alt: 'Chicken Biryani social media advertisement showcasing overhead plate photography, gold ornamental monogram, and dark arched backdrop.',
    width: 1254,
    height: 1254,
    dimensions: '1254 × 1254 px',
    filterTags: [
      'Instagram Posts',
      'Advertisement Creatives',
      'Promotional Designs',
    ],
  },
  {
    id: 'velmora-english-language-academy-post',
    number: '07',
    title: 'Velmora English Language Academy — Admissions',
    category: 'Facebook Designs',
    platform: 'Facebook & Instagram',
    description:
      'Educational enrollment graphic integrating the Velmora Academy crest, a student portrait holding the branded notebook, facilities list, and Quetta address block.',
    src: resolveAssetUrl('assets/aistudio/velmora_acadmy_e7fcd419.png'),
    alt: 'Velmora English Language Academy Admissions Are Open promotional post featuring student portrait, academy crest, course facilities, and Quetta contact info.',
    width: 1024,
    height: 1024,
    dimensions: '1024 × 1024 px',
    filterTags: [
      'Facebook Designs',
      'Promotional Designs',
      'Marketing Creatives',
    ],
  },
  {
    id: 'delicious-burger-limited-offer',
    number: '08',
    title: 'Delicious Burger — Limited Offer Creative',
    category: 'Instagram Posts',
    platform: 'Instagram',
    description:
      'Energetic yellow-and-black burger promo layering dynamic outlined typography, floating garnish elements, a Limited Offer badge, and a bold Order Now CTA.',
    src: resolveAssetUrl('assets/aistudio/BURGER_POST_2_d50c996f.png'),
    alt: 'Delicious Burger Limited Offer yellow and black social media post featuring stacked burger photography and floating herbs.',
    width: 1084,
    height: 1084,
    dimensions: '1084 × 1084 px',
    filterTags: [
      'Instagram Posts',
      'Promotional Designs',
      'Advertisement Creatives',
    ],
  },
  {
    id: 'alhamdain-school-intake-2026',
    number: '09',
    title: 'Alhamdain International School — Intake 2026',
    category: 'Promotional Designs',
    platform: 'Facebook & Social Feed',
    description:
      'Academic admissions poster structured in deep crimson and gold with student photography, qualification partner marks, campus highlights, and Quetta location details.',
    src: resolveAssetUrl('assets/aistudio/alhamdan_school_post_7a4b3f71.png'),
    alt: 'Alhamdain International School Intake 2026 admissions graphic featuring school crest, student photo, academic partner logos, and Quetta campus details.',
    width: 1084,
    height: 1084,
    dimensions: '1084 × 1084 px',
    filterTags: [
      'Promotional Designs',
      'Facebook Designs',
      'Marketing Creatives',
    ],
  },
  {
    id: 'creative-agency-recruitment-post',
    number: '10',
    title: 'Creative Agency — Service Promotion Post',
    category: 'Marketing Creatives',
    platform: 'Instagram & Facebook',
    description:
      'High-contrast white, black, and vivid yellow promotional agency graphic pairing speed-line motion framing, stacked headline badges, and a tablet user cutout.',
    src: resolveAssetUrl('assets/aistudio/social_media_post_3f051e72.png'),
    alt: 'We Are Creative Agency promotional social graphic with Have An Idea Or Project headline, Join Us button, and creative holding a tablet.',
    width: 1084,
    height: 1084,
    dimensions: '1084 × 1084 px',
    filterTags: [
      'Marketing Creatives',
      'Instagram Posts',
      'Facebook Designs',
    ],
  },
  {
    id: 'news-box-editorial-feed-graphic',
    number: '11',
    title: 'News Box — Editorial News Feed Template',
    category: 'Facebook Designs',
    platform: 'Facebook News Post',
    description:
      'Wide-format breaking news social card pairing a bold crimson News Box corner badge and diagonal slash framing with highlighted headline-style text strips.',
    src: resolveAssetUrl('assets/aistudio/1_39d1f994.jpg'),
    alt: 'News Box landscape social media news layout with red corner emblem, assembly hall photograph, and highlighted white caption strip.',
    width: 1100,
    height: 900,
    dimensions: '1100 × 900 px',
    filterTags: ['Facebook Designs', 'Marketing Creatives'],
  },
];

export const realVideoProjects: RealVideoProject[] = [
  {
    id: 'velmora-moonlight-meeting-book-cover-edit',
    number: '01',
    title: 'Velmora Academy — Moonlight Meeting Book Cover Edit',
    format: 'Vertical Showcase Edit · 9:16',
    duration: '0:09',
    resolution: '1080 × 1920 px',
    description:
      'Short-form design process edit following the "Moonlight Meeting" storybook cover from layered illustration assembly on screen to a 3D hardbound book presentation.',
    src: resolveAssetUrl('assets/aistudio/book_cover_design_eb0f9fcc.mp4'),
    thumbnail: resolveAssetUrl('assets/video-thumbs/book_cover_design_thumb.jpg'),
    thumbnailAlt:
      'Final hardbound storybook cover frame for Velmora Academy Moonlight Meeting from the edited video.',
    width: 1080,
    height: 1920,
  },
  {
    id: 'usman-free-fire-gaming-logo-edit',
    number: '02',
    title: 'Usman — Free Fire Gaming Logo Reel',
    format: 'Vertical Motion Reel · 1080×1906',
    duration: '0:22',
    resolution: '1080 × 1906 px',
    description:
      'Fast-paced vertical reel combining Urdu and English kinetic captions, transition cuts, and the final "Usman — Free Fire Player" circular crest reveal.',
    src: resolveAssetUrl('assets/aistudio/usman_gaming_logo_76e3651c.mp4'),
    thumbnail: resolveAssetUrl('assets/video-thumbs/usman_gaming_logo_thumb.jpg'),
    thumbnailAlt:
      'Circular crimson and silver Usman Free Fire Player gaming emblem reveal frame from the edited video.',
    width: 1080,
    height: 1906,
  },
];




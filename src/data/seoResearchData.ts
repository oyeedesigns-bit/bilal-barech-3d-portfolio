export type SeoProjectType =
  | 'audit'
  | 'keywords'
  | 'competitor'
  | 'strategy'
  | 'local';

export interface SeoAuditChecklistItem {
  area: string;
  check: string;
  status: 'Pass' | 'Needs Fix' | 'Priority';
  recommendation: string;
}

export interface SeoMetaReviewRow {
  page: string;
  currentTitle: string;
  recommendedTitle: string;
  recommendedDescription: string;
}

export interface SeoAuditScoreBar {
  label: string;
  score: number;
  note: string;
}

export interface SeoKeywordRow {
  keyword: string;
  tier: 'Primary' | 'Secondary' | 'Long-Tail';
  intent: 'Transactional' | 'Commercial' | 'Informational';
  cluster: string;
  targetPage: string;
  recommendedTopic: string;
  illustrativeDemand: string;
}

export interface CompetitorBenchmarkRow {
  siteName: string;
  isTarget?: boolean;
  urlDepth: string;
  contentFormats: string;
  schemaUsage: string;
  internalLinking: string;
  strength: string;
  weakness: string;
}

export interface CompetitorGapRow {
  topicOpportunity: string;
  competitorCoverage: string;
  targetGap: string;
  recommendedAction: string;
}

export interface TopicClusterItem {
  pillarTitle: string;
  pillarSlug: string;
  intent: string;
  spokes: { title: string; targetKeyword: string }[];
}

export interface ContentCalendarRow {
  week: string;
  topic: string;
  format: string;
  searchIntent: string;
  internalLinkTarget: string;
}

export interface LocalChecklistItem {
  category: string;
  item: string;
  priority: 'Essential' | 'High Impact' | 'Ongoing';
  notes: string;
}

export interface LocalKeywordRow {
  keyword: string;
  intent: string;
  targetLandingPage: string;
  pageElement: string;
}

export interface SeoResearchProject {
  id: string;
  number: string;
  type: SeoProjectType;
  title: string;
  category: string;
  badgeLabel: string;
  sampleSubject: string;
  shortIntroduction: string;
  researchObjective: string;
  processAndMethodology: string[];
  keyFindings: string[];
  deliverables: string[];
  finalRecommendations: string[];
  summaryMetrics: { label: string; value: string; note: string }[];

  // Project-specific rich interactive report datasets
  auditData?: {
    siteStructureTree: { path: string; role: string; depth: string }[];
    readinessBars: SeoAuditScoreBar[];
    technicalChecklist: SeoAuditChecklistItem[];
    metaReviews: SeoMetaReviewRow[];
    headingBeforeAfter: { before: string[]; after: string[] };
    internalLinkingNotes: string[];
    imageOptimizationNotes: string[];
    mobileUsabilityNotes: string[];
    pageSpeedNotes: string[];
    auditSummary: string;
  };

  keywordData?: {
    disclaimer: string;
    intentBreakdown: { intent: string; share: number; purpose: string }[];
    keywords: SeoKeywordRow[];
    contentOpportunities: { cluster: string; targetPage: string; topicIdea: string }[];
  };

  competitorData?: {
    disclaimer: string;
    comparisonMatrix: CompetitorBenchmarkRow[];
    keywordGaps: CompetitorGapRow[];
    contentObservations: string[];
    structureComparison: string[];
  };

  strategyData?: {
    targetAudience: string[];
    searchIntentPlan: { stage: string; intent: string; pageType: string; goal: string }[];
    topicClusters: TopicClusterItem[];
    contentCalendar: ContentCalendarRow[];
    onPagePlan: string[];
    internalLinkingRules: string[];
    articleStructureTemplate: { tag: string; section: string }[];
  };

  localData?: {
    disclaimer: string;
    gbpChecklist: LocalChecklistItem[];
    businessCategories: { role: string; categoryName: string; rationale: string }[];
    localKeywords: LocalKeywordRow[];
    landingPageRecommendations: string[];
    reviewManagementPlan: string[];
    visibilityStrategy: string[];
  };
}

export const seoResearchProjects: SeoResearchProject[] = [
  {
    id: 'seo-website-audit-harborstone',
    number: '01',
    type: 'audit',
    title: 'Comprehensive Technical & On-Page SEO Website Audit',
    category: 'Technical & On-Page SEO',
    badgeLabel: 'Concept Project / Self-Initiated Demonstration',
    sampleSubject: 'Fictional Sample Website: HarborStone Dental Clinic (harborstonedental.example)',
    shortIntroduction:
      'A full structural, technical, and on-page SEO inspection of a multi-service healthcare demonstration website—identifying crawl blockers, heading inconsistencies, heavy images, and metadata gaps.',
    researchObjective:
      'Diagnose technical hygiene issues, simplify URL architecture, standardize heading hierarchy, and deliver a practical, prioritized remediation plan without altering brand voice.',
    processAndMethodology: [
      'Mapped existing URL paths and navigation depth across homepage, treatment pages, and clinic location templates.',
      'Audited indexability signals including XML sitemap coverage, robots.txt rules, canonical tags, and HTTPS redirects.',
      'Reviewed title tags, meta descriptions, semantic H1–H3 nesting, and internal anchor text across core service pages.',
      'Evaluated media asset weights, mobile tap-target spacing, viewport scaling, and render-blocking scripts.',
    ],
    keyFindings: [
      'Core treatment pages sit 3–4 clicks deep under generic dropdowns without contextual cross-links from informational FAQ articles.',
      'Multiple service templates reuse generic "Services | HarborStone" meta titles and lack meta descriptions.',
      'Skipped heading levels (H1 jumping straight to H4 for styling) weaken document outline clarity for crawlers and screen readers.',
      'Uncompressed PNG hero photography (>1.5 MB) and missing image width/height attributes cause layout shift on 4G mobile devices.',
    ],
    deliverables: [
      'Site architecture & URL hierarchy recommendation map',
      '10-point technical SEO & indexability checklist',
      'Before-and-after meta title & description rewrite sheet',
      'Heading hierarchy, image, mobile & speed optimization backlog',
    ],
    finalRecommendations: [
      'Prioritize Quick Wins in Week 1: deploy unique meta titles/descriptions, fix duplicate H1 tags, and add explicit image dimensions.',
      'Restructure treatments into clean /services/[treatment-slug] hubs with bidirectional internal links to booking and FAQ pages.',
      'Convert oversized clinic photos to WebP, defer non-essential scripts, and enforce responsive touch targets (>= 44px) on mobile sticky CTAs.',
    ],
    summaryMetrics: [
      { label: 'Audit Scope', value: '5 Pillars', note: 'Structure, Tech, On-Page, Media, Mobile' },
      { label: 'Checks Reviewed', value: '10 Items', note: 'Sample technical checklist' },
      { label: 'Meta Rewrites', value: '4 Templates', note: 'Title & description specimens' },
    ],
    auditData: {
      siteStructureTree: [
        { path: '/', role: 'Primary Hub · Clinic Positioning & Core Services Overview', depth: 'Level 0' },
        { path: '/services/', role: 'Category Pillar · Treatment Directory', depth: 'Level 1' },
        { path: '/services/cosmetic-dentistry/', role: 'Transactional Landing Page (Linked from Home & FAQs)', depth: 'Level 2' },
        { path: '/services/orthodontics/', role: 'Transactional Landing Page (Aligners & Braces)', depth: 'Level 2' },
        { path: '/guides/first-visit-checklist/', role: 'Informational Support Article linking to Booking', depth: 'Level 2' },
      ],
      readinessBars: [
        { label: 'Technical Crawlability', score: 68, note: 'Missing self-referencing canonicals on filtered URLs' },
        { label: 'On-Page Metadata', score: 42, note: 'Duplicate titles & missing descriptions' },
        { label: 'Heading Hierarchy', score: 54, note: 'Skipped H2 tags inside service templates' },
        { label: 'Image Optimization', score: 38, note: 'Oversized PNG assets & missing alt context' },
        { label: 'Mobile & Speed Hygiene', score: 61, note: 'Render-blocking scripts & small mobile CTA padding' },
      ],
      technicalChecklist: [
        {
          area: 'Indexability',
          check: 'XML Sitemap & robots.txt alignment',
          status: 'Pass',
          recommendation: 'Keep /sitemap.xml updated dynamically and block internal search parameter URLs.',
        },
        {
          area: 'Canonicals',
          check: 'Self-referencing canonical tags on service pages',
          status: 'Priority',
          recommendation: 'Add rel="canonical" to every clean /services/* URL to avoid query-string duplication.',
        },
        {
          area: 'Protocol & Redirects',
          check: 'Single-hop HTTPS & non-www enforcement',
          status: 'Pass',
          recommendation: 'Verified clean 301 redirect chain; monitor quarterly for mixed-content assets.',
        },
        {
          area: 'Broken Links',
          check: '404 internal links in footer & older blog posts',
          status: 'Needs Fix',
          recommendation: 'Redirect 3 retired treatment URLs to their updated parent service hubs.',
        },
        {
          area: 'Structured Data',
          check: 'MedicalClinic / LocalBusiness JSON-LD',
          status: 'Needs Fix',
          recommendation: 'Add structured opening hours, clinic address, and FAQ schema on core service pages.',
        },
      ],
      metaReviews: [
        {
          page: 'Homepage (/)',
          currentTitle: 'Home | HarborStone',
          recommendedTitle: 'Family & Cosmetic Dentist | HarborStone Dental Clinic',
          recommendedDescription:
            'Comprehensive preventive, cosmetic, and orthodontic dental care in a calm modern clinic. Explore treatments and request an appointment.',
        },
        {
          page: 'Orthodontics (/services/orthodontics/)',
          currentTitle: 'Services - Braces & Aligners',
          recommendedTitle: 'Clear Aligners & Braces Consultation | HarborStone Dental',
          recommendedDescription:
            'Compare clear aligner and orthodontic treatment options with personalized care plans and transparent consultation guidance.',
        },
        {
          page: 'Teeth Whitening (/services/whitening/)',
          currentTitle: 'Whitening Page',
          recommendedTitle: 'In-Clinic Teeth Whitening Care | HarborStone Dental',
          recommendedDescription:
            'Learn how sensitivity-conscious in-clinic whitening works, what to expect during your visit, and how to maintain results.',
        },
      ],
      headingBeforeAfter: {
        before: [
          'H1: Welcome to HarborStone Dental (Homepage)',
          'H1: Book Today! (Duplicate H1 inside banner)',
          'H4: Why Choose Us (Skipped H2 and H3)',
          'H2: Footer Contact Links',
        ],
        after: [
          'H1: Family & Cosmetic Dental Care Built Around Comfort',
          'H2: Preventive, Restorative & Orthodontic Treatments',
          'H3: Clear Aligners · Cosmetic Bonding · Routine Hygiene',
          'H2: Frequently Asked Patient Questions',
        ],
      },
      internalLinkingNotes: [
        'Add descriptive anchor text ("explore orthodontic aligner care") from blog guides to treatment pages instead of "click here".',
        'Link related post-care articles inside each treatment sidebar to strengthen topical relevance.',
        'Include breadcrumb navigation (Home > Services > Treatment) with BreadcrumbList schema.',
      ],
      imageOptimizationNotes: [
        'Convert 1.8 MB hero PNG banners into responsive WebP assets under 140 KB.',
        'Include explicit width and height HTML attributes on gallery images to eliminate Cumulative Layout Shift.',
        'Replace generic filenames (IMG_0492.png) with descriptive slugs (harborstone-consultation-room.webp) and clear alt text.',
      ],
      mobileUsabilityNotes: [
        'Increase mobile booking button touch height from 34px to 46px with clear surrounding spacing.',
        'Fix horizontal scroll overflow caused by wide uncontained comparison tables on 375px viewports.',
        'Ensure body typography remains >= 16px for comfortable patient reading without pinch-zooming.',
      ],
      pageSpeedNotes: [
        'Defer third-party booking widget initialization until user interaction or intersection.',
        'Preload primary display webfont and remove unused legacy CSS rules.',
        'Apply loading="lazy" and decoding="async" to below-the-fold clinic team portraits.',
      ],
      auditSummary:
        'Overall Audit Summary (Sample Demonstration): HarborStone’s core HTTPS setup is healthy, making metadata standardization, heading cleanup, image compression, and contextual internal linking the highest-leverage improvements prior to publishing new content.',
    },
  },
  {
    id: 'keyword-research-peakcraft',
    number: '02',
    type: 'keywords',
    title: 'Search Intent & Keyword Research Architecture',
    category: 'Keyword Strategy & Grouping',
    badgeLabel: 'Concept Project / Self-Initiated Demonstration',
    sampleSubject: 'Fictional Sample Brand: PeakCraft Modular Furniture (Ergonomic Home-Office Desks)',
    shortIntroduction:
      'A structured keyword discovery and intent-mapping study organizing primary, secondary, and long-tail search terms into clean topic groups mapped directly to website landing pages and editorial guides.',
    researchObjective:
      'Eliminate keyword cannibalization by assigning each buyer question and commercial search intent to a clear destination page and supporting blog topic.',
    processAndMethodology: [
      'Defined seed commercial themes around modular standing desks, dual-monitor workspaces, and solid-wood desk surfaces.',
      'Expanded seed terms into Primary (category-level), Secondary (feature/material modifiers), and Long-Tail (specific problem/question) tiers.',
      'Classified every term by user search intent (Transactional, Commercial, Informational) to match page format to buyer readiness.',
      'Grouped overlapping keywords into dedicated target URLs so two pages never compete for the same query.',
    ],
    keyFindings: [
      'Grouping material comparisons ("solid oak vs bamboo desk top") into a dedicated buying guide captures mid-funnel researchers before they bounce.',
      'Long-tail ergonomic sizing queries ("best standing desk depth for dual 27 inch monitors") offer clear editorial openings with high buyer specificity.',
      'Separating category landing pages (/standing-desks) from setup calculators (/guides/desk-height) prevents commercial and informational intent conflict.',
    ],
    deliverables: [
      'Multi-tier keyword matrix (Primary, Secondary, Long-Tail)',
      'Search intent taxonomy & page-type assignment table',
      'Cannibalization-safe URL mapping plan',
      'Recommended editorial buying guide topics',
    ],
    finalRecommendations: [
      'Build one authoritative category hub per primary desk line rather than spinning up thin pages for minor size variations.',
      'Publish comparison and sizing guides first to feed qualified internal links into product pages.',
      'Keep illustrative demand tiers as directional planning guides and validate live volumes inside Google Search Console or Keyword Planner before launch.',
    ],
    summaryMetrics: [
      { label: 'Keyword Tiers', value: '3 Levels', note: 'Primary, Secondary & Long-Tail' },
      { label: 'Intent Split', value: '3 Types', note: 'Transactional, Commercial, Info' },
      { label: 'Data Policy', value: 'Illustrative', note: 'Clearly labeled example tiers' },
    ],
    keywordData: {
      disclaimer:
        'Illustrative Example Notice: Demand tiers below are directional planning examples for a fictional demonstration brand. No live tool search-volume or keyword-difficulty figures are invented.',
      intentBreakdown: [
        { intent: 'Transactional', share: 30, purpose: 'Product & category purchase pages' },
        { intent: 'Commercial Investigation', share: 35, purpose: 'Comparisons & material specs' },
        { intent: 'Informational', share: 35, purpose: 'Ergonomic guides & sizing FAQs' },
      ],
      keywords: [
        {
          keyword: 'modular standing desk',
          tier: 'Primary',
          intent: 'Transactional',
          cluster: 'Standing Desk Core Hub',
          targetPage: '/standing-desks/',
          recommendedTopic: 'Core Category Showcase + Dual-Motor Specs',
          illustrativeDemand: 'Illustrative: High Broad',
        },
        {
          keyword: 'solid oak standing desk frame',
          tier: 'Secondary',
          intent: 'Commercial',
          cluster: 'Standing Desk Materials',
          targetPage: '/standing-desks/solid-oak/',
          recommendedTopic: 'Hardwood Desktop Collection & Finish Swatches',
          illustrativeDemand: 'Illustrative: Medium Niche',
        },
        {
          keyword: 'cable management tray for standing desk',
          tier: 'Secondary',
          intent: 'Transactional',
          cluster: 'Workspace Accessories',
          targetPage: '/accessories/cable-management/',
          recommendedTopic: 'Under-Desk Cable Routing & Modular Add-Ons',
          illustrativeDemand: 'Illustrative: Medium Niche',
        },
        {
          keyword: 'solid oak vs bamboo desk top durability',
          tier: 'Long-Tail',
          intent: 'Commercial',
          cluster: 'Material Comparison Guides',
          targetPage: '/guides/oak-vs-bamboo-desktop/',
          recommendedTopic: 'Side-by-Side Desk Material Comparison Guide',
          illustrativeDemand: 'Illustrative: Focused Mid-Funnel',
        },
        {
          keyword: 'best standing desk depth for dual 27 inch monitors',
          tier: 'Long-Tail',
          intent: 'Informational',
          cluster: 'Ergonomic Sizing & Setup',
          targetPage: '/guides/desk-depth-dual-monitors/',
          recommendedTopic: 'Monitor Viewing Distance & Desk Depth Blueprint',
          illustrativeDemand: 'Illustrative: Specific Long-Tail',
        },
        {
          keyword: 'how to calculate ergonomic sitting and standing height',
          tier: 'Long-Tail',
          intent: 'Informational',
          cluster: 'Ergonomic Sizing & Setup',
          targetPage: '/guides/ergonomic-desk-height/',
          recommendedTopic: 'Interactive Height Reference Chart + Posture Guide',
          illustrativeDemand: 'Illustrative: Educational Entry',
        },
        {
          keyword: 'quiet dual motor sit stand desk for home studio',
          tier: 'Long-Tail',
          intent: 'Commercial',
          cluster: 'Standing Desk Core Hub',
          targetPage: '/standing-desks/quiet-studio-series/',
          recommendedTopic: 'Motor Acoustic Ratings & Studio Setup Showcase',
          illustrativeDemand: 'Illustrative: High-Intent Niche',
        },
      ],
      contentOpportunities: [
        {
          cluster: 'Material Comparison Guides',
          targetPage: '/guides/oak-vs-bamboo-desktop/',
          topicIdea: 'Weight capacity, scratch resistance, and care comparison table linking directly to tabletop SKUs.',
        },
        {
          cluster: 'Ergonomic Sizing & Setup',
          targetPage: '/guides/desk-depth-dual-monitors/',
          topicIdea: 'Visual diagram showing 24" vs 30" desk depth clearance for monitor arms and audio interfaces.',
        },
        {
          cluster: 'Workspace Accessories',
          targetPage: '/accessories/cable-management/',
          topicIdea: 'Step-by-step single-cord power routing guide reducing visual desk clutter.',
        },
      ],
    },
  },
  {
    id: 'competitor-seo-analysis-apex-outdoor',
    number: '03',
    type: 'competitor',
    title: 'Competitor SEO Benchmarking & Content Gap Analysis',
    category: 'Competitor Research',
    badgeLabel: 'Concept Project / Self-Initiated Demonstration',
    sampleSubject: 'Fictional Demonstration Landscape: Apex Outdoor Gear vs. 3 Fictional Demo Competitors',
    shortIntroduction:
      'A comparative structural and content-gap audit across fictional outdoor equipment demonstration websites—showing how structured buying guides, schema markup, and internal linking uncover underserved topic opportunities.',
    researchObjective:
      'Benchmark website architecture, content depth, and SERP-facing features across demonstration competitors to identify realistic, high-value content gaps.',
    processAndMethodology: [
      'Evaluated 3 clearly labeled fictional demonstration websites (TrailForge Demo, SummitSupply Demo, NordicPack Demo) against the sample target site (Apex Outdoor Gear).',
      'Compared URL taxonomy, product-to-guide internal linking, schema implementation, and mobile page templates.',
      'Cataloged informational topics covered by 2+ demonstration competitors where the sample target website lacked dedicated content.',
      'Synthesized structural strengths and weaknesses into an actionable editorial and UX prioritization matrix.',
    ],
    keyFindings: [
      'Two demonstration competitors attract early-stage hikers through lightweight sizing calculators and gear-care checklists rather than relying solely on product listings.',
      'All three benchmark sites underutilize FAQ schema and structured comparison tables inside category hubs.',
      'Flat category hierarchies without seasonal maintenance guides miss clear opportunities to link educational traffic back to core gear pages.',
    ],
    deliverables: [
      '4-site competitor architecture & UX comparison matrix',
      'Content strategy strengths & weaknesses breakdown',
      'Prioritized keyword & topic gap register',
      'Practical phase-by-phase execution roadmap',
    ],
    finalRecommendations: [
      'Launch compact, high-utility technical guides ("Sleeping Pad R-Value Explained", "Tent Seam Sealing Checklist") linking straight to relevant gear categories.',
      'Adopt clean Product + FAQ structured data across category landing pages to improve search snippet clarity.',
      'Standardize category filter URLs with canonical rules so faceted navigation never dilutes crawl budget.',
    ],
    summaryMetrics: [
      { label: 'Sites Benchmarked', value: '4 Demo Sites', note: 'Target + 3 fictional demos' },
      { label: 'Gap Topics Found', value: '4 Clusters', note: 'Underserved editorial areas' },
      { label: 'Verification Note', value: 'Sample Study', note: 'Fictional demo websites' },
    ],
    competitorData: {
      disclaimer:
        'Demonstration Transparency: TrailForge Demo, SummitSupply Demo, NordicPack Demo, and Apex Outdoor Gear are fictional demonstration websites created to illustrate competitive SEO methodology honestly.',
      comparisonMatrix: [
        {
          siteName: 'Apex Outdoor Gear (Target Sample)',
          isTarget: true,
          urlDepth: '2–3 Levels (Clean)',
          contentFormats: 'Product Pages Only',
          schemaUsage: 'Basic Organization',
          internalLinking: 'Top Nav Only',
          strength: 'Clean uncluttered product photography & fast checkout structure',
          weakness: 'Zero educational buying guides or gear comparison resources',
        },
        {
          siteName: 'TrailForge Demo',
          urlDepth: '3 Levels + /guides/',
          contentFormats: 'Product + Field Guides',
          schemaUsage: 'Product + Article',
          internalLinking: 'Contextual Guide -> SKU',
          strength: 'Strong mid-funnel trail layering & packing checklists',
          weakness: 'Slow heavy hero carousels on mobile viewports',
        },
        {
          siteName: 'SummitSupply Demo',
          urlDepth: '4 Levels (Faceted)',
          contentFormats: 'SKUs + Video Embeds',
          schemaUsage: 'Product Reviews',
          internalLinking: 'Related Products Grid',
          strength: 'Clear customer spec filtering and gear weight specs',
          weakness: 'Uncontrolled filter parameter URLs creating duplicate pages',
        },
        {
          siteName: 'NordicPack Demo',
          urlDepth: '2 Levels (Minimal)',
          contentFormats: 'Minimal Editorial Lookbook',
          schemaUsage: 'None Detected',
          internalLinking: 'Sparse',
          strength: 'Strong minimalist visual brand identity',
          weakness: 'Thin category copy and missing FAQ / comparison content',
        },
      ],
      keywordGaps: [
        {
          topicOpportunity: 'Sleeping Pad R-Value & Temperature Guide',
          competitorCoverage: 'Covered by TrailForge & SummitSupply Demos',
          targetGap: 'No dedicated explanation page on Target Sample site',
          recommendedAction: 'Publish illustrated R-value chart linking to 3-season & winter pads.',
        },
        {
          topicOpportunity: 'Ultralight Tent Seam Sealing & Care',
          competitorCoverage: 'Covered by TrailForge Demo',
          targetGap: 'Only brief 2-line PDF note inside packaging',
          recommendedAction: 'Create a step-by-step web maintenance guide with accessory links.',
        },
        {
          topicOpportunity: 'Daypack Volume Comparison (20L vs 35L)',
          competitorCoverage: 'Missing structured comparison across all 3 demos',
          targetGap: 'Unclaimed informational & commercial comparison opportunity',
          recommendedAction: 'Build visual capacity comparison matrix for weekend vs day trips.',
        },
      ],
      contentObservations: [
        'Product-only e-commerce sites rarely capture non-branded discovery queries unless supported by practical sizing and care content.',
        'Simple visual charts (pack volume, temperature ratings) earn natural editorial clarity far better than generic 2,000-word filler essays.',
      ],
      structureComparison: [
        'Keep category URLs clean (/packs/daypacks/) and apply canonical tags on ?color= or ?sort= filter states.',
        'Pair every primary category hub with 3–4 tightly scoped FAQ questions directly below the product grid.',
      ],
    },
  },
  {
    id: 'content-seo-strategy-clearledger',
    number: '04',
    type: 'strategy',
    title: 'Content & Topic Cluster SEO Strategy',
    category: 'Content Architecture & Planning',
    badgeLabel: 'Concept Project / Self-Initiated Demonstration',
    sampleSubject: 'Fictional Sample Product: ClearLedger Cloud Invoicing for Freelancers & Boutique Studios',
    shortIntroduction:
      'A practical B2B content and SEO execution plan uniting target audience definition, search-intent funnel mapping, hub-and-spoke topic clusters, an editorial calendar, and on-page article structure.',
    researchObjective:
      'Connect educational blog content directly to commercial feature pages through disciplined topic clusters and intentional internal linking.',
    processAndMethodology: [
      'Defined primary persona needs: freelance designers and small studio founders managing recurring retainers and tax-season prep.',
      'Mapped content touchpoints across Awareness, Consideration, and Solution stages.',
      'Architected two complete Pillar + Spoke topic clusters anchored to core commercial product features.',
      'Built a realistic 4-week editorial calendar and repeatable H1/H2/H3 on-page optimization template.',
    ],
    keyFindings: [
      'Freelancers search for specific operational workflows ("client retainer invoice template", "late invoice follow-up email") before searching for software categories.',
      'Connecting each workflow guide back to a single Pillar hub builds clear topical signals without scattered, one-off blog posts.',
    ],
    deliverables: [
      'Audience & search-intent funnel blueprint',
      'Hub-and-spoke topic cluster architecture',
      '4-week actionable editorial content calendar',
      'On-page optimization & internal linking playbook',
    ],
    finalRecommendations: [
      'Publish the Pillar hub page before or alongside its first two Spoke articles so internal links resolve from day one.',
      'Include downloadable checklists or copy-paste templates inside informational guides to serve real user intent.',
      'Audit internal anchor text quarterly to keep descriptive links pointing cleanly toward core feature pages.',
    ],
    summaryMetrics: [
      { label: 'Topic Pillars', value: '2 Hubs', note: 'With 8 supporting spoke articles' },
      { label: 'Editorial Plan', value: '4 Weeks', note: 'Repeatable monthly cadence' },
      { label: 'Link Model', value: 'Hub ↔ Spoke', note: 'Bidirectional internal routing' },
    ],
    strategyData: {
      targetAudience: [
        'Independent graphic designers, web developers, and solo consultants billing monthly client retainers.',
        'Boutique creative studios (2–10 people) transitioning out of scattered spreadsheets into standardized invoicing.',
      ],
      searchIntentPlan: [
        {
          stage: 'Awareness (Top Funnel)',
          intent: 'Informational',
          pageType: 'Workflow Checklists & Templates',
          goal: 'Solve immediate admin friction (tax prep, late payment reminders).',
        },
        {
          stage: 'Consideration (Mid Funnel)',
          intent: 'Commercial Investigation',
          pageType: 'Comparison & Pillar Guides',
          goal: 'Help founders evaluate spreadsheets vs dedicated automated invoicing.',
        },
        {
          stage: 'Decision (Bottom Funnel)',
          intent: 'Transactional',
          pageType: 'Feature & Pricing Pages',
          goal: 'Demonstrate recurring billing automation with clear demo CTAs.',
        },
      ],
      topicClusters: [
        {
          pillarTitle: 'Complete Guide to Retainer & Project Invoicing for Agencies',
          pillarSlug: '/guides/agency-invoicing/',
          intent: 'Hub · Broad Commercial & Informational',
          spokes: [
            { title: 'How to Structure 50/50 Milestone Invoices', targetKeyword: 'milestone invoice structure for freelancers' },
            { title: 'Polite Payment Reminder Templates That Protect Client Trust', targetKeyword: 'overdue invoice follow up email template' },
            { title: 'Automating Monthly Retainer Billing Without Awkwardness', targetKeyword: 'monthly retainer billing workflow' },
            { title: 'Essential Line Items Every Creative Services Invoice Needs', targetKeyword: 'creative agency invoice checklist' },
          ],
        },
        {
          pillarTitle: 'Freelance Bookkeeping & Tax-Ready Expense Organization',
          pillarSlug: '/guides/freelance-bookkeeping/',
          intent: 'Hub · Informational & Workflow',
          spokes: [
            { title: 'Spreadsheets vs. Cloud Accounting: When to Switch', targetKeyword: 'spreadsheet vs cloud bookkeeping small studio' },
            { title: 'Quarterly Expense Categorization Checklist for Designers', targetKeyword: 'designer quarterly expense checklist' },
            { title: 'Separating Personal and Studio Bank Transactions Cleanly', targetKeyword: 'separate studio business expenses guide' },
            { title: 'How to Prepare Clean Year-End Reports for Your Accountant', targetKeyword: 'year end bookkeeping prep checklist' },
          ],
        },
      ],
      contentCalendar: [
        {
          week: 'Week 01',
          topic: 'Pillar Hub: Complete Guide to Retainer & Project Invoicing',
          format: 'Long-Form Hub Guide',
          searchIntent: 'Commercial / Info',
          internalLinkTarget: '/features/recurring-invoices/',
        },
        {
          week: 'Week 02',
          topic: 'Spoke: How to Structure 50/50 Milestone Invoices',
          format: 'How-To + Sample Layout',
          searchIntent: 'Informational',
          internalLinkTarget: '/guides/agency-invoicing/',
        },
        {
          week: 'Week 03',
          topic: 'Spoke: Polite Payment Reminder Email Templates',
          format: 'Template Resource',
          searchIntent: 'Informational',
          internalLinkTarget: '/features/automated-reminders/',
        },
        {
          week: 'Week 04',
          topic: 'Comparison: Spreadsheets vs. Cloud Accounting for Small Studios',
          format: 'Comparison Matrix',
          searchIntent: 'Commercial',
          internalLinkTarget: '/pricing/',
        },
      ],
      onPagePlan: [
        'Place primary keyword naturally inside H1, URL slug, opening 100 words, and one descriptive H2.',
        'Include an upfront Key Takeaways box so busy founders scan answers immediately.',
        'Add Article + FAQPage JSON-LD structured data and concise image alt text for workflow diagrams.',
      ],
      internalLinkingRules: [
        'Every Spoke article links back to its parent Pillar hub within the first 2 sections using descriptive anchor text.',
        'Pillar hub summarizes and links out to all 4 Spokes, creating a clean crawlable topical loop.',
        'Place 1 non-intrusive contextual CTA linking from workflow articles to the matching ClearLedger feature page.',
      ],
      articleStructureTemplate: [
        { tag: 'H1', section: 'Clear Promise + Target Audience Headline (50–62 chars)' },
        { tag: 'Intro', section: 'Problem Statement + Quick Summary Checklist (No Fluff)' },
        { tag: 'H2', section: 'Core Step-by-Step Framework or Comparison Table' },
        { tag: 'H3', section: 'Practical Examples, Templates & Edge Cases' },
        { tag: 'H2', section: 'Frequently Asked Questions (FAQ Schema Eligible)' },
      ],
    },
  },
  {
    id: 'local-seo-research-saffron-courtyard',
    number: '05',
    type: 'local',
    title: 'Local SEO & Google Business Profile Optimization',
    category: 'Local Search Strategy',
    badgeLabel: 'Concept Project / Self-Initiated Demonstration',
    sampleSubject: 'Fictional Demonstration Business: Saffron Courtyard Kitchen (Local Dining & Takeaway Concept)',
    shortIntroduction:
      'A practical local search demonstration illustrating how neighborhood hospitality and service businesses strengthen Map Pack clarity through Google Business Profile hygiene, localized landing pages, and ethical review workflows.',
    researchObjective:
      'Establish accurate local entity signals across Google Business Profile, neighborhood keyword landing pages, and consistent business citations.',
    processAndMethodology: [
      'Audited Google Business Profile completeness criteria (primary vs. secondary categories, attributes, menu links, and visual media).',
      'Mapped local search modifiers combining cuisine/service terms with city and district landmarks.',
      'Outlined dedicated local landing page components (NAP block, directions, hours, LocalBusiness schema).',
      'Designed a compliant, customer-friendly review request and response framework.',
    ],
    keyFindings: [
      'Accurate primary and secondary GBP category selection impacts local relevance far more than stuffing city names into business titles.',
      'Many local businesses upload menu PDFs instead of crawlable HTML menu sections, hiding key dish queries from search engines.',
      'Consistent Name, Address, and Phone (NAP) formatting across directories prevents split entity confidence.',
    ],
    deliverables: [
      'Google Business Profile optimization checklist',
      'Primary & secondary category selection guide',
      'Neighborhood local keyword & landing page map',
      'Ethical review acquisition & reply playbook',
    ],
    finalRecommendations: [
      'Keep GBP business name strictly authentic (never stuff extra location keywords against Google guidelines).',
      'Replace image-only or PDF menus with clean HTML menu sections paired with Restaurant / LocalBusiness schema.',
      'Respond promptly and specifically to every customer review while encouraging photo-supported feedback via table QR cards.',
    ],
    summaryMetrics: [
      { label: 'GBP Checklist', value: '6 Areas', note: 'Categories, NAP, Photos, Posts, Q&A' },
      { label: 'Local Keywords', value: '5 Modifiers', note: 'Neighborhood & intent mapped' },
      { label: 'Project Status', value: 'Demo Study', note: 'Self-initiated local SEO blueprint' },
    ],
    localData: {
      disclaimer:
        'Demonstration Project Notice: Saffron Courtyard Kitchen is a fictional sample business used strictly to demonstrate Local SEO best practices and checklists without inventing client metrics.',
      gbpChecklist: [
        {
          category: 'Core Identity',
          item: 'Exact Legal Name + Consistent NAP (Name, Address, Phone)',
          priority: 'Essential',
          notes: 'Match website footer, GBP listing, and local directories character-for-character.',
        },
        {
          category: 'Categories',
          item: 'Accurate Primary Category + Targeted Secondary Categories',
          priority: 'Essential',
          notes: 'Select primary dining type plus relevant takeout/catering secondary categories.',
        },
        {
          category: 'Services & Menu',
          item: 'Structured Menu Link + Popular Dish Entries',
          priority: 'High Impact',
          notes: 'Link directly to crawlable HTML menu page rather than a heavy unindexed PDF.',
        },
        {
          category: 'Visual Media',
          item: 'Authentic Exterior, Interior, Signage & Dish Photos',
          priority: 'High Impact',
          notes: 'Helps first-time diners recognize the storefront entrance and seating ambiance.',
        },
        {
          category: 'Engagement',
          item: 'Accurate Holiday Hours + Proactive FAQ / Q&A Seeding',
          priority: 'Ongoing',
          notes: 'Answer common questions on family seating, parking, and takeaway timing upfront.',
        },
        {
          category: 'Updates',
          item: 'Weekly GBP Posts for Seasonal Specials & Events',
          priority: 'Ongoing',
          notes: 'Signals active business management with clear photo + reservation/call CTA.',
        },
      ],
      businessCategories: [
        {
          role: 'Primary Category',
          categoryName: 'Family Restaurant',
          rationale: 'Anchors core dine-in relevance for broad neighborhood dining searches.',
        },
        {
          role: 'Secondary Category 01',
          categoryName: 'Takeout Restaurant',
          rationale: 'Captures evening takeaway & pickup intent without diluting primary focus.',
        },
        {
          role: 'Secondary Category 02',
          categoryName: 'Catering Service',
          rationale: 'Supports group platter and private event inquiries during festive seasons.',
        },
      ],
      localKeywords: [
        {
          keyword: 'family dinner restaurant near zarghoon road',
          intent: 'Local Transactional',
          targetLandingPage: '/location/zarghoon-road/',
          pageElement: 'H1 + Landmark Directions + Seating Overview',
        },
        {
          keyword: 'courtyard cafe with outdoor seating quetta',
          intent: 'Local Discovery',
          targetLandingPage: '/location/zarghoon-road/',
          pageElement: 'Ambiance Section + Gallery Alt Attributes',
        },
        {
          keyword: 'group dinner platters takeaway quetta',
          intent: 'Local Commercial',
          targetLandingPage: '/menu/group-platters/',
          pageElement: 'HTML Menu Section + Direct Call / Order CTA',
        },
        {
          keyword: 'private family dining reservation',
          intent: 'Local Transactional',
          targetLandingPage: '/reservations/',
          pageElement: 'Booking Form + Opening Hours Schema',
        },
      ],
      landingPageRecommendations: [
        'Display full street address, nearby landmark directions, parking notes, and click-to-call button above the fold.',
        'Embed clean HTML menu highlights with descriptive text instead of screenshot images.',
        'Add Restaurant / LocalBusiness JSON-LD schema specifying geo-coordinates, priceRange, servesCuisine, and openingHoursSpecification.',
        'Include an authentic neighborhood FAQ section answering group seating, timings, and takeaway prep windows.',
      ],
      reviewManagementPlan: [
        'Place subtle table-tent QR codes inviting satisfied diners to share honest Google reviews after their meal.',
        'Never offer paid incentives or post fake reviews—prioritize steady, authentic feedback cadence.',
        'Reply within 48 hours using warm, specific responses referencing dishes or hospitality moments naturally.',
        'Address constructive feedback calmly offline by inviting the guest to reach the manager directly.',
      ],
      visibilityStrategy: [
        'Audit local directories, social profiles, and food guides quarterly for identical NAP and opening hours.',
        'Sync seasonal menu launches across website HTML pages, Instagram location tags, and Google Business Profile posts.',
      ],
    },
  },
];

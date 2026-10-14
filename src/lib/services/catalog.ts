export type ServiceType = "online" | "offline" | "rental";

export type ServiceCategory =
  | "Digital Marketing"
  | "Design Services"
  | "Development Services"
  | "Business Services"
  | "AI Services"
  | "Security & Technology"
  | "IT & Communication"
  | "Education"
  | "Printing & Marketing"
  | "Import / Export"
  | "Commerce"
  | "Transport"
  | "General Services"
  | "Home & Construction"
  | "Home Maintenance"
  | "Interior & Exterior"
  | "Rental";

export type Country = "Morocco" | "France" | "Mauritania";

export type CatalogService = {
  slug: string;
  title: string;
  type: ServiceType;
  category: ServiceCategory;
  description: string;
  image: string;
  priceFrom: string;
  delivery: string;
  countries?: Country[];
  features: string[];
  benefits: string[];
  process: string[];
  faqs: { q: string; a: string }[];
  popular?: boolean;
  externalUrl?: string;
};

const serviceImages = {
  marketing: "https://images.unsplash.com/photo-1557838923-2985c318be48?auto=format&fit=crop&q=80&w=1200",
  ads: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&q=80&w=1200",
  design: "https://images.unsplash.com/photo-1561070791-2526d30994b5?auto=format&fit=crop&q=80&w=1200",
  development: "https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&q=80&w=1200",
  business: "https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&q=80&w=1200",
  ai: "https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&q=80&w=1200",
  security: "https://images.unsplash.com/photo-1558002038-1055907df827?auto=format&fit=crop&q=80&w=1200",
  education: "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&q=80&w=1200",
  print: "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&q=80&w=1200",
  commerce: "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&q=80&w=1200",
  logistics: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&q=80&w=1200",
  construction: "https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&q=80&w=1200",
  maintenance: "https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&q=80&w=1200",
  interiors: "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&q=80&w=1200",
  rental: "https://images.unsplash.com/photo-1520607162513-77705c0f0d4a?auto=format&fit=crop&q=80&w=1200",
};

function online(
  slug: string,
  title: string,
  category: ServiceCategory,
  description: string,
  image: string,
  features: string[],
  popular = false
): CatalogService {
  return {
    slug,
    title,
    type: "online",
    category,
    description,
    image,
    priceFrom: "Quote-based",
    delivery: "3-21 days",
    features,
    popular,
    benefits: [
      "Strategic planning before execution",
      "Clear deliverables and milestone reviews",
      "Professional team support after delivery",
    ],
    process: ["Discovery call", "Scope and proposal", "Production sprint", "Review and optimization"],
    faqs: [
      { q: "Can I customize this service?", a: "Yes. Every order starts with a short brief so the scope fits your business." },
      { q: "Do I pay before work starts?", a: "You can choose cash or bank transfer. The order stays pending until payment is reviewed." },
      { q: "Can I track progress?", a: "Yes. Your dashboard shows timeline, payment status, and support messages." },
    ],
  };
}

function offline(
  slug: string,
  title: string,
  category: ServiceCategory,
  description: string,
  image: string,
  features: string[],
  countries: Country[] = ["Morocco", "France", "Mauritania"]
): CatalogService {
  return {
    slug,
    title,
    type: "offline",
    category,
    description,
    image,
    priceFrom: "Country quote",
    delivery: "Scheduled visit",
    countries,
    features,
    benefits: [
      "Country-based coordination",
      "Local technical or commercial partner matching",
      "Order tracking from request to completion",
    ],
    process: ["Choose country", "Submit requirements", "Operational review", "Schedule and execute"],
    faqs: [
      { q: "Which countries are supported?", a: "Morocco, France, and Mauritania are supported in the current workflow." },
      { q: "Can I request a site visit?", a: "Yes. Add the address and timing preference in the order form." },
      { q: "How is pricing confirmed?", a: "The team reviews the country, service scope, and logistics before confirming the final price." },
    ],
  };
}

export const catalogServices: CatalogService[] = [
  online("social-media-management", "Social Media Management", "Digital Marketing", "Daily content planning, publishing, and audience management for brands that need a serious digital presence.", serviceImages.marketing, ["Content calendar", "Page optimization", "Monthly reporting"], true),
  online("facebook-ads", "Facebook Ads", "Digital Marketing", "Campaign strategy, audience testing, creatives, and conversion tracking for Meta campaigns.", serviceImages.ads, ["Audience research", "Campaign setup", "Performance optimization"]),
  online("instagram-ads", "Instagram Ads", "Digital Marketing", "High-impact Reels, Stories, and feed ad campaigns built for attention and conversion.", serviceImages.marketing, ["Creative direction", "Story placements", "Weekly optimization"]),
  online("tiktok-ads", "TikTok Ads", "Digital Marketing", "Short-form performance campaigns with creator-style creative and testing loops.", serviceImages.ads, ["Creative scripts", "Pixel setup", "Trend-aligned testing"]),
  online("google-ads", "Google Ads", "Digital Marketing", "Search, Display, and remarketing campaigns managed with measurable acquisition goals.", serviceImages.ads, ["Keyword mapping", "Conversion tracking", "Bid optimization"]),
  online("branding-strategy", "Branding Strategy", "Digital Marketing", "Positioning, messaging, brand voice, and market architecture for long-term growth.", serviceImages.business, ["Brand audit", "Positioning map", "Messaging system"], true),
  online("seo-optimization", "SEO Optimization", "Digital Marketing", "Technical, content, and local SEO improvements for stronger organic visibility.", serviceImages.marketing, ["SEO audit", "On-page fixes", "Content roadmap"]),
  online("email-marketing", "Email Marketing", "Digital Marketing", "Newsletter, automation, and campaign flows that convert leads into customers.", serviceImages.marketing, ["Automation flows", "Template design", "A/B testing"]),
  online("community-management", "Community Management", "Digital Marketing", "Professional moderation, engagement, and support for social communities.", serviceImages.marketing, ["Comment handling", "Inbox support", "Community reporting"]),
  online("influencer-marketing", "Influencer Marketing", "Digital Marketing", "Creator sourcing, campaign planning, and performance tracking for influence campaigns.", serviceImages.marketing, ["Creator shortlist", "Brief management", "Campaign reporting"]),

  online("logo-design", "Logo Design", "Design Services", "Premium logo concepts with refined typography, iconography, and brand usage guidance.", serviceImages.design, ["3 concept directions", "Vector files", "Usage guide"]),
  online("brand-identity", "Brand Identity", "Design Services", "A complete identity system covering logo, colors, typography, and brand assets.", serviceImages.design, ["Visual system", "Brand guidelines", "Social templates"], true),
  online("ui-ux-design", "UI/UX Design", "Design Services", "Product interface design with wireframes, polished screens, and responsive flows.", serviceImages.design, ["User flows", "Figma screens", "Interactive prototype"]),
  online("packaging-design", "Packaging Design", "Design Services", "Shelf-ready product packaging built for clarity, compliance, and visual impact.", serviceImages.design, ["Packaging concept", "Print-ready files", "Mockups"]),
  online("motion-graphics", "Motion Graphics", "Design Services", "Animated brand assets, explainers, social loops, and product visuals.", serviceImages.design, ["Storyboard", "Animation", "Export formats"]),
  online("video-editing", "Video Editing", "Design Services", "Clean edits for ads, explainers, events, YouTube, and short-form campaigns.", serviceImages.design, ["Edit timeline", "Sound polish", "Captions"]),
  online("thumbnail-design", "Thumbnail Design", "Design Services", "High-click thumbnail designs for YouTube, courses, ads, and social campaigns.", serviceImages.design, ["3 variations", "Readable typography", "Export packs"]),
  online("social-media-posts-design", "Social Media Posts Design", "Design Services", "Modern post packs for Instagram, Facebook, LinkedIn, and TikTok covers.", serviceImages.design, ["Post templates", "Story templates", "Editable files"]),
  online("print-design", "Print Design", "Design Services", "Flyers, brochures, catalogs, business cards, and print-ready marketing material.", serviceImages.print, ["Layout design", "Print specs", "Final exports"]),

  online("website-development", "Website Development", "Development Services", "Modern responsive websites with fast performance, clean structure, and conversion-focused UI.", serviceImages.development, ["Responsive build", "CMS-ready structure", "SEO basics"], true),
  online("shopify-development", "Shopify Development", "Development Services", "Online stores, theme customization, product setup, and conversion optimization.", serviceImages.commerce, ["Theme setup", "Product pages", "Payment configuration"]),
  online("mobile-app-development", "Mobile App Development", "Development Services", "Mobile app planning, UI, and development workflows for iOS and Android experiences.", serviceImages.development, ["App architecture", "UI screens", "Release guidance"]),
  online("saas-platforms", "SaaS Platforms", "Development Services", "Subscription-ready platforms, dashboards, auth, and scalable product foundations.", serviceImages.development, ["Auth system", "Dashboard UI", "Data model"]),
  online("custom-dashboards", "Custom Dashboards", "Development Services", "Operational dashboards for sales, support, orders, analytics, and team workflows.", serviceImages.development, ["Metrics cards", "Data tables", "Role views"]),
  online("api-integration", "API Integration", "Development Services", "Connect platforms, automate workflows, and sync data between your business tools.", serviceImages.development, ["API mapping", "Webhook setup", "Testing"]),
  online("ai-automation", "AI Automation", "Development Services", "AI-assisted workflows that reduce manual operations across support, marketing, and sales.", serviceImages.ai, ["Workflow design", "Prompt systems", "Automation testing"], true),
  online("ecommerce-stores", "E-commerce Stores", "Development Services", "Full e-commerce builds with product organization, checkout flows, and analytics.", serviceImages.commerce, ["Catalog setup", "Checkout flow", "Analytics"]),
  online("landing-pages", "Landing Pages", "Development Services", "Fast landing pages for campaigns, product launches, and lead generation.", serviceImages.development, ["Hero design", "CTA strategy", "Lead capture"]),
  online("maintenance-support", "Maintenance & Support", "Development Services", "Ongoing technical support, updates, performance checks, and fixes.", serviceImages.development, ["Bug fixes", "Monthly updates", "Monitoring"]),

  online("consulting", "Consulting", "Business Services", "Business, marketing, and operational consulting with practical action plans.", serviceImages.business, ["Audit", "Strategy session", "Action plan"]),
  online("market-research", "Market Research", "Business Services", "Market, competitor, and customer research for expansion decisions.", serviceImages.business, ["Competitor map", "Customer insights", "Opportunity report"]),
  online("business-strategy", "Business Strategy", "Business Services", "Growth planning, offer architecture, and operational direction for scaling companies.", serviceImages.business, ["Growth roadmap", "Offer strategy", "Execution plan"], true),
  online("crm-setup", "CRM Setup", "Business Services", "CRM pipeline, lead tracking, automations, and team process setup.", serviceImages.business, ["Pipeline setup", "Lead stages", "Automation rules"]),
  online("automation-systems", "Automation Systems", "Business Services", "Automate internal workflows, notifications, approvals, and reporting.", serviceImages.ai, ["Workflow audit", "Automation setup", "Documentation"]),
  online("customer-support-systems", "Customer Support Systems", "Business Services", "Support inboxes, ticketing workflows, knowledge bases, and service quality systems.", serviceImages.business, ["Ticket setup", "Knowledge base", "SLA workflow"]),

  online("ai-chatbots", "AI Chatbots", "AI Services", "Smart website and support chatbots trained on your business information.", serviceImages.ai, ["Knowledge setup", "Conversation flows", "Handoff rules"], true),
  online("ai-assistants", "AI Assistants", "AI Services", "Custom assistants for internal teams, sales, support, and operations.", serviceImages.ai, ["Use-case design", "Tool setup", "Testing"]),
  online("ai-marketing-systems", "AI Marketing Systems", "AI Services", "AI-assisted content, ad iteration, and marketing operations systems.", serviceImages.ai, ["Content engine", "Campaign prompts", "Review workflow"]),
  online("ai-content-generation", "AI Content Generation", "AI Services", "Structured content production for blogs, ads, social posts, and newsletters.", serviceImages.ai, ["Content calendar", "Brand voice", "Output templates"]),
  online("workflow-automation", "Workflow Automation", "AI Services", "Automated workflows that connect apps, data, and decisions.", serviceImages.ai, ["Workflow map", "Integration", "Monitoring"]),

  offline("security-systems-installation", "Security Systems Installation", "Security & Technology", "Design and installation coordination for physical security systems.", serviceImages.security, ["Site brief", "Equipment planning", "Installation coordination"]),
  offline("cctv-surveillance", "CCTV Surveillance", "Security & Technology", "Camera planning, surveillance coverage, and installation coordination.", serviceImages.security, ["Camera map", "Recording plan", "Remote access guidance"]),
  offline("smart-home-systems", "Smart Home Systems", "Security & Technology", "Smart controls, sensors, lighting, and connected home setup.", serviceImages.security, ["Device planning", "Automation scenes", "Setup support"]),
  offline("audio-systems", "Audio Systems", "Security & Technology", "Commercial or private audio system planning and installation coordination.", serviceImages.security, ["Audio zones", "Equipment list", "Setup support"]),
  offline("video-conference-systems", "Video Conference Systems", "Security & Technology", "Meeting room video, audio, display, and network setup.", serviceImages.security, ["Room audit", "Hardware plan", "Installation"]),
  offline("network-installation", "Network Installation", "Security & Technology", "Structured network setup for offices, stores, and operational sites.", serviceImages.security, ["Network map", "Cabling plan", "Router setup"]),
  offline("website-creation-offline", "Website Creation", "IT & Communication", "Local business website planning and launch support by country.", serviceImages.development, ["Local discovery", "Site build", "Launch support"]),
  offline("website-maintenance-offline", "Website Maintenance", "IT & Communication", "Maintenance and updates for existing websites.", serviceImages.development, ["Content updates", "Technical fixes", "Performance checks"]),
  offline("it-support", "IT Support", "IT & Communication", "Business IT support for setup, troubleshooting, and operations.", serviceImages.security, ["Issue review", "Remote support", "On-site scheduling"]),
  offline("server-installation", "Server Installation", "IT & Communication", "Server setup, network planning, backups, and access configuration.", serviceImages.security, ["Server planning", "Installation", "Security basics"]),
  offline("language-teaching", "Language Teaching", "Education", "Language learning and training coordination for professionals and teams.", serviceImages.education, ["Level review", "Learning path", "Training plan"]),
  offline("professional-training", "Professional Training", "Education", "Corporate and technical training programs tailored to team needs.", serviceImages.education, ["Needs audit", "Training modules", "Certification plan"]),
  offline("advertising-printing", "Advertising Printing", "Printing & Marketing", "Advertising print production for campaigns and local visibility.", serviceImages.print, ["Print brief", "Material choice", "Production coordination"]),
  offline("promotional-materials", "Promotional Materials", "Printing & Marketing", "Branded merchandise, flyers, displays, and event materials.", serviceImages.print, ["Product selection", "Brand layout", "Delivery plan"]),
  offline("large-format-printing", "Large Format Printing", "Printing & Marketing", "Banners, signage, large displays, and outdoor print coordination.", serviceImages.print, ["Format planning", "Print specs", "Installation option"]),
  offline("packaging-printing", "Packaging Printing", "Printing & Marketing", "Printed packaging coordination for products and campaigns.", serviceImages.print, ["Packaging format", "Artwork review", "Production"]),
  offline("international-trade", "International Trade", "Import / Export", "Trade support for sourcing, import/export preparation, and market connection.", serviceImages.business, ["Trade brief", "Country route", "Partner matching"]),
  offline("product-importation", "Product Importation", "Import / Export", "Import planning, product sourcing, and supplier coordination.", serviceImages.logistics, ["Product specs", "Supplier search", "Logistics review"]),
  offline("export-services", "Export Services", "Import / Export", "Export preparation, buyer targeting, and operational coordination.", serviceImages.logistics, ["Product audit", "Buyer map", "Export plan"]),
  offline("global-sourcing", "Global Sourcing", "Import / Export", "Find and qualify suppliers for products, components, and trade opportunities.", serviceImages.logistics, ["Sourcing brief", "Supplier shortlist", "Risk review"]),
  offline("food-distribution", "Food Distribution", "Commerce", "Distribution support for food products and commercial channels.", serviceImages.commerce, ["Product review", "Channel mapping", "Distribution plan"]),
  offline("beauty-products", "Beauty Products", "Commerce", "Commercial support for beauty products and brand distribution.", serviceImages.commerce, ["Catalog review", "Market targeting", "Channel support"]),
  offline("parapharmaceutical-products", "Parapharmaceutical Products", "Commerce", "Commercial coordination for parapharmaceutical and wellness product lines.", serviceImages.commerce, ["Product review", "Compliance notes", "Distribution support"]),
  offline("cosmetics", "Cosmetics", "Commerce", "Market and distribution support for cosmetics brands and products.", serviceImages.commerce, ["Brand positioning", "Channel map", "Launch plan"]),
  offline("health-equipment", "Health Equipment", "Commerce", "Sourcing and commercial coordination for health-related equipment.", serviceImages.commerce, ["Equipment brief", "Supplier review", "Delivery planning"]),
  offline("textile-production", "Textile Production", "Commerce", "Textile sourcing, production planning, and commercial coordination.", serviceImages.commerce, ["Material brief", "Supplier shortlist", "Production schedule"]),
  offline("hairdressing-equipment", "Hairdressing Equipment", "Commerce", "Sourcing and distribution support for salon and hairdressing equipment.", serviceImages.commerce, ["Equipment list", "Supplier search", "Quote review"]),
  offline("transport-services", "Transport Services", "Transport", "Transport coordination for personal, commercial, and operational needs.", serviceImages.logistics, ["Route brief", "Schedule", "Coordination"]),
  offline("logistics", "Logistics", "Transport", "Logistics planning, delivery coordination, and operational transport support.", serviceImages.logistics, ["Logistics map", "Partner matching", "Tracking plan"]),
  offline("delivery-services", "Delivery Services", "Transport", "Delivery coordination and dispatch planning for business needs.", serviceImages.logistics, ["Delivery zone", "Frequency plan", "Support workflow"]),
  offline("plumbing", "Plumbing", "Home Maintenance", "Country-based plumbing coordination for homes, offices, retail spaces, and facilities.", serviceImages.maintenance, ["Leak inspection", "Repair planning", "On-site scheduling"]),
  offline("carpentry", "Carpentry", "Home & Construction", "Custom woodwork, doors, fixtures, repairs, and build-out coordination.", serviceImages.construction, ["Measurement brief", "Material planning", "Installation coordination"]),
  offline("electrical-work", "Electrical Work", "Home Maintenance", "Electrical repair, installation, lighting, and safety coordination for properties and businesses.", serviceImages.maintenance, ["Safety brief", "Load review", "Certified technician matching"]),
  offline("painting", "Painting", "Interior & Exterior", "Interior and exterior painting planning with surface preparation, color guidance, and execution scheduling.", serviceImages.interiors, ["Color planning", "Surface prep", "Site execution"]),
  offline("construction", "Construction", "Home & Construction", "Construction coordination for small builds, commercial improvements, and operational spaces.", serviceImages.construction, ["Scope review", "Material estimate", "Project coordination"]),
  offline("renovation", "Renovation", "Home & Construction", "Renovation planning and execution coordination for residential, retail, and office spaces.", serviceImages.interiors, ["Site audit", "Budget estimate", "Milestone tracking"], ["Morocco", "France"]),
  offline("cleaning", "Cleaning", "General Services", "Professional cleaning coordination for homes, offices, stores, and post-work sites.", serviceImages.maintenance, ["Cleaning scope", "Team scheduling", "Quality follow-up"]),
  offline("interior-design", "Interior Design", "Interior & Exterior", "Functional and premium interior planning for homes, offices, hospitality, and retail environments.", serviceImages.interiors, ["Moodboard", "Space planning", "Vendor coordination"]),
  offline("air-conditioning", "Air Conditioning", "Home Maintenance", "AC installation, maintenance, repair, and replacement coordination by country.", serviceImages.maintenance, ["Equipment review", "Installation planning", "Maintenance visits"]),
  offline("flooring", "Flooring", "Interior & Exterior", "Flooring installation and renovation coordination for tile, wood, laminate, and commercial surfaces.", serviceImages.construction, ["Surface review", "Material guidance", "Installation schedule"]),
  offline("welding", "Welding", "Home & Construction", "Metalwork, repair, gates, structures, and custom welding coordination.", serviceImages.construction, ["Technical brief", "Material review", "Fabrication scheduling"]),
  offline("gardening", "Gardening", "Interior & Exterior", "Garden setup, maintenance, outdoor improvement, and landscape coordination.", serviceImages.interiors, ["Site review", "Planting plan", "Maintenance schedule"]),
  offline("home-repair", "Home Repair", "Home Maintenance", "General home repair coordination across plumbing, fixtures, doors, walls, and small technical tasks.", serviceImages.maintenance, ["Issue triage", "Technician matching", "Repair follow-up"]),
  offline("moving-services", "Moving Services", "Transport", "Moving, packing, local transport, and relocation coordination for homes and businesses.", serviceImages.logistics, ["Move scope", "Route planning", "Team coordination"]),
  offline("technical-services", "Technical Services", "General Services", "Technical support, troubleshooting, and operational assistance.", serviceImages.security, ["Problem review", "Action plan", "Execution"]),
  offline("installation-services", "Installation Services", "General Services", "Installation coordination for equipment, systems, and business sites.", serviceImages.security, ["Site info", "Installation brief", "Schedule"]),
  offline("maintenance-services", "Maintenance Services", "General Services", "Maintenance coordination for systems, equipment, and business assets.", serviceImages.security, ["Issue report", "Priority review", "Maintenance plan"]),
  {
    slug: "rental-services",
    title: "Rental Services",
    type: "rental",
    category: "Rental",
    description: "A dedicated rental ecosystem for property, vehicle, and equipment needs powered through Rentiliya.",
    image: serviceImages.rental,
    priceFrom: "Rentiliya",
    delivery: "External platform",
    countries: ["Morocco", "France", "Mauritania"],
    features: ["Integrated rental redirect", "Dedicated rental experience", "Professional request handling"],
    benefits: ["Specialized rental platform", "Fast discovery", "Clear external journey"],
    process: ["Open rental service", "Continue to Rentiliya", "Browse rental offers"],
    faqs: [{ q: "Where does this service open?", a: "Rental Services redirects to https://rentiliya.com." }],
    externalUrl: "https://rentiliya.com",
    popular: true,
  },
];

export const supportedCountries: Country[] = ["Morocco", "France", "Mauritania"];

export const onlineCategories = [
  "Digital Marketing",
  "Design Services",
  "Development Services",
  "Business Services",
  "AI Services",
] as const;

export const offlineCategories = [
  "Security & Technology",
  "IT & Communication",
  "Education",
  "Printing & Marketing",
  "Import / Export",
  "Commerce",
  "Transport",
  "General Services",
  "Home & Construction",
  "Home Maintenance",
  "Interior & Exterior",
] as const;

export function getServiceBySlug(slug: string) {
  return catalogServices.find((service) => service.slug === slug);
}

export function getRelatedServices(service: CatalogService, limit = 3) {
  return catalogServices
    .filter((item) => item.slug !== service.slug && (item.category === service.category || item.type === service.type))
    .slice(0, limit);
}

export function getServicesByType(type: ServiceType) {
  return catalogServices.filter((service) => service.type === type);
}

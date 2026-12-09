import axios from 'axios';
import Parser from 'rss-parser';
import { Article } from '../models/Article.js';
import { getDBStatus } from '../config/db.js';

const parser = new Parser({
  timeout: 3000,
  headers: {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) NewsLens-AI/1.0',
    'Accept': 'application/rss+xml, application/xml, text/xml',
  },
  customFields: {
    item: [
      ['media:content', 'mediaContent', { keepArray: false }],
      ['enclosure', 'enclosure'],
      ['content:encoded', 'contentEncoded'],
      ['dc:creator', 'creator'],
    ],
  },
});

const topicParser = new Parser({
  timeout: 2800,
  headers: {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) NewsLens-AI/1.0',
    'Accept': 'application/rss+xml, application/xml, text/xml',
  },
});

// Cache map with timestamp & in-flight deduplication
const cache = new Map();
const topicCache = new Map();
const topicMediaCache = new Map();
const inFlightFetches = new Map();
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const COLD_START_WAIT_MS = 2200; // Never block a user request >2.2s waiting on slow RSS feeds

// Keyword definitions for all 17 Indian English News Beats
export const CATEGORY_KEYWORDS = {
  politics: ['politics', 'election', 'bjp', 'congress', 'modi', 'rahul gandhi', 'parliament', 'lok sabha', 'rajya sabha', 'vote', 'polling', 'political party', 'mla', 'mp'],
  business: ['business', 'quarterly revenue', 'earnings', 'commerce', 'export', 'corporate', 'acquisition', 'retail market', 'manufacturing pmi'],
  technology: ['tech', 'technology', 'artificial intelligence', 'semiconductor', 'cybersecurity', 'telecom', 'compute', 'hardware', '5g network', 'gadget', 'cloud computing'],
  sports: ['cricket', 'bcci', 'ipl', 'virat kohli', 'rohit sharma', 'cricket match', 'test series', 'football', 'tennis', 'olympics', 'world cup', 'athletics', 'wicket', 'hockey', 'badminton'],
  entertainment: ['bollywood', 'tollywood', 'cinema', 'box office', 'actor', 'actress', 'movie trailer', 'film festival', 'web series', 'ott release', 'celebrity'],
  education: ['exam', 'cbse', 'university', 'ugc', 'college', 'school', 'student admission', 'syllabus', 'board results', 'neet', 'jee exam', 'scholarship', 'academic'],
  health: ['health', 'medical', 'hospital', 'disease', 'vaccine', 'cancer care', 'aiims', 'nutrition', 'medicine', 'patient', 'wellness', 'surgery', 'pharma'],
  science: ['science', 'isro', 'space exploration', 'nasa', 'satellite launch', 'physics', 'astronomy', 'rocket', 'gaganyaan', 'chandrayaan', 'quantum computer'],
  world: ['geopolitics', 'global trade', 'international relations', 'united states', 'china', 'russia', 'united nations', 'diplomacy', 'foreign policy', 'european union'],
  finance: ['finance', 'sensex', 'nifty', 'reserve bank', 'rbi repo rate', 'stock market', 'rupee exchange', 'inflation cpi', 'mutual fund', 'sebi', 'equities'],
  automobile: ['automobile', 'electric vehicle', 'ev sales', 'car model', 'suv', 'tata motors', 'maruti suzuki', 'hyundai', 'mahindra auto', 'hybrid vehicle'],
  environment: ['environment', 'climate change', 'pollution', 'aqi', 'solar energy', 'carbon emissions', 'green energy', 'forest conservation', 'clean energy', 'renewable capacity'],
  crime: ['crime', 'police custody', 'cbi probe', 'ed raid', 'financial fraud', 'court verdict', 'investigation agency', 'bail plea', 'cybercrime'],
  lifestyle: ['lifestyle', 'heritage tourism', 'culinary', 'fashion week', 'cultural travel', 'ayurvedic wellness', 'experiential travel'],
  startups: ['startup', 'founder', 'venture capital', 'unicorn startup', 'angel investor', 'seed funding', 'series a funding', 'series b', 'saas platform', 'tech incubator'],
  government: ['union government', 'cabinet approval', 'ministry', 'central minister', 'government scheme', 'pm yojana', 'legislative bill', 'governance reform', 'public administration'],
  agriculture: ['agriculture', 'farmer', 'kharif crop', 'rabi crop', 'msp procurement', 'monsoon harvest', 'kisan credit', 'fertilizer subsidy', 'irrigation', 'e-nam mandi'],
};

// Top 10 Indian Publishers Official Feeds covering all major beats
export const PUBLISHER_FEEDS = {
  'Times of India': [
    { url: 'https://timesofindia.indiatimes.com/rssfeedstopstories.cms', category: 'General' },
    { url: 'https://timesofindia.indiatimes.com/rssfeeds/-2128936835.cms', category: 'Politics' },
    { url: 'https://timesofindia.indiatimes.com/rssfeeds/1898055.cms', category: 'Technology' },
    { url: 'https://timesofindia.indiatimes.com/rssfeeds/1898052.cms', category: 'Business' },
    { url: 'https://timesofindia.indiatimes.com/rssfeeds/4719148.cms', category: 'Sports' },
    { url: 'https://timesofindia.indiatimes.com/rssfeeds/1081479906.cms', category: 'Entertainment' },
    { url: 'https://timesofindia.indiatimes.com/rssfeeds/913168846.cms', category: 'Education' },
    { url: 'https://timesofindia.indiatimes.com/rssfeeds/3908999.cms', category: 'Health' },
    { url: 'https://timesofindia.indiatimes.com/rssfeeds/-2128672765.cms', category: 'Science' },
    { url: 'https://timesofindia.indiatimes.com/rssfeeds/296589292.cms', category: 'World' },
    { url: 'https://timesofindia.indiatimes.com/rssfeeds/74317216.cms', category: 'Automobile' },
    { url: 'https://timesofindia.indiatimes.com/rssfeeds/2647163.cms', category: 'Environment' },
    { url: 'https://timesofindia.indiatimes.com/rssfeeds/2886704.cms', category: 'Lifestyle' },
  ],
  'The Hindu': [
    { url: 'https://www.thehindu.com/news/national/feeder/default.rss', category: 'Politics' },
    { url: 'https://www.thehindu.com/business/feeder/default.rss', category: 'Business' },
    { url: 'https://www.thehindu.com/sci-tech/technology/feeder/default.rss', category: 'Technology' },
    { url: 'https://www.thehindu.com/sport/feeder/default.rss', category: 'Sports' },
    { url: 'https://www.thehindu.com/entertainment/feeder/default.rss', category: 'Entertainment' },
    { url: 'https://www.thehindu.com/sci-tech/science/feeder/default.rss', category: 'Science' },
  ],
  'NDTV': [
    { url: 'https://feeds.feedburner.com/ndtvnews-top-stories', category: 'General' },
    { url: 'https://feeds.feedburner.com/ndtvprofit-latest', category: 'Business' },
    { url: 'https://feeds.feedburner.com/gadgets360-latest', category: 'Technology' },
    { url: 'https://feeds.feedburner.com/ndtvsports-latest', category: 'Sports' },
    { url: 'https://feeds.feedburner.com/ndtvmovies-latest', category: 'Entertainment' },
  ],
  'The Indian Express': [
    { url: 'https://indianexpress.com/feed/', category: 'General' },
    { url: 'https://indianexpress.com/section/technology/feed/', category: 'Technology' },
    { url: 'https://indianexpress.com/section/business/feed/', category: 'Business' },
    { url: 'https://indianexpress.com/section/sports/feed/', category: 'Sports' },
    { url: 'https://indianexpress.com/section/entertainment/feed/', category: 'Entertainment' },
    { url: 'https://indianexpress.com/section/education/feed/', category: 'Education' },
    { url: 'https://indianexpress.com/section/world/feed/', category: 'World' },
  ],
  'India Today': [
    { url: 'https://www.indiatoday.in/rss/1206584', category: 'General' },
    { url: 'https://www.indiatoday.in/rss/1206577', category: 'Technology' },
    { url: 'https://www.indiatoday.in/rss/1206550', category: 'Sports' },
  ],
  'Hindustan Times': [
    { url: 'https://www.hindustantimes.com/feeds/rss/india-news/rssfeed.xml', category: 'Politics' },
    { url: 'https://www.hindustantimes.com/feeds/rss/business/rssfeed.xml', category: 'Business' },
    { url: 'https://www.hindustantimes.com/feeds/rss/cricket/rssfeed.xml', category: 'Sports' },
    { url: 'https://www.hindustantimes.com/feeds/rss/education/rssfeed.xml', category: 'Education' },
  ],
  'Economic Times': [
    { url: 'https://economictimes.indiatimes.com/rssfeedstopstories.cms', category: 'Finance' },
    { url: 'https://economictimes.indiatimes.com/tech/rssfeedstopstories.cms', category: 'Technology' },
    { url: 'https://economictimes.indiatimes.com/small-biz/startups/rssfeedstopstories.cms', category: 'Startups' },
    { url: 'https://economictimes.indiatimes.com/news/economy/agriculture/rssfeedstopstories.cms', category: 'Agriculture' },
  ],
  'Business Standard': [
    { url: 'https://www.business-standard.com/rss/latest.rss', category: 'Business' },
    { url: 'https://www.business-standard.com/rss/finance-103.rss', category: 'Finance' },
  ],
  'Moneycontrol': [
    { url: 'https://www.moneycontrol.com/rss/latestnews.xml', category: 'Finance' },
    { url: 'https://www.moneycontrol.com/rss/business.xml', category: 'Business' },
  ],
  'Mint': [
    { url: 'https://www.livemint.com/rss/news', category: 'Business' },
    { url: 'https://www.livemint.com/rss/technology', category: 'Technology' },
  ],
};

// Seed pool covering all 17 categories guaranteed
export const SEED_INDIAN_ARTICLES = [
  {
    id: 'seed-pol-1',
    title: 'Parliament Winter Session: Key Bills on Judicial Reforms & Digital Governance Introduced',
    description: 'Lok Sabha commences discussions on structural judicial appointments, procedural transparency, and modern digital registries.',
    content: 'Parliamentary proceedings commenced with lawmakers deliberating comprehensive legislative amendments aimed at fast-tracking commercial dispute resolutions and institutionalizing digital case registries across subordinate state courts.',
    url: 'https://www.thehindu.com/news/national/parliament-session-judicial-reforms',
    imageUrl: 'https://images.unsplash.com/photo-1541872703-74c5e44368f9?w=800&auto=format&fit=crop&q=80',
    publisher: 'The Hindu',
    category: 'Politics',
    publishedAt: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
    author: 'Parliament Bureau',
  },
  {
    id: 'seed-biz-1',
    title: 'Indian Manufacturing Index Surges to 16-Year Peak Fueled by Capital Investments',
    description: 'Domestic and export orders register double-digit expansion, lifting industrial output across automotive, precision tools, and textiles.',
    content: 'The benchmark purchasing managers index for Indian manufacturing accelerated to its strongest reading in over a decade and a half. Substantial domestic order books and expanding supply chains have driven accelerated capacity utilization.',
    url: 'https://economictimes.indiatimes.com/news/economy/manufacturing-pmi-record',
    imageUrl: 'https://images.unsplash.com/photo-1526304640581-d334cdbbf45e?w=800&auto=format&fit=crop&q=80',
    publisher: 'Economic Times',
    category: 'Business',
    publishedAt: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
    author: 'ET Bureau',
  },
  {
    id: 'seed-tech-1',
    title: 'India Unveils Sovereign Quantum & High-Throughput AI Compute Cluster in Bengaluru',
    description: 'Ministry of Electronics & IT provides high-capacity GPU clusters for indigenous startups, academic labs, and healthcare models.',
    content: 'Under the national sovereign AI initiative, the central administration has inaugurated advanced high-throughput compute infrastructure in Bengaluru. The hub aims to empower domestic developers with zero-egress data privacy.',
    url: 'https://timesofindia.indiatimes.com/technology/tech-news/sovereign-ai-compute-inauguration',
    imageUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=80',
    publisher: 'Times of India',
    category: 'Technology',
    publishedAt: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
    author: 'TOI Tech Desk',
  },
  {
    id: 'seed-spt-1',
    title: 'BCCI Announces Squad for Upcoming Border-Gavaskar Trophy & WTC Finals Campaign',
    description: 'Selectors name balanced pace attack and experienced middle order for the critical five-Test international series in Australia.',
    content: 'The Board of Control for Cricket in India (BCCI) selection panel announced an eighteen-member touring party. Spearheaded by Jasprit Bumrah and seasoned top-order stalwarts, the squad emphasizes fast-bowling all-rounders suited for Australian hard decks.',
    url: 'https://indianexpress.com/article/sports/cricket/india-test-squad-australia-tour',
    imageUrl: 'https://images.unsplash.com/photo-1531415074868-036b107e775a?w=800&auto=format&fit=crop&q=80',
    publisher: 'The Indian Express',
    category: 'Sports',
    publishedAt: new Date(Date.now() - 75 * 60 * 1000).toISOString(),
    author: 'Express Sports Desk',
  },
  {
    id: 'seed-ent-1',
    title: 'National Film Awards Ceremony Celebrates Cinematic Mastery Across Regional Languages',
    description: 'Critically acclaimed works from Malayalam, Tamil, Hindi, and Kannada industries sweep prestigious honors in New Delhi.',
    content: 'The President of India conferred the annual National Film Awards recognizing groundbreaking story craft and technical cinematography. Directors and lead performers underscored the global appetite for authentic indigenous regional cinema.',
    url: 'https://www.ndtv.com/entertainment/national-film-awards-ceremony-winners',
    imageUrl: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=800&auto=format&fit=crop&q=80',
    publisher: 'NDTV',
    category: 'Entertainment',
    publishedAt: new Date(Date.now() - 90 * 60 * 1000).toISOString(),
    author: 'NDTV Cinema Desk',
  },
  {
    id: 'seed-edu-1',
    title: 'UGC & CBSE Release Revised Curriculum Guidelines Emphasizing AI & Skill Literacy',
    description: 'Higher education institutions and secondary schools prepare to integrate hands-on coding, ethics, and vocational electives.',
    content: 'In alignment with the National Education Policy, regulatory bodies have notified updated semester frameworks incorporating applied data skills, vernacular pedagogy, and continuous experiential evaluations over rote examinations.',
    url: 'https://timesofindia.indiatimes.com/education/ugc-cbse-revised-curriculum-framework',
    imageUrl: 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=800&auto=format&fit=crop&q=80',
    publisher: 'Times of India',
    category: 'Education',
    publishedAt: new Date(Date.now() - 105 * 60 * 1000).toISOString(),
    author: 'TOI Education Team',
  },
  {
    id: 'seed-hlth-1',
    title: 'AIIMS & ICMR Launch Indigenous Tele-Robotic Surgery Network for Rural Districts',
    description: 'Specialists in metropolitan centers perform guided low-latency procedures across remote district healthcare facilities.',
    content: 'The Indian Council of Medical Research unveiled low-latency robotic surgery terminals linking tertiary referral institutes with district general hospitals, expanding access to life-saving cardiovascular and oncology interventions.',
    url: 'https://www.thehindu.com/sci-tech/health/aiims-icmr-telerobotic-surgery-launch',
    imageUrl: 'https://images.unsplash.com/photo-1538108149393-fbbd81895907?w=800&auto=format&fit=crop&q=80',
    publisher: 'The Hindu',
    category: 'Health',
    publishedAt: new Date(Date.now() - 120 * 60 * 1000).toISOString(),
    author: 'Health Bureau',
  },
  {
    id: 'seed-sci-1',
    title: 'ISRO Completes Qualification Tests for Gaganyaan Crew Escape Systems at Sriharikota',
    description: 'Supersonic flight abort demonstration modules clear extreme aerodynamic stress sequences ahead of uncrewed mission.',
    content: 'The Indian Space Research Organisation verified all performance criteria for the crew escape thrusters and high-altitude drogue parachute deployments, marking a milestone for India\'s human spaceflight program.',
    url: 'https://www.thehindu.com/sci-tech/science/isro-gaganyaan-flight-abort-test-update',
    imageUrl: 'https://images.unsplash.com/photo-1517976487502-57492c300c3b?w=800&auto=format&fit=crop&q=80',
    publisher: 'The Hindu',
    category: 'Science',
    publishedAt: new Date(Date.now() - 135 * 60 * 1000).toISOString(),
    author: 'Science Team',
  },
  {
    id: 'seed-wld-1',
    title: 'India Champions Global South Priorities at United Nations Climate & Trade Summit',
    description: 'External Affairs delegates advocate for equitable green technology transfers and reformed multilateral financing architecture.',
    content: 'Addressing high-level plenary sessions in Geneva, Indian diplomats reiterated the necessity of climate finance accountability and non-discriminatory supply chain agreements protecting developing economies.',
    url: 'https://indianexpress.com/article/world/india-un-climate-trade-summit-priorities',
    imageUrl: 'https://images.unsplash.com/photo-1526778548025-fa2f459cd5c1?w=800&auto=format&fit=crop&q=80',
    publisher: 'The Indian Express',
    category: 'World',
    publishedAt: new Date(Date.now() - 150 * 60 * 1000).toISOString(),
    author: 'Diplomatic Correspondent',
  },
  {
    id: 'seed-fin-1',
    title: 'Reserve Bank of India Keeps Repo Rate Steady Amid Sustained Inflation Moderation',
    description: 'Monetary Policy Committee cites steady consumer price index prints and strong bank credit growth in unanimous decision.',
    content: 'The Monetary Policy Committee voted to retain benchmark lending rates, forecasting inflation to stay within the targeted 4% corridor while private capital expenditure and services activity maintain robust expansion.',
    url: 'https://economictimes.indiatimes.com/news/economy/policy/rbi-monetary-policy-decision',
    imageUrl: 'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?w=800&auto=format&fit=crop&q=80',
    publisher: 'Economic Times',
    category: 'Finance',
    publishedAt: new Date(Date.now() - 165 * 60 * 1000).toISOString(),
    author: 'Banking Desk',
  },
  {
    id: 'seed-auto-1',
    title: 'Indian EV Sales Cross 2 Million Milestone Driven by Localized Battery Manufacturing',
    description: 'Automakers expand charging corridors and introduce fast-charging electric two-wheelers and commercial fleet vehicles.',
    content: 'Domestic electric vehicle registrations achieved unprecedented momentum over the past four quarters. PLI incentives for lithium cell assembly have driven significant price parity with internal combustion alternatives.',
    url: 'https://timesofindia.indiatimes.com/auto/electric-vehicles-sales-milestone-india',
    imageUrl: 'https://images.unsplash.com/photo-1563720223185-11003d516935?w=800&auto=format&fit=crop&q=80',
    publisher: 'Times of India',
    category: 'Automobile',
    publishedAt: new Date(Date.now() - 180 * 60 * 1000).toISOString(),
    author: 'TOI Auto Desk',
  },
  {
    id: 'seed-env-1',
    title: 'India Adds 22 GW of Renewable Solar & Wind Capacity, Surpassing Clean Energy Targets',
    description: 'Massive solar parks in Rajasthan and offshore wind projects in Tamil Nadu accelerate zero-emission power generation.',
    content: 'Official notifications from the Ministry of New and Renewable Energy confirmed that non-fossil fuel electricity now constitutes over 45% of India\'s total installed capacity, well ahead of the COP28 pledge timeline.',
    url: 'https://www.hindustantimes.com/india-news/renewable-energy-solar-wind-capacity-record',
    imageUrl: 'https://images.unsplash.com/photo-1509391365360-2e959784a276?w=800&auto=format&fit=crop&q=80',
    publisher: 'Hindustan Times',
    category: 'Environment',
    publishedAt: new Date(Date.now() - 195 * 60 * 1000).toISOString(),
    author: 'Environment Bureau',
  },
  {
    id: 'seed-crm-1',
    title: 'Supreme Court Issues Landmark Guidelines for Digital Evidence Handling in Cyber Cases',
    description: 'Apex court establishes strict verification chains of custody to prevent digital tampering and protect procedural justice.',
    content: 'A constitutional bench ruled that digital forensic evidence must comply with cryptographically certified integrity protocols during seizure and presentation, establishing standardized safeguards for cybercrime trials.',
    url: 'https://indianexpress.com/article/india/supreme-court-digital-evidence-cyber-ruling',
    imageUrl: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=800&auto=format&fit=crop&q=80',
    publisher: 'The Indian Express',
    category: 'Crime',
    publishedAt: new Date(Date.now() - 210 * 60 * 1000).toISOString(),
    author: 'Legal Correspondent',
  },
  {
    id: 'seed-lfe-1',
    title: 'Heritage Tourism in Rajasthan & Kerala Records Inflow of Global Cultural Travelers',
    description: 'Eco-resorts, artisan craft villages, and traditional wellness retreats experience unprecedented bookings across tier-2 circuits.',
    content: 'Travel sector analytics reveal surging preference for sustainable experiential getaways. Revitalized heritage havelis and backwater homestays have created robust seasonal livelihoods for local weaving and culinary communities.',
    url: 'https://timesofindia.indiatimes.com/lifestyle/travel/heritage-tourism-boom-india',
    imageUrl: 'https://images.unsplash.com/photo-1524492412937-b28074a5d7da?w=800&auto=format&fit=crop&q=80',
    publisher: 'Times of India',
    category: 'Lifestyle',
    publishedAt: new Date(Date.now() - 225 * 60 * 1000).toISOString(),
    author: 'Travel & Living Desk',
  },
  {
    id: 'seed-stp-1',
    title: 'Indian DeepTech Startups Secure Over $1.2B in Funding for Robotics & Climate Innovation',
    description: 'Bengaluru, Hyderabad, and Gurugram lead venture funding turnaround focused on high-barrier intellectual property.',
    content: 'Venture capital deployment rebounded sharply with institutional investors backing domestic silicon design, space propulsion systems, and enterprise artificial intelligence platforms exhibiting proven unit margins.',
    url: 'https://www.livemint.com/startups/news/venture-capital-funding-rebound-india',
    imageUrl: 'https://images.unsplash.com/photo-1551836022-d5d88e9218df?w=800&auto=format&fit=crop&q=80',
    publisher: 'Mint',
    category: 'Startups',
    publishedAt: new Date(Date.now() - 240 * 60 * 1000).toISOString(),
    author: 'Startups Team',
  },
  {
    id: 'seed-gov-1',
    title: 'Government Expands Direct Benefit Transfers Across 320 Welfare Schemes with Micro-ATMs',
    description: 'Aadhaar-linked payment networks eliminate intermediary commissions and enhance rural financial inclusion.',
    content: 'Finance Ministry audit data demonstrates zero-leakage distribution of subsidized food, fertilizer, and agricultural income support, with over 98% of disbursements completed instantly into recipient savings accounts.',
    url: 'https://indianexpress.com/article/india/rural-employment-dbt-reform-analysis',
    imageUrl: 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=800&auto=format&fit=crop&q=80',
    publisher: 'The Indian Express',
    category: 'Government',
    publishedAt: new Date(Date.now() - 255 * 60 * 1000).toISOString(),
    author: 'Governance Desk',
  },
  {
    id: 'seed-agr-1',
    title: 'Kharif Harvest Yields Outperform Estimates; MSP Procurement Centers Open Nationwide',
    description: 'Favorable monsoon distribution boosts paddy, pulses, and oilseeds output as digital mandis streamline price discovery.',
    content: 'The Ministry of Agriculture notified commencement of minimum support price procurement across twelve major states. Digital weighing and direct account settlements under e-NAM have ensured transparent price realization for smallholder farmers.',
    url: 'https://economictimes.indiatimes.com/news/economy/agriculture/kharif-harvest-msp-procurement',
    imageUrl: 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?w=800&auto=format&fit=crop&q=80',
    publisher: 'Economic Times',
    category: 'Agriculture',
    publishedAt: new Date(Date.now() - 270 * 60 * 1000).toISOString(),
    author: 'Agri Business Team',
  },
  {
    id: 'seed-pol-2',
    title: 'Election Commission Announces Key Dates for Upcoming State Assembly Elections',
    description: 'Chief Election Commissioner outlines multi-phase polling schedules, model code enforcement, and digital voter tracking.',
    content: 'The Election Commission of India notified the polling schedule across three major legislative assemblies, deploying central paramilitary forces and webcasting across all critical polling booths.',
    url: 'https://timesofindia.indiatimes.com/india/assembly-elections-schedule-announcement',
    imageUrl: 'https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?w=800&auto=format&fit=crop&q=80',
    publisher: 'Times of India',
    category: 'Politics',
    publishedAt: new Date(Date.now() - 35 * 60 * 1000).toISOString(),
    author: 'TOI Politics Bureau',
  },
  {
    id: 'seed-biz-2',
    title: 'India Inks Bilateral Trade Pact with European EFTA Bloc Targeting $100 Billion Inflows',
    description: 'Historic agreement slashes tariffs on industrial machinery and precision goods while opening European markets for Indian pharmaceuticals.',
    content: 'Commerce and Industry Minister concluded negotiations with Switzerland, Norway, Iceland, and Liechtenstein. The landmark trade pact commits European enterprises to investing $100 billion over fifteen years.',
    url: 'https://www.business-standard.com/economy/news/india-efta-trade-agreement-investments',
    imageUrl: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=800&auto=format&fit=crop&q=80',
    publisher: 'Business Standard',
    category: 'Business',
    publishedAt: new Date(Date.now() - 50 * 60 * 1000).toISOString(),
    author: 'BS Trade Team',
  },
  {
    id: 'seed-tech-2',
    title: 'Semiconductor Fabrication Facility Breaks Ground in Dholera Special Investment Region',
    description: 'Tata Electronics and international partners commence construction on $11 billion commercial chip foundry.',
    content: 'The 28-nanometer semiconductor foundry in Gujarat reached a milestone as ground engineering began. The facility aims to produce 50,000 wafer starts per month for consumer electronics and telecom applications.',
    url: 'https://www.livemint.com/technology/semiconductor-fabrication-dholera-tata-groundbreaking',
    imageUrl: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&auto=format&fit=crop&q=80',
    publisher: 'Mint',
    category: 'Technology',
    publishedAt: new Date(Date.now() - 65 * 60 * 1000).toISOString(),
    author: 'Mint Tech Desk',
  },
  {
    id: 'seed-spt-2',
    title: 'India Wins T20 International Series with Dominant All-Round Display at Eden Gardens',
    description: 'Sensational bowling figures in the death overs and a blistering half-century seal an unassailable series lead.',
    content: 'Before a passionate crowd of over 60,000 spectators in Kolkata, the Indian national cricket team clinched the bilateral series in thrilling fashion, defending a target of 185 with clinical precision.',
    url: 'https://www.thehindu.com/sport/cricket/india-t20-series-win-eden-gardens',
    imageUrl: 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=800&auto=format&fit=crop&q=80',
    publisher: 'The Hindu',
    category: 'Sports',
    publishedAt: new Date(Date.now() - 80 * 60 * 1000).toISOString(),
    author: 'Sports Bureau',
  },
  {
    id: 'seed-ent-2',
    title: 'Box Office Records Shattered as Pan-Indian Epic Crosses 500 Crore Mark in Opening Week',
    description: 'Stunning visual effects and pan-Indian theatrical screenings generate unprecedented domestic and international collections.',
    content: 'Trade analysts confirmed that the mythological action spectacle eclipsed previous opening records across Hindi, Telugu, and Tamil markets, benefiting from massive IMAX occupancy rates.',
    url: 'https://www.hindustantimes.com/entertainment/bollywood/box-office-500-crore-record',
    imageUrl: 'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?w=800&auto=format&fit=crop&q=80',
    publisher: 'Hindustan Times',
    category: 'Entertainment',
    publishedAt: new Date(Date.now() - 95 * 60 * 1000).toISOString(),
    author: 'HT Entertainment',
  },
  {
    id: 'seed-fin-2',
    title: 'Benchmark Sensex Crosses Historic 85,000 Milestone Amid Massive Foreign Inflows',
    description: 'Banking, IT, and capital goods stocks propel Indian equities to all-time highs backed by resilient GDP fundamentals.',
    content: 'The BSE Sensex surged past 85,000 during active morning trade, lifted by robust foreign portfolio investor inflows and domestic retail SIP momentum exceeding 23,000 crore rupees per month.',
    url: 'https://www.moneycontrol.com/news/business/markets/sensex-record-high-85000',
    imageUrl: 'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=800&auto=format&fit=crop&q=80',
    publisher: 'Moneycontrol',
    category: 'Finance',
    publishedAt: new Date(Date.now() - 110 * 60 * 1000).toISOString(),
    author: 'Markets Desk',
  },
  {
    id: 'seed-auto-2',
    title: 'Major Automakers Unveil Next-Gen Hybrid & Hydrogen Prototypes at Bharat Mobility Expo',
    description: 'Indian vehicle manufacturers showcase high-mileage hybrid drivetrains and heavy-duty green hydrogen transport trucks.',
    content: 'At the premier automotive showcase in Pragati Maidan, leading manufacturers unveiled flex-fuel vehicles and indigenous hydrogen combustion engines designed for Indian freight conditions.',
    url: 'https://economictimes.indiatimes.com/industry/auto/bharat-mobility-expo-hybrids-hydrogen',
    imageUrl: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=800&auto=format&fit=crop&q=80',
    publisher: 'Economic Times',
    category: 'Automobile',
    publishedAt: new Date(Date.now() - 125 * 60 * 1000).toISOString(),
    author: 'Auto Correspondent',
  },
  {
    id: 'seed-env-2',
    title: 'National Green Tribunal Mandates Zero Waste Water Discharge for Industrial Corridors',
    description: 'Stringent environmental norms enforced across chemical and manufacturing belts along the Ganges river basin.',
    content: 'The green tribunal directed state pollution control boards to monitor automated sensor data from manufacturing plants, imposing steep environmental compensation penalties for non-compliant units.',
    url: 'https://www.thehindu.com/sci-tech/energy-and-environment/ngt-effluent-discharge-ruling',
    imageUrl: 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=800&auto=format&fit=crop&q=80',
    publisher: 'The Hindu',
    category: 'Environment',
    publishedAt: new Date(Date.now() - 140 * 60 * 1000).toISOString(),
    author: 'Environment Desk',
  },
  {
    id: 'seed-stp-2',
    title: 'Indian FinTech Startup Achieves Unicorn Status Following $150 Million Series D Round',
    description: 'Cross-border payment infrastructure provider expands corporate liquidity networks across Southeast Asia and the Middle East.',
    content: 'The Bengaluru-headquartered digital transactions platform was valued at $1.3 billion following funding led by sovereign wealth funds. The company plans to deploy proprietary machine learning models for anti-money laundering.',
    url: 'https://indianexpress.com/article/business/startups/fintech-unicorn-series-d-funding',
    imageUrl: 'https://images.unsplash.com/photo-1559136555-9303baea8ebd?w=800&auto=format&fit=crop&q=80',
    publisher: 'The Indian Express',
    category: 'Startups',
    publishedAt: new Date(Date.now() - 155 * 60 * 1000).toISOString(),
    author: 'Express Startups',
  },
  {
    id: 'seed-gov-2',
    title: 'PM Gati Shakti Master Plan Integrates Over 1,500 Multi-Modal Infrastructure Projects',
    description: 'High-speed rail corridors, dedicated freight lines, and coastal port terminals achieve synchronized execution.',
    content: 'The unified logistics dashboard has drastically cut project appraisal times across ministries, reducing logistical costs from 14% to under 9% of national GDP in accordance with national trade competitiveness goals.',
    url: 'https://timesofindia.indiatimes.com/india/pm-gati-shakti-infrastructure-review',
    imageUrl: 'https://images.unsplash.com/photo-1477959858617-67f30bc75b82?w=800&auto=format&fit=crop&q=80',
    publisher: 'Times of India',
    category: 'Government',
    publishedAt: new Date(Date.now() - 170 * 60 * 1000).toISOString(),
    author: 'Infrastructure Bureau',
  },
  {
    id: 'seed-crm-2',
    title: 'Cyber Crime Cell Busts Inter-State Network Operating Fake Investment Portals',
    description: 'Law enforcement recovers over 40 crore rupees in frozen accounts and seizes hundreds of fraudulent SIM cards.',
    content: 'Special operations teams coordinated across four states to dismantle an organized syndicate targeting senior citizens with cloned trading apps, arresting eighteen kingpins and seizing cryptographic hardware wallets.',
    url: 'https://www.ndtv.com/india-news/cyber-crime-cell-busts-investment-scam-ring',
    imageUrl: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=800&auto=format&fit=crop&q=80',
    publisher: 'NDTV',
    category: 'Crime',
    publishedAt: new Date(Date.now() - 185 * 60 * 1000).toISOString(),
    author: 'Crime Bureau',
  },
  {
    id: 'seed-edu-2',
    title: 'IITs & NITs Launch Joint Dual-Degree Programs with Top Global Technical Universities',
    description: 'Engineering undergraduates gain opportunities to conduct cutting-edge laboratory research in semiconductor and robotics labs.',
    content: 'The Ministry of Education finalized reciprocal academic accords enabling Indian students to complete specialized master\'s coursework at premier German and Japanese institutions with full scholarship waivers.',
    url: 'https://indianexpress.com/article/education/iit-nit-joint-dual-degree-global-tieups',
    imageUrl: 'https://images.unsplash.com/photo-1562774053-701939374585?w=800&auto=format&fit=crop&q=80',
    publisher: 'The Indian Express',
    category: 'Education',
    publishedAt: new Date(Date.now() - 200 * 60 * 1000).toISOString(),
    author: 'Express Education',
  },
  {
    id: 'seed-hlth-2',
    title: 'Indian Biopharma Firms Win WHO Pre-Qualification for Novel Affordable Vaccines',
    description: 'Breakthrough tropical disease inoculations manufactured in Hyderabad will protect millions across Africa and South Asia.',
    content: 'The World Health Organization granted emergency pre-qualification for an indigenous quadrivalent vaccine, cementing India\'s status as the undisputed pharmacy of the developing world.',
    url: 'https://www.thehindu.com/sci-tech/health/who-prequalification-indian-vaccine',
    imageUrl: 'https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?w=800&auto=format&fit=crop&q=80',
    publisher: 'The Hindu',
    category: 'Health',
    publishedAt: new Date(Date.now() - 215 * 60 * 1000).toISOString(),
    author: 'Health Desk',
  },
  {
    id: 'seed-sci-2',
    title: 'National Quantum Mission Approves 20 Hubs to Build Indigenous 50-Qubit Quantum Computers',
    description: 'Consortium of premier research institutes and technology startups receives 6,000 crore rupee research allocations.',
    content: 'Department of Science and Technology notified selected thematic clusters specializing in superconducting quantum processors, quantum key distribution for defense, and topological quantum memory storage.',
    url: 'https://timesofindia.indiatimes.com/science/national-quantum-mission-research-hubs',
    imageUrl: 'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=800&auto=format&fit=crop&q=80',
    publisher: 'Times of India',
    category: 'Science',
    publishedAt: new Date(Date.now() - 230 * 60 * 1000).toISOString(),
    author: 'TOI Science Bureau',
  },
  {
    id: 'seed-wld-2',
    title: 'Global Maritime Trade Alliance Inaugurates Safe Shipping Corridors Linking Mumbai and Dubai',
    description: 'Strategic naval coordination ensures commercial vessel security through critical international chokepoints.',
    content: 'International maritime task forces conducted joint naval patrols with the Indian Navy, ensuring uninterrupted passage for energy tankers and container vessels traversing key Arabian Sea sea-lanes.',
    url: 'https://www.hindustantimes.com/world-news/naval-security-trade-corridor-mumbai-dubai',
    imageUrl: 'https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?w=800&auto=format&fit=crop&q=80',
    publisher: 'Hindustan Times',
    category: 'World',
    publishedAt: new Date(Date.now() - 245 * 60 * 1000).toISOString(),
    author: 'Diplomatic Desk',
  },
  {
    id: 'seed-lfe-2',
    title: 'Traditional Ayurvedic Wellness & Organic Superfoods Experience Massive Global Surge',
    description: 'Indian organic turmeric, ashwagandha, and millets gain widespread international retail shelves across Western markets.',
    content: 'Agricultural exports of certified organic wellness products grew by 38% year-on-year, driven by clinical validations of traditional botanical remedies and conscious consumer nutrition trends.',
    url: 'https://www.ndtv.com/lifestyle/ayurveda-organic-millets-global-export-surge',
    imageUrl: 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=800&auto=format&fit=crop&q=80',
    publisher: 'NDTV',
    category: 'Lifestyle',
    publishedAt: new Date(Date.now() - 260 * 60 * 1000).toISOString(),
    author: 'Lifestyle Team',
  },
  {
    id: 'seed-agr-2',
    title: 'Drone-Assisted Precision Agriculture Deployed Across 50,000 Villages for Crop Health',
    description: 'Multispectral drone imaging identifies pest outbreaks early, slashing pesticide costs and maximizing per-acre yields.',
    content: 'Cooperative societies in Punjab, Haryana, and Maharashtra reported a 22% reduction in chemical fertilizer expenditure following community drone mapping and soil moisture telemetry adoption.',
    url: 'https://www.thehindu.com/business/agri-business/drone-precision-farming-village-deployment',
    imageUrl: 'https://images.unsplash.com/photo-1586771107445-d3ca888129ff?w=800&auto=format&fit=crop&q=80',
    publisher: 'The Hindu',
    category: 'Agriculture',
    publishedAt: new Date(Date.now() - 275 * 60 * 1000).toISOString(),
    author: 'Agri Desk',
  },
];

const TOPIC_IMAGE_POOLS = [
  {
    pattern: /\b(fifa|world cup|football|soccer|messi|ronaldo|premier league|champions league)\b/i,
    images: [
      'https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1518091043764-a1c4c9568967?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1522778119026-d647f0596c20?w=800&auto=format&fit=crop&q=80',
    ],
  },
  {
    pattern: /\b(cricket|bcci|ipl|t20|odi|test series|wicket|kohli|rohit|bumrah|dhoni|eden gardens)\b/i,
    images: [
      'https://images.unsplash.com/photo-1531415074868-036b107e775a?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1624526267942-ab0ff8a3e972?w=800&auto=format&fit=crop&q=80',
    ],
  },
  {
    pattern: /\b(sports|football|hockey|olympics|badminton|tennis|athletics|medal|tournament|championship|fifa)\b/i,
    images: [
      'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1517649763962-0c623066013b?w=800&auto=format&fit=crop&q=80',
    ],
  },
  {
    pattern: /\b(isro|space|rocket|satellite|gaganyaan|chandrayaan|nasa|orbit|astronomy|quantum)\b/i,
    images: [
      'https://images.unsplash.com/photo-1517976487502-57492c300c3b?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=800&auto=format&fit=crop&q=80',
    ],
  },
  {
    pattern: /\b(ai|artificial intelligence|tech|technology|semiconductor|chip|5g|software|cyber|cloud|google|apple|microsoft)\b/i,
    images: [
      'https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=800&auto=format&fit=crop&q=80',
    ],
  },
  {
    pattern: /\b(rbi|sensex|nifty|stock|market|finance|bank|rupee|inflation|gdp|economy|budget|tax|sebi|gold)\b/i,
    images: [
      'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1526304640581-d334cdbbf45e?w=800&auto=format&fit=crop&q=80',
    ],
  },
  {
    pattern: /\b(ev|electric vehicle|automobile|car|suv|tata motors|maruti|battery|highway|traffic)\b/i,
    images: [
      'https://images.unsplash.com/photo-1563720223185-11003d516935?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?w=800&auto=format&fit=crop&q=80',
    ],
  },
  {
    pattern: /\b(solar|climate|environment|pollution|aqi|renewable|green energy|weather|monsoon|rain|flood)\b/i,
    images: [
      'https://images.unsplash.com/photo-1509391365360-2e959784a276?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1473341304170-971dccb5ac1e?w=800&auto=format&fit=crop&q=80',
    ],
  },
  {
    pattern: /\b(health|hospital|medical|doctor|vaccine|disease|aiims|pharma|cancer|patient|medicine)\b/i,
    images: [
      'https://images.unsplash.com/photo-1538108149393-fbbd81895907?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=800&auto=format&fit=crop&q=80',
    ],
  },
  {
    pattern: /\b(education|exam|cbse|neet|jee|university|college|school|student|ugc|iit|scholarship)\b/i,
    images: [
      'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=800&auto=format&fit=crop&q=80',
    ],
  },
  {
    pattern: /\b(farmer|kisan|agriculture|crop|kharif|rabi|msp|tractor|harvest|irrigation|mandi)\b/i,
    images: [
      'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1586771107445-d3ca888129ff?w=800&auto=format&fit=crop&q=80',
    ],
  },
  {
    pattern: /\b(court|supreme court|police|crime|cbi|fraud|arrest|bail|investigation|verdict|judge)\b/i,
    images: [
      'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1505664194779-8beaceb93744?w=800&auto=format&fit=crop&q=80',
    ],
  },
  {
    pattern: /\b(bollywood|cinema|movie|film|actor|actress|box office|trailer|ott|music|celebrity|singer|concert|album|kpop|k-pop|bts|jungkook|jongkook|band|song|tour)\b/i,
    images: [
      'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=800&auto=format&fit=crop&q=80',
    ],
  },
  {
    pattern: /\b(election|parliament|modi|rahul|bjp|congress|lok sabha|minister|government|cabinet|policy)\b/i,
    images: [
      'https://images.unsplash.com/photo-1541872703-74c5e44368f9?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?w=800&auto=format&fit=crop&q=80',
    ],
  },
  {
    pattern: /\b(startup|funding|venture|unicorn|founder|incubator|business|corporate|trade|export)\b/i,
    images: [
      'https://images.unsplash.com/photo-1551836022-d5d88e9218df?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=800&auto=format&fit=crop&q=80',
    ],
  },
  {
    pattern: /\b(world|united nations|summit|usa|united states|china|russia|ukraine|europe|diplomacy|foreign)\b/i,
    images: [
      'https://images.unsplash.com/photo-1526778548025-fa2f459cd5c1?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1521295121783-8a321d551ad2?w=800&auto=format&fit=crop&q=80',
    ],
  },
];

const CATEGORY_IMAGE_MAP = {
  politics: 'https://images.unsplash.com/photo-1541872703-74c5e44368f9?w=800&auto=format&fit=crop&q=80',
  business: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=800&auto=format&fit=crop&q=80',
  technology: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&auto=format&fit=crop&q=80',
  sports: 'https://images.unsplash.com/photo-1531415074868-036b107e775a?w=800&auto=format&fit=crop&q=80',
  entertainment: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=800&auto=format&fit=crop&q=80',
  education: 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=800&auto=format&fit=crop&q=80',
  health: 'https://images.unsplash.com/photo-1538108149393-fbbd81895907?w=800&auto=format&fit=crop&q=80',
  science: 'https://images.unsplash.com/photo-1517976487502-57492c300c3b?w=800&auto=format&fit=crop&q=80',
  world: 'https://images.unsplash.com/photo-1526778548025-fa2f459cd5c1?w=800&auto=format&fit=crop&q=80',
  finance: 'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?w=800&auto=format&fit=crop&q=80',
  automobile: 'https://images.unsplash.com/photo-1563720223185-11003d516935?w=800&auto=format&fit=crop&q=80',
  environment: 'https://images.unsplash.com/photo-1509391365360-2e959784a276?w=800&auto=format&fit=crop&q=80',
  crime: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=800&auto=format&fit=crop&q=80',
  lifestyle: 'https://images.unsplash.com/photo-1524492412937-b28074a5d7da?w=800&auto=format&fit=crop&q=80',
  startups: 'https://images.unsplash.com/photo-1551836022-d5d88e9218df?w=800&auto=format&fit=crop&q=80',
  government: 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=800&auto=format&fit=crop&q=80',
  agriculture: 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?w=800&auto=format&fit=crop&q=80',
};

const isUsableImageUrl = (url) => {
  if (!url || typeof url !== 'string' || !url.startsWith('http')) return false;
  const lower = url.toLowerCase();
  if (
    lower.includes('feedburner') ||
    lower.includes('googleusercontent') ||
    lower.includes('gstatic') ||
    lower.includes('favicon') ||
    lower.includes('scorecardresearch') ||
    lower.includes('1x1') ||
    lower.endsWith('.svg')
  ) {
    return false;
  }
  return true;
};

// Extract only direct image embedded inside an RSS item (returns null if none usable)
const extractDirectRssImage = (item) => {
  const candidates = [
    item.enclosure?.url,
    item.mediaContent?.$?.url,
    item['media:content']?.$?.url,
  ];

  const htmlContent = item.contentEncoded || item.content || item.description || '';
  const match = htmlContent.match(/<img[^>]+src=["']([^"'>]+)["']/i);
  if (match && match[1]) {
    candidates.push(match[1]);
  }

  for (const url of candidates) {
    if (isUsableImageUrl(url)) return url;
  }
  return null;
};

// Helper: Extract clean, topic-matched image URL from RSS item
const extractImageUrl = (item, category = 'National') => {
  const direct = extractDirectRssImage(item);
  if (direct) return direct;

  // Match image strictly to the article's actual topic or category
  const text = `${item.title || ''} ${item.description || ''}`;
  const titleLen = (item.title || '').length;
  for (const entry of TOPIC_IMAGE_POOLS) {
    if (entry.pattern.test(text)) {
      return entry.images[titleLen % entry.images.length];
    }
  }

  const catKey = (category || '').toLowerCase().trim();
  if (CATEGORY_IMAGE_MAP[catKey]) {
    return CATEGORY_IMAGE_MAP[catKey];
  }

  return 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=800&auto=format&fit=crop&q=80';
};

// Helper: Strip HTML tags from description
const cleanText = (str) => {
  if (!str) return '';
  return str.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim();
};

// Smart category matcher with word-boundary precision
export const matchesCategory = (article, targetCategory) => {
  if (!targetCategory || targetCategory.toLowerCase() === 'all') return true;
  const target = targetCategory.toLowerCase().trim();
  const artCat = (article.category || '').toLowerCase().trim();

  // If already tagged with matching category
  if (artCat === target || artCat.includes(target) || target.includes(artCat)) return true;

  // If article is explicitly tagged with another distinct category, keep category isolation
  const isGeneric = !artCat || ['general', 'national', 'latest', 'news', 'india', 'top stories'].includes(artCat);
  if (!isGeneric) {
    return false;
  }

  const keywords = CATEGORY_KEYWORDS[target];
  if (keywords) {
    const text = `${article.title || ''} ${article.description || ''} ${article.content || ''}`;
    return keywords.some((kw) => {
      try {
        const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(`\\b${escaped}\\b`, 'i');
        return regex.test(text);
      } catch {
        return text.toLowerCase().includes(kw);
      }
    });
  }
  return false;
};

const isWithinOneEdit = (a, b) => {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
    } else {
      if (++edits > 1) return false;
      if (a.length > b.length) i++;
      else if (b.length > a.length) j++;
      else {
        i++;
        j++;
      }
    }
  }
  if (i < a.length || j < b.length) edits++;
  return edits <= 1;
};

const PUBLISHER_ALIASES = {
  toi: 'Times of India',
  th: 'The Hindu',
  ie: 'The Indian Express',
  'indian express': 'The Indian Express',
  it: 'India Today',
  ht: 'Hindustan Times',
  et: 'Economic Times',
  bs: 'Business Standard',
  mc: 'Moneycontrol',
};

const resolvePublisherKey = (publisherFilter) => {
  if (!publisherFilter || publisherFilter.toLowerCase().trim() === 'all') return null;
  const norm = publisherFilter.toLowerCase().trim();
  if (PUBLISHER_ALIASES[norm]) return PUBLISHER_ALIASES[norm];
  const exact = Object.keys(PUBLISHER_FEEDS).find((k) => k.toLowerCase() === norm);
  if (exact) return exact;
  return Object.keys(PUBLISHER_FEEDS).find((k) => k.toLowerCase().includes(norm)) || publisherFilter;
};

export class NewsService {
  static filterCachedArticles(articles, resolvedPublisher, categoryFilter) {
    return articles.filter((a) => {
      const pubName = (a.publisher?.name || a.publisher || '').toLowerCase();
      const matchesPub = !resolvedPublisher || pubName.includes(resolvedPublisher.toLowerCase());
      const matchesCat = matchesCategory(a, categoryFilter);
      return matchesPub && matchesCat;
    });
  }

  static buildFinalArticleList(collectedArticles, resolvedPublisher, categoryFilter) {
    let seeds = [...SEED_INDIAN_ARTICLES];
    if (resolvedPublisher) {
      seeds = seeds.filter((a) => a.publisher.toLowerCase().includes(resolvedPublisher.toLowerCase()));
    }
    if (categoryFilter && categoryFilter.toLowerCase() !== 'all') {
      seeds = seeds.filter((a) => matchesCategory(a, categoryFilter));
    }

    const merged = [...collectedArticles, ...seeds];
    const seen = new Set();
    const unique = [];
    for (const a of merged) {
      const normTitle = (a.title || '').toLowerCase().trim().slice(0, 50);
      if (!seen.has(normTitle) && !seen.has(a.url)) {
        seen.add(normTitle);
        if (a.url) seen.add(a.url);
        unique.push(a);
      }
    }

    unique.sort((a, b) => new Date(b.publishedAt || 0) - new Date(a.publishedAt || 0));
    return unique;
  }

  static async _refreshPublisherFeeds(resolvedPublisher, categoryFilter, cacheKey) {
    if (inFlightFetches.has(cacheKey)) {
      return inFlightFetches.get(cacheKey);
    }

    const fetchPromise = (async () => {
      const collectedArticles = [];
      const publishersToFetch = resolvedPublisher
        ? (PUBLISHER_FEEDS[resolvedPublisher] ? [resolvedPublisher] : [])
        : Object.keys(PUBLISHER_FEEDS);

      const feedPromises = [];

      for (const pub of publishersToFetch) {
        const feeds = PUBLISHER_FEEDS[pub] || [];
        for (const feed of feeds) {
          if (
            categoryFilter &&
            categoryFilter.toLowerCase() !== 'all' &&
            feed.category.toLowerCase() !== categoryFilter.toLowerCase() &&
            feed.category.toLowerCase() !== 'general'
          ) {
            continue;
          }

          feedPromises.push(
            parser.parseURL(feed.url)
              .then((res) => {
                if (res?.items) {
                  res.items.forEach((item) => {
                    const articleObj = {
                      id: Buffer.from(item.link || item.title || '').toString('base64').slice(0, 24),
                      title: cleanText(item.title),
                      description: cleanText(item.contentSnippet || item.description || ''),
                      content: cleanText(item.contentEncoded || item.content || item.description || ''),
                      url: item.link || '',
                      imageUrl: extractImageUrl(item, feed.category || categoryFilter || 'National'),
                      publisher: pub,
                      category: feed.category || 'National',
                      publishedAt: item.isoDate || item.pubDate || new Date().toISOString(),
                      author: item.creator || item.author || `${pub} Bureau`,
                    };

                    if (matchesCategory(articleObj, categoryFilter)) {
                      if (categoryFilter && categoryFilter.toLowerCase() !== 'all') {
                        articleObj.category = categoryFilter.charAt(0).toUpperCase() + categoryFilter.slice(1);
                      }
                      collectedArticles.push(articleObj);
                    }
                  });
                }
              })
              .catch(() => {
                // Silently handle transient feed outages
              })
          );
        }
      }

      const allSettledPromise = Promise.allSettled(feedPromises).then(() => {
        const fullResult = this.buildFinalArticleList(collectedArticles, resolvedPublisher, categoryFilter);
        cache.set(cacheKey, { timestamp: Date.now(), data: fullResult });
        if (!resolvedPublisher && (!categoryFilter || categoryFilter.toLowerCase() === 'all')) {
          this.persistArticlesToDB(fullResult).catch(() => {});
        }
        return fullResult;
      });

      // Race against a 2.2s cold-start deadline so slow RSS servers never stall page loads
      let timerId;
      const timeoutPromise = new Promise((resolve) => {
        timerId = setTimeout(() => {
          const partialResult = this.buildFinalArticleList(collectedArticles, resolvedPublisher, categoryFilter);
          cache.set(cacheKey, { timestamp: Date.now(), data: partialResult });
          resolve(partialResult);
        }, COLD_START_WAIT_MS);
      });

      try {
        return await Promise.race([allSettledPromise, timeoutPromise]);
      } finally {
        clearTimeout(timerId);
        // Clean up inFlight once all feeds actually settle so background RSS updates cache
        allSettledPromise.finally(() => {
          inFlightFetches.delete(cacheKey);
        });
      }
    })();

    inFlightFetches.set(cacheKey, fetchPromise);
    return fetchPromise;
  }

  // Fetch live articles from RSS feed list with stale-while-revalidate & in-flight deduplication
  static async fetchPublisherFeeds(publisherFilter = null, categoryFilter = null) {
    const resolvedPublisher = resolvePublisherKey(publisherFilter);
    const cacheKey = `feeds_${resolvedPublisher || 'all'}_${categoryFilter || 'all'}`;
    const cached = cache.get(cacheKey);

    if (cached) {
      const isFresh = Date.now() - cached.timestamp < CACHE_TTL_MS;
      if (!isFresh) {
        // Return stale data instantly (<1ms) and refresh in the background
        this._refreshPublisherFeeds(resolvedPublisher, categoryFilter, cacheKey).catch(() => {});
      }
      return cached.data;
    }

    // Reuse full feed cache when filtering by publisher/category for instant search & filtering
    if (resolvedPublisher || (categoryFilter && categoryFilter.toLowerCase() !== 'all')) {
      const allCached = cache.get('feeds_all_all');
      if (allCached) {
        const isAllFresh = Date.now() - allCached.timestamp < CACHE_TTL_MS;
        if (!isAllFresh) {
          this._refreshPublisherFeeds(null, null, 'feeds_all_all').catch(() => {});
        }
        const filtered = this.filterCachedArticles(allCached.data, resolvedPublisher, categoryFilter);
        cache.set(cacheKey, { timestamp: Date.now(), data: filtered });
        return filtered;
      }
    }

    return this._refreshPublisherFeeds(resolvedPublisher, categoryFilter, cacheKey);
  }

  // Get breaking news
  static async getBreakingNews() {
    const all = await this.fetchPublisherFeeds();
    return all.slice(0, 16);
  }

  // Get trending news
  static async getTrendingNews() {
    const all = await this.fetchPublisherFeeds();
    return all.slice(0, 8);
  }

  // Get latest news
  static async getLatestNews(page = 1, limit = 24) {
    const all = await this.fetchPublisherFeeds();
    const startIndex = (page - 1) * limit;
    return all.slice(startIndex, startIndex + limit);
  }

  // Get news by category
  static async getByCategory(category) {
    return this.fetchPublisherFeeds(null, category);
  }

  // Get news by publisher
  static async getByPublisher(publisher) {
    return this.fetchPublisherFeeds(publisher, null);
  }

  // Persist fetched articles to MongoDB so historical news remains searchable
  static async persistArticlesToDB(articles = []) {
    if (!getDBStatus().connected || !articles.length) return;
    const ops = articles
      .filter((a) => a.url && a.title)
      .slice(0, 120)
      .map((a) => ({
        updateOne: {
          filter: { url: a.url },
          update: {
            $setOnInsert: {
              url: a.url,
              createdAt: new Date(),
            },
            $set: {
              title: a.title,
              description: a.description || '',
              content: a.content || '',
              imageUrl: a.imageUrl || '',
              publisher: a.publisher?.name || a.publisher || 'Indian News',
              category: a.category || 'National',
              publishedAt: a.publishedAt ? new Date(a.publishedAt) : new Date(),
              author: a.author || '',
            },
          },
          upsert: true,
        },
      }));
    if (ops.length > 0) {
      await Article.bulkWrite(ops, { ordered: false }).catch(() => {});
    }
  }

  // Query MongoDB historical articles when DB is connected
  static async queryMongoArticles(rawQ, publisherFilter, categoryFilter) {
    if (!getDBStatus().connected) return [];
    try {
      const filter = {};
      const resolvedPub = resolvePublisherKey(publisherFilter);
      if (resolvedPub) {
        filter.publisher = new RegExp(resolvedPub.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      }
      if (categoryFilter && categoryFilter.toLowerCase() !== 'all') {
        filter.category = new RegExp(categoryFilter.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      }
      if (rawQ) {
        filter.$text = { $search: rawQ };
      }
      const docs = await Article.find(filter)
        .sort(rawQ ? { score: { $meta: 'textScore' }, publishedAt: -1 } : { publishedAt: -1 })
        .limit(30)
        .lean();
      return docs.map((d) => {
        const usableSavedImg = isUsableImageUrl(d.imageUrl) && !d.imageUrl.includes('images.unsplash.com')
          ? d.imageUrl
          : extractImageUrl({ title: d.title, description: d.description }, d.category);
        return {
          id: String(d._id),
          title: d.title,
          description: d.description,
          content: d.content,
          url: d.url,
          imageUrl: usableSavedImg,
          publisher: d.publisher,
          category: d.category,
          publishedAt: d.publishedAt,
          author: d.author,
        };
      });
    } catch {
      return [];
    }
  }

  // Fetch real entity/person/topic photos & canonical spelling via Wikipedia API (free, zero API key)
  static async fetchTopicMediaAndCorrection(query) {
    const clean = (query || '').trim();
    if (!clean) return { images: [], correctedQuery: null };

    const cacheKey = clean.toLowerCase();
    const cached = topicMediaCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS * 3) {
      return cached.data;
    }

    try {
      const res = await axios.get('https://en.wikipedia.org/w/api.php', {
        timeout: 2200,
        headers: {
          'User-Agent': 'NewsLensAI/1.0 (https://newslens.local; contact@newslens.local)',
        },
        params: {
          action: 'query',
          generator: 'search',
          gsrsearch: clean,
          gsrlimit: 5,
          prop: 'pageimages',
          piprop: 'thumbnail',
          pithumbsize: 800,
          format: 'json',
        },
      });

      const pagesObj = res.data?.query?.pages;
      if (!pagesObj) return { images: [], correctedQuery: null };

      const pages = Object.values(pagesObj).sort((a, b) => (a.index || 99) - (b.index || 99));
      const images = [];
      for (const page of pages) {
        const src = page.thumbnail?.source;
        if (src && isUsableImageUrl(src)) {
          images.push(src);
        }
      }

      const correctedQuery = pages[0]?.title || null;
      const result = { images, correctedQuery };
      topicMediaCache.set(cacheKey, { timestamp: Date.now(), data: result });
      return result;
    } catch {
      return { images: [], correctedQuery: null };
    }
  }

  // Fetch live topic RSS results when local/cached feeds have sparse coverage
  static async fetchTopicRSS(query, categoryFilter = null) {
    const clean = (query || '').trim();
    if (!clean) return [];
    const cacheKey = `topic_${clean.toLowerCase()}_${(categoryFilter || 'all').toLowerCase()}`;
    const cached = topicCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
      return cached.data;
    }

    const buildRssUrl = (term) => {
      const searchTerm =
        categoryFilter && categoryFilter.toLowerCase() !== 'all'
          ? `${term} ${categoryFilter}`
          : term;
      return `https://news.google.com/rss/search?q=${encodeURIComponent(searchTerm)}&hl=en-IN&gl=IN&ceid=IN:en`;
    };

    const parseWithTimeout = async (url, timeoutMs = 2800) => {
      let timerId;
      try {
        return await Promise.race([
          topicParser.parseURL(url),
          new Promise((resolve) => {
            timerId = setTimeout(() => resolve(null), timeoutMs);
          }),
        ]);
      } finally {
        clearTimeout(timerId);
      }
    };

    try {
      const [parsedPrimary, topicMedia] = await Promise.all([
        parseWithTimeout(buildRssUrl(clean), 2800),
        this.fetchTopicMediaAndCorrection(clean),
      ]);

      let rawItems = parsedPrimary?.items || [];

      // If original spelling (e.g. "jongkook") had sparse results and Wikipedia resolved canonical spelling ("Jungkook"), fetch that too with a tight 2.2s cap
      if (
        rawItems.length < 4 &&
        topicMedia.correctedQuery &&
        topicMedia.correctedQuery.toLowerCase() !== clean.toLowerCase()
      ) {
        const parsedCorrected = await parseWithTimeout(buildRssUrl(topicMedia.correctedQuery), 2200);
        if (parsedCorrected?.items?.length) {
          rawItems = [...rawItems, ...parsedCorrected.items];
        }
      }

      if (!rawItems.length) return [];

      const seenLinks = new Set();
      const dedupedRaw = [];
      for (const item of rawItems) {
        const key = item.link || item.title;
        if (key && !seenLinks.has(key)) {
          seenLinks.add(key);
          dedupedRaw.push(item);
        }
        if (dedupedRaw.length >= 15) break;
      }

      const items = dedupedRaw.map((item, idx) => {
        const rawTitle = cleanText(item.title || '');
        const parts = rawTitle.includes(' - ') ? rawTitle.split(' - ') : null;
        const pub = item.source?._ || (typeof item.source === 'string' ? item.source : null) || (parts ? parts[parts.length - 1].trim() : 'Indian News');
        const title = parts && parts.length > 1 ? parts.slice(0, -1).join(' - ').trim() : rawTitle;
        const derivedCategory =
          categoryFilter && categoryFilter.toLowerCase() !== 'all'
            ? categoryFilter.charAt(0).toUpperCase() + categoryFilter.slice(1)
            : 'National';

        const directImg = extractDirectRssImage(item);
        const imageUrl =
          directImg ||
          (topicMedia.images.length > 0
            ? topicMedia.images[idx % topicMedia.images.length]
            : extractImageUrl({ ...item, title, description: title }, derivedCategory));

        return {
          id: Buffer.from(item.link || title).toString('base64').slice(0, 24),
          title,
          description: cleanText(item.contentSnippet || item.description || title),
          content: cleanText(item.content || item.contentSnippet || title),
          url: item.link || '',
          imageUrl,
          publisher: pub,
          category: derivedCategory,
          publishedAt: item.isoDate || item.pubDate || new Date().toISOString(),
          author: item.creator || `${pub} Desk`,
        };
      });

      topicCache.set(cacheKey, { timestamp: Date.now(), data: items });
      this.persistArticlesToDB(items).catch(() => {});
      return items;
    } catch {
      return [];
    }
  }

  static filterByTimeRange(articles, timeRange = 'all') {
    if (!timeRange || timeRange === 'all') return articles;
    const hoursMap = { '24h': 24, '7d': 24 * 7, '30d': 24 * 30 };
    const hours = hoursMap[timeRange];
    if (!hours) return articles;
    const cutoff = Date.now() - hours * 60 * 60 * 1000;
    return articles.filter((a) => {
      const ts = new Date(a.publishedAt || 0).getTime();
      return !Number.isNaN(ts) && ts >= cutoff;
    });
  }

  static scoreArticles(articles, rawQ, rawTokens, expandedTerms) {
    const scored = [];
    const rawTokenSet = new Set(rawTokens);

    for (const a of articles) {
      const title = (a.title || '').toLowerCase();
      const desc = (a.description || '').toLowerCase();
      const content = (a.content || '').toLowerCase();
      const cat = (a.category || '').toLowerCase();
      const pub = (a.publisher?.name || a.publisher || '').toLowerCase();
      const author = (a.author || '').toLowerCase();
      const fullText = `${title} ${desc} ${content} ${cat} ${pub} ${author}`;

      let score = 0;

      if (title.includes(rawQ)) score += 80;
      else if (desc.includes(rawQ)) score += 40;
      else if (content.includes(rawQ)) score += 20;

      if (cat === rawQ || cat.includes(rawQ)) score += 35;
      if (pub.includes(rawQ)) score += 30;

      const allTokensInTitle = rawTokens.length > 1 && rawTokens.every((t) => title.includes(t));
      if (allTokensInTitle) score += 50;

      const allTokensInText = rawTokens.length > 1 && rawTokens.every((t) => fullText.includes(t));
      if (allTokensInText) score += 30;

      for (const token of expandedTerms) {
        if (!token || token.length < 2) continue;
        const allowPartial = rawTokenSet.has(token) && token.length >= 4;
        try {
          const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          const regex = new RegExp(`\\b${escaped}\\b`, 'i');
          if (regex.test(title)) score += 20;
          else if (allowPartial && title.includes(token)) score += 10;

          if (regex.test(desc)) score += 10;
          else if (allowPartial && desc.includes(token)) score += 5;

          if (regex.test(content)) score += 5;
          else if (allowPartial && content.includes(token)) score += 2;

          if (regex.test(cat) || (allowPartial && cat.includes(token))) score += 15;
          if (regex.test(pub) || (allowPartial && pub.includes(token))) score += 15;
        } catch {
          if (title.includes(token)) score += 10;
          else if (desc.includes(token)) score += 5;
        }
      }

      for (const [categoryName, kws] of Object.entries(CATEGORY_KEYWORDS)) {
        if (expandedTerms.has(categoryName) || rawTokens.some((t) => t.length >= 3 && categoryName.startsWith(t))) {
          if (cat === categoryName) score += 25;
        }
        if (kws.some((kw) => expandedTerms.has(kw) || rawTokens.some((t) => t.length >= 4 && kw === t))) {
          if (cat === categoryName) score += 12;
        }
      }

      if (score > 0) {
        scored.push({ article: a, score });
      }
    }

    return scored;
  }

  // Instant autocomplete suggestions from categories, publishers, and cached headlines
  static async getSearchSuggestions(query = '') {
    const clean = (query || '').trim().toLowerCase();
    if (clean.length < 2) return [];

    const suggestions = [];
    const seenLabels = new Set();
    const addSuggestion = (type, label, searchQuery = label) => {
      const key = `${type}:${label.toLowerCase()}`;
      if (!seenLabels.has(key) && suggestions.length < 8) {
        seenLabels.add(key);
        suggestions.push({ type, label, query: searchQuery });
      }
    };

    for (const cat of Object.keys(CATEGORY_KEYWORDS)) {
      if (cat.includes(clean)) {
        const formatted = cat.charAt(0).toUpperCase() + cat.slice(1);
        addSuggestion('category', formatted, formatted);
      }
    }

    for (const pub of Object.keys(PUBLISHER_FEEDS)) {
      if (pub.toLowerCase().includes(clean)) {
        addSuggestion('publisher', pub, pub);
      }
    }

    const cached = cache.get('feeds_all_all')?.data || SEED_INDIAN_ARTICLES;
    for (const art of cached) {
      if ((art.title || '').toLowerCase().includes(clean)) {
        addSuggestion('headline', art.title, art.title.split(' ').slice(0, 6).join(' '));
      }
      if (suggestions.length >= 8) break;
    }

    return suggestions;
  }

  // Search news by query, publisher, category, sortBy, and timeRange
  static async searchNews(query, publisherFilter = null, categoryFilter = null, sortBy = 'relevance', timeRange = 'all') {
    const cleanQuery = query?.trim() || '';
    const [cachedArticles, mongoArticles, queryMedia] = await Promise.all([
      this.fetchPublisherFeeds(publisherFilter, categoryFilter),
      this.queryMongoArticles(cleanQuery, publisherFilter, categoryFilter),
      cleanQuery ? this.fetchTopicMediaAndCorrection(cleanQuery) : Promise.resolve({ images: [], correctedQuery: null }),
    ]);

    // Deduplicate cached + MongoDB pool
    const poolSeen = new Set();
    const combinedPool = [];
    for (const a of [...cachedArticles, ...mongoArticles]) {
      const normTitle = (a.title || '').toLowerCase().trim().slice(0, 50);
      if (!poolSeen.has(normTitle) && (!a.url || !poolSeen.has(a.url))) {
        poolSeen.add(normTitle);
        if (a.url) poolSeen.add(a.url);
        combinedPool.push(a);
      }
    }

    const timeFilteredPool = this.filterByTimeRange(combinedPool, timeRange);

    if (!query || !query.trim()) {
      const results = [...timeFilteredPool];
      if (sortBy === 'date') {
        results.sort((a, b) => new Date(b.publishedAt || 0) - new Date(a.publishedAt || 0));
      } else if (sortBy === 'publisher') {
        results.sort((a, b) =>
          String(a.publisher?.name || a.publisher || '').localeCompare(
            String(b.publisher?.name || b.publisher || '')
          )
        );
      }
      return results;
    }

    const rawQ = query.toLowerCase().trim();
    const stopwords = new Set(['the', 'and', 'for', 'with', 'that', 'this', 'from', 'of', 'in', 'on', 'to', 'at', 'by', 'news', 'latest']);
    const allTokens = rawQ
      .replace(/[^a-zA-Z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length > 1 || t === 'ai' || t === 'ev' || t === 'pm' || t === 'ed' || t === 'mp');
    const meaningfulTokens = allTokens.filter((t) => !stopwords.has(t));
    const rawTokens = meaningfulTokens.length > 0 ? meaningfulTokens : allTokens;

    const SYNONYMS = {
      rbi: ['reserve bank', 'reserve bank of india', 'repo rate', 'monetary policy', 'central bank'],
      bcci: ['cricket', 'board of control for cricket', 'indian cricket team', 'sports'],
      cricket: ['bcci', 'ipl', 't20', 'odi', 'test series', 'wicket', 'kohli', 'rohit', 'bumrah', 'sports'],
      ipl: ['cricket', 'bcci', 't20', 'sports'],
      t20: ['cricket', 'bcci', 'ipl', 'sports'],
      sports: ['cricket', 'bcci', 'ipl', 't20', 'football', 'tennis', 'olympics', 'athletics'],
      isro: ['space', 'gaganyaan', 'chandrayaan', 'satellite', 'rocket', 'sriharikota'],
      ai: ['artificial intelligence', 'machine learning', 'deep learning', 'compute', 'quantum'],
      ev: ['electric vehicle', 'battery', 'charging', 'electric car'],
      modi: ['narendra modi', 'prime minister', 'pm', 'central government', 'cabinet'],
      bjp: ['bharatiya janata party', 'nda', 'ruling party', 'central government'],
      congress: ['inc', 'opposition', 'rahul gandhi'],
      sensex: ['bse', 'stock market', 'equities', 'shares', 'nifty', 'dalal street'],
      nifty: ['nse', 'stock market', 'shares', 'equities'],
      economy: ['business', 'finance', 'gdp', 'inflation', 'trade', 'manufacturing', 'rbi'],
      cbi: ['central bureau of investigation', 'investigation', 'probe'],
      ed: ['enforcement directorate', 'money laundering', 'raid'],
      msp: ['minimum support price', 'farmer', 'kisan', 'agriculture', 'procurement', 'harvest'],
      iit: ['indian institute of technology', 'engineering', 'education'],
      gati: ['pm gati shakti', 'infrastructure', 'logistics', 'rail corridor'],
    };

    const expandedTerms = new Set([rawQ, ...rawTokens]);
    for (const token of rawTokens) {
      if (SYNONYMS[token]) {
        SYNONYMS[token].forEach((syn) => expandedTerms.add(syn.toLowerCase()));
      }
    }
    if (SYNONYMS[rawQ]) {
      SYNONYMS[rawQ].forEach((syn) => expandedTerms.add(syn.toLowerCase()));
    }

    let scored = this.scoreArticles(timeFilteredPool, rawQ, rawTokens, expandedTerms);

    // Live Topic RSS Fallback when local/cached matches are sparse (< 3)
    const resolvedPub = resolvePublisherKey(publisherFilter);
    if (scored.length < 3) {
      const topicQuery = resolvedPub ? `${rawTokens.join(' ')} ${resolvedPub}` : rawTokens.join(' ');
      const topicArticles = this.filterByTimeRange(
        await this.fetchTopicRSS(topicQuery, categoryFilter),
        timeRange
      );
      if (topicArticles.length > 0) {
        const existingUrls = new Set(timeFilteredPool.map((a) => a.url).filter(Boolean));
        const freshTopic = topicArticles.filter((a) => {
          if (a.url && existingUrls.has(a.url)) return false;
          if (resolvedPub) {
            return (a.publisher || '').toLowerCase().includes(resolvedPub.toLowerCase());
          }
          return true;
        });
        const topicScored = this.scoreArticles(freshTopic, rawQ, rawTokens, expandedTerms);
        // Ensure directly returned Google News topic articles still appear even if summary phrasing varies
        for (const ta of freshTopic) {
          if (!topicScored.some((s) => s.article.url === ta.url)) {
            topicScored.push({ article: ta, score: 15 });
          }
        }
        scored = [...scored, ...topicScored];
      }
    }

    // Typo-tolerant fallback (max 1 edit distance on tokens >= 5 chars) when exact search yields 0 results
    if (scored.length === 0) {
      const fuzzyTokens = rawTokens.filter((t) => t.length >= 5);
      if (fuzzyTokens.length > 0) {
        for (const a of timeFilteredPool) {
          const textWords = `${a.title || ''} ${a.description || ''} ${a.content || ''} ${a.category || ''} ${a.publisher?.name || a.publisher || ''}`
            .toLowerCase()
            .replace(/[^a-z0-9\s]/g, ' ')
            .split(/\s+/)
            .filter((w) => w.length >= 4);

          let fuzzyScore = 0;
          for (const ft of fuzzyTokens) {
            if (textWords.some((w) => isWithinOneEdit(ft, w))) {
              fuzzyScore += 20;
            }
          }
          if (fuzzyScore > 0) {
            scored.push({ article: a, score: fuzzyScore });
          }
        }
      }
    }

    // Sort scored results
    if (sortBy === 'date') {
      scored.sort((x, y) => new Date(y.article.publishedAt || 0) - new Date(x.article.publishedAt || 0));
    } else if (sortBy === 'publisher') {
      scored.sort((x, y) =>
        String(x.article.publisher?.name || x.article.publisher || '').localeCompare(
          String(y.article.publisher?.name || y.article.publisher || '')
        )
      );
    } else {
      scored.sort((x, y) => {
        if (y.score !== x.score) return y.score - x.score;
        return new Date(y.article.publishedAt || 0) - new Date(x.article.publishedAt || 0);
      });
    }

    const finalResults = scored.map((s) => s.article);
    const media = queryMedia?.images?.length > 0 ? queryMedia : topicMediaCache.get(rawQ)?.data;

    // Warm FIFA World Cup Wikimedia cache in background if needed, without blocking search response
    const fifaCached = topicMediaCache.get('fifa world cup')?.data;
    const hasFifaArticle = finalResults.some((a) => /\b(fifa|world cup)\b/i.test(a.title || ''));
    if (hasFifaArticle && !fifaCached) {
      this.fetchTopicMediaAndCorrection('FIFA World Cup').catch(() => {});
    }

    if (media?.images?.length > 0 || fifaCached?.images?.length > 0) {
      let idx = 0;
      for (const art of finalResults) {
        if (!art.imageUrl || art.imageUrl.includes('images.unsplash.com')) {
          if (/\b(fifa|world cup)\b/i.test(art.title || '') && fifaCached?.images?.length > 0) {
            art.imageUrl = fifaCached.images[0];
          } else if (/\b(fifa|world cup|football|soccer)\b/i.test(art.title || '')) {
            continue;
          } else if (media?.images?.length > 0) {
            art.imageUrl = media.images[idx % media.images.length];
            idx++;
          }
        }
      }
    }

    return finalResults;
  }

  // Find genuinely relatable articles on the same story/event across distinct publishers
  static async findMatchingArticles(baseArticle) {
    const baseTitle = (baseArticle.title || '').trim();
    const baseTitleLower = baseTitle.toLowerCase();
    const baseUrl = (baseArticle.url || '').trim();
    const basePublisher = (baseArticle.publisher?.name || baseArticle.publisher || '').toLowerCase();
    const baseCategory = (baseArticle.category || '').toLowerCase().trim();

    const compareStopwords = new Set([
      'the', 'and', 'for', 'with', 'that', 'this', 'from', 'have', 'been', 'will', 'are', 'was',
      'were', 'about', 'over', 'into', 'under', 'amid', 'after', 'before', 'says', 'said', 'india',
      'indian', 'news', 'today', 'live', 'latest', 'update', 'updates', 'report', 'reports', 'breaking',
      'first', 'next', 'year', 'years', 'month', 'months', 'week', 'state', 'union', 'central', 'major',
      'high', 'new', 'more', 'most', 'very', 'here', 'when', 'where', 'what', 'which', 'their', 'they',
      'announces', 'announced', 'launches', 'launched', 'releases', 'released', 'multi', 'publisher',
      'search', 'query', 'comparative', 'highlights', 'watch', 'video', 'photos', 'explainer',
      'upcoming', 'qualification', 'tests', 'test', 'system', 'systems', 'campaign', 'keeps', 'steady',
      'sustained', 'completes', 'completed', 'wins', 'won', 'series', 'global', 'national', 'international',
      'key', 'dates', 'program', 'initiative', 'guidelines', 'framework', 'ceremony', 'across', 'driven',
      'surges', 'record', 'milestone', 'focused', 'amidst', 'leading', 'boost', 'raises', 'hits',
    ]);

    const rawTitleWords = baseTitle
      .replace(/[^a-zA-Z0-9\s-]/g, ' ')
      .split(/\s+/)
      .filter(Boolean);

    const entitySet = new Set();
    const keywordList = [];
    const seenKw = new Set();

    for (const rawWord of rawTitleWords) {
      const w = rawWord.toLowerCase();
      if (compareStopwords.has(w)) continue;
      if (w.length < 3 && !['ai', 'ev', 'pm', 'uk', 'us', 'un'].includes(w)) continue;

      if (!seenKw.has(w)) {
        seenKw.add(w);
        keywordList.push(w);
      }
      // Only treat true ALL-CAPS acronyms (ISRO, RBI, BCCI) or numbers/hyphenated entities as high-signal entities
      const isAcronym = /^[A-Z0-9]{2,}$/.test(rawWord);
      const isCompoundOrNumeric = /\d/.test(rawWord) || (rawWord.includes('-') && rawWord.length >= 5);
      if (isAcronym || isCompoundOrNumeric) {
        entitySet.add(w);
      }
    }

    // Fallback to description keywords if title yielded fewer than 2 terms
    if (keywordList.length < 2 && baseArticle.description) {
      const descWords = baseArticle.description
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter((w) => w.length >= 4 && !compareStopwords.has(w));
      for (const dw of descWords) {
        if (!seenKw.has(dw)) {
          seenKw.add(dw);
          keywordList.push(dw);
        }
        if (keywordList.length >= 6) break;
      }
    }

    if (keywordList.length === 0) return [];

    // Expand story acronyms/synonyms so cross-publisher phrasing differences still match (e.g. RBI <-> Reserve Bank)
    const COMPARE_EQUIV = {
      rbi: ['reserve', 'monetary', 'repo'],
      reserve: ['rbi'],
      bcci: ['cricket', 't20', 'ipl'],
      cricket: ['bcci', 't20', 'ipl'],
      isro: ['space', 'gaganyaan', 'chandrayaan'],
      gaganyaan: ['isro', 'space'],
      sensex: ['nifty', 'stock', 'markets'],
      nifty: ['sensex', 'stock', 'markets'],
      ev: ['electric', 'vehicle', 'battery'],
    };

    const expandedKeywords = [...keywordList];
    const expandedSet = new Set(keywordList);
    for (const kw of keywordList) {
      for (const eq of COMPARE_EQUIV[kw] || []) {
        if (!expandedSet.has(eq)) {
          expandedSet.add(eq);
          expandedKeywords.push(eq);
        }
      }
    }

    // Gather candidates from cache, MongoDB, and live Google News topic RSS for the exact story
    const topicQuery = keywordList.slice(0, 5).join(' ');
    const [cachedPool, mongoPool, topicPool] = await Promise.all([
      this.fetchPublisherFeeds(),
      this.queryMongoArticles(topicQuery, null, null),
      this.fetchTopicRSS(topicQuery, baseArticle.category),
    ]);

    const seenCandidate = new Set();
    const candidatePool = [];
    for (const art of [...topicPool, ...cachedPool, ...mongoPool]) {
      const normTitle = (art.title || '').toLowerCase().trim().slice(0, 60);
      if (!normTitle) continue;
      if (baseUrl && art.url && art.url === baseUrl) continue;
      if (normTitle === baseTitleLower.slice(0, 60)) continue;
      if (seenCandidate.has(normTitle) || (art.url && seenCandidate.has(art.url))) continue;
      seenCandidate.add(normTitle);
      if (art.url) seenCandidate.add(art.url);
      candidatePool.push(art);
    }

    const scoredMatches = [];

    for (const art of candidatePool) {
      const artTitle = (art.title || '').toLowerCase();
      const artDesc = (art.description || '').toLowerCase();
      const artContent = (art.content || '').toLowerCase();
      const artCat = (art.category || '').toLowerCase().trim();
      const artPub = (art.publisher?.name || art.publisher || '').toLowerCase();

      let entityTitleHits = 0;
      let titleHits = 0;
      let totalHits = 0;
      let score = 0;
      const matchedTerms = [];

      for (const kw of expandedKeywords) {
        const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(`\\b${escaped}\\b`, 'i');
        const inTitle = regex.test(artTitle) || (kw.length >= 6 && artTitle.includes(kw));
        const inBody = regex.test(artDesc) || regex.test(artContent);
        const isOrig = keywordList.includes(kw);

        if (inTitle) {
          titleHits++;
          totalHits++;
          if (entitySet.has(kw)) entityTitleHits++;
          score += entitySet.has(kw) ? 18 : isOrig ? 10 : 7;
          matchedTerms.push(kw);
        } else if (inBody) {
          totalHits++;
          score += entitySet.has(kw) ? 8 : isOrig ? 4 : 3;
          matchedTerms.push(kw);
        }
      }

      const sameCategory = Boolean(baseCategory && artCat === baseCategory);
      if (totalHits > 0 && sameCategory) {
        score += 4;
      }

      // Strict relevance gate: prevent single generic word collisions across unrelated topics
      const isRelatable =
        keywordList.length === 1
          ? titleHits >= 1
          : entityTitleHits >= 1 || titleHits >= 2 || (titleHits >= 1 && totalHits >= 2 && sameCategory);

      if (isRelatable) {
        const maxPossible = Math.max(20, Math.min(keywordList.length, 4) * 14);
        const relevancePercent = Math.min(98, Math.max(70, Math.round((score / maxPossible) * 100)));
        scoredMatches.push({
          ...art,
          matchScore: score,
          relevancePercent,
          matchedKeywords: matchedTerms.slice(0, 5),
          isSamePublisher: basePublisher && artPub === basePublisher,
        });
      }
    }

    // Rank: prefer distinct publishers first, then highest matchScore
    scoredMatches.sort((a, b) => {
      if (a.isSamePublisher !== b.isSamePublisher) return a.isSamePublisher ? 1 : -1;
      if (b.matchScore !== a.matchScore) return b.matchScore - a.matchScore;
      return new Date(b.publishedAt || 0) - new Date(a.publishedAt || 0);
    });

    // Deduplicate by publisher so the user sees diverse newsrooms covering the story
    const distinctByPublisher = [];
    const seenPublishers = new Set();
    for (const m of scoredMatches) {
      const pubKey = (m.publisher?.name || m.publisher || '').toLowerCase();
      if (!seenPublishers.has(pubKey)) {
        seenPublishers.add(pubKey);
        distinctByPublisher.push(m);
      }
      if (distinctByPublisher.length >= 5) break;
    }

    return distinctByPublisher;
  }
}

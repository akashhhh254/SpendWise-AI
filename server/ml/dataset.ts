import type {
  ContentCategory,
  CreatorProfile,
  DataSourceGovernance,
  HistoricalPost,
  Platform,
  PostFormat,
  WeeklyTrendPoint,
} from '../../src/types.ts';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function normalRandom(rng: () => number): number {
  const u1 = Math.max(1e-7, rng());
  const u2 = Math.max(1e-7, rng());
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

interface CreatorSeed {
  id: string;
  handleAlias: string;
  platform: Platform;
  category: ContentCategory;
  secondaryCategory: ContentCategory;
  region: string;
  language: string;
  audienceAgePrimary: string;
  audienceCollegeShare: number;
  baseFollowers: number;
  monthlyGrowthRate: number;
  baseViewRatio: number;
  baseEngagementRate: number;
  estimatedFeeInr: number;
  postingCadencePerWeek: number;
  momentumSlope: number; // drift per post
  anomalyProfile?: 'like_spike' | 'erratic_views' | 'missing_shares' | 'ratio_skew';
  brandSafetyTier: 'Strong' | 'Standard' | 'Needs Review';
  bioSummary: string;
  topics: string[];
  formatBias: PostFormat;
}

const CREATOR_SEEDS: CreatorSeed[] = [
  {
    id: 'CR-101',
    handleAlias: 'Creator 101 · Dermatology & SPF',
    platform: 'Instagram Reels',
    category: 'Skincare & Beauty',
    secondaryCategory: 'College Lifestyle',
    region: 'Mumbai & Pune',
    language: 'English / Hindi',
    audienceAgePrimary: '18–24',
    audienceCollegeShare: 0.78,
    baseFollowers: 185000,
    monthlyGrowthRate: 0.036,
    baseViewRatio: 0.62,
    baseEngagementRate: 0.068,
    estimatedFeeInr: 145000,
    postingCadencePerWeek: 3.5,
    momentumSlope: 0.0085,
    brandSafetyTier: 'Strong',
    bioSummary: 'Evidence-focused daily skincare routines and humid-climate UV filter breakdowns for university students.',
    topics: ['Mineral Sunscreen', 'Hostel Skincare', 'No White Cast SPF', 'Monsoon Skin Barrier'],
    formatBias: 'Tutorial / Review',
  },
  {
    id: 'CR-102',
    handleAlias: 'Creator 102 · Campus Vlogs',
    platform: 'YouTube Shorts',
    category: 'College Lifestyle',
    secondaryCategory: 'Skincare & Beauty',
    region: 'Bengaluru & Hyderabad',
    language: 'English',
    audienceAgePrimary: '18–25',
    audienceCollegeShare: 0.84,
    baseFollowers: 260000,
    monthlyGrowthRate: 0.029,
    baseViewRatio: 0.56,
    baseEngagementRate: 0.059,
    estimatedFeeInr: 165000,
    postingCadencePerWeek: 4.0,
    momentumSlope: 0.0065,
    brandSafetyTier: 'Strong',
    bioSummary: 'Fast-paced hostel morning routines, exam-week prep, and outdoor campus festival diaries.',
    topics: ['Campus Morning Routine', 'Budget Beauty Finds', 'Outdoor Fest Prep', 'Hostel Skincare'],
    formatBias: 'Reel / Short',
  },
  {
    id: 'CR-103',
    handleAlias: 'Creator 103 · Everyday Grooming',
    platform: 'Instagram Reels',
    category: 'Skincare & Beauty',
    secondaryCategory: 'Fitness & Sports',
    region: 'Delhi NCR',
    language: 'Hindi / English',
    audienceAgePrimary: '19–25',
    audienceCollegeShare: 0.72,
    baseFollowers: 310000,
    monthlyGrowthRate: 0.024,
    baseViewRatio: 0.44,
    baseEngagementRate: 0.052,
    estimatedFeeInr: 185000,
    postingCadencePerWeek: 3.0,
    momentumSlope: 0.004,
    brandSafetyTier: 'Strong',
    bioSummary: 'Minimalist grooming and outdoor sun protection routines tailored for daily commuters in North India.',
    topics: ['Men Skincare Basics', 'No White Cast SPF', 'Sweat-Resistant Sunscreen', 'Gym Bag Essentials'],
    formatBias: 'Tutorial / Review',
  },
  {
    id: 'CR-104',
    handleAlias: 'Creator 104 · Viral Beauty Hauls',
    platform: 'Instagram Reels',
    category: 'Skincare & Beauty',
    secondaryCategory: 'College Lifestyle',
    region: 'Pan-India Metro',
    language: 'English',
    audienceAgePrimary: '18–26',
    audienceCollegeShare: 0.69,
    baseFollowers: 420000,
    monthlyGrowthRate: 0.041,
    baseViewRatio: 0.51,
    baseEngagementRate: 0.074,
    estimatedFeeInr: 195000,
    postingCadencePerWeek: 3.2,
    momentumSlope: 0.0055,
    anomalyProfile: 'like_spike',
    brandSafetyTier: 'Needs Review',
    bioSummary: 'Rapid product hauls and flash-sale beauty drops with strong headline reach.',
    topics: ['Mineral Sunscreen', 'Budget Beauty Finds', 'Viral Product Tests'],
    formatBias: 'Reel / Short',
  },
  {
    id: 'CR-105',
    handleAlias: 'Creator 105 · Student Skincare Lab',
    platform: 'YouTube Long-form',
    category: 'Skincare & Beauty',
    secondaryCategory: 'Finance & Study',
    region: 'Chennai & Kochi',
    language: 'English',
    audienceAgePrimary: '18–24',
    audienceCollegeShare: 0.81,
    baseFollowers: 142000,
    monthlyGrowthRate: 0.033,
    baseViewRatio: 0.49,
    baseEngagementRate: 0.071,
    estimatedFeeInr: 118000,
    postingCadencePerWeek: 1.5,
    momentumSlope: 0.0075,
    brandSafetyTier: 'Strong',
    bioSummary: 'UV camera wear-tests, ingredient decoding, and value-per-ml sunscreen comparisons for students.',
    topics: ['No White Cast SPF', 'Mineral Sunscreen', 'Budget Beauty Finds', 'Monsoon Skin Barrier'],
    formatBias: 'Tutorial / Review',
  },
  {
    id: 'CR-106',
    handleAlias: 'Creator 106 · College Street Style',
    platform: 'Instagram Reels',
    category: 'College Lifestyle',
    secondaryCategory: 'Travel & Outdoors',
    region: 'Mumbai & Goa',
    language: 'English / Hindi',
    audienceAgePrimary: '18–24',
    audienceCollegeShare: 0.76,
    baseFollowers: 165000,
    monthlyGrowthRate: 0.028,
    baseViewRatio: 0.58,
    baseEngagementRate: 0.064,
    estimatedFeeInr: 128000,
    postingCadencePerWeek: 3.1,
    momentumSlope: 0.0052,
    brandSafetyTier: 'Strong',
    bioSummary: 'Affordable campus outfits, weekend road trips, and summer essentials checklists.',
    topics: ['Outdoor Fest Prep', 'Campus Morning Routine', 'Weekend Trek Gear'],
    formatBias: 'Vlog / Story',
  },
  {
    id: 'CR-107',
    handleAlias: 'Creator 107 · High-Reach Entertainment',
    platform: 'YouTube Shorts',
    category: 'College Lifestyle',
    secondaryCategory: 'Tech & Gadgets',
    region: 'Pan-India',
    language: 'Hindi',
    audienceAgePrimary: '16–26',
    audienceCollegeShare: 0.58,
    baseFollowers: 1350000,
    monthlyGrowthRate: 0.015,
    baseViewRatio: 0.24,
    baseEngagementRate: 0.028,
    estimatedFeeInr: 440000,
    postingCadencePerWeek: 5.0,
    momentumSlope: -0.003,
    brandSafetyTier: 'Standard',
    bioSummary: 'Broad comedy sketches and relatable campus skits with massive subscriber count but diluted topical intent.',
    topics: ['Campus Morning Routine', 'Budget Student Tech'],
    formatBias: 'Reel / Short',
  },
  {
    id: 'CR-108',
    handleAlias: 'Creator 108 · Campus Runners Club',
    platform: 'Instagram Reels',
    category: 'Fitness & Sports',
    secondaryCategory: 'College Lifestyle',
    region: 'Pune & Bengaluru',
    language: 'English',
    audienceAgePrimary: '19–27',
    audienceCollegeShare: 0.73,
    baseFollowers: 112000,
    monthlyGrowthRate: 0.038,
    baseViewRatio: 0.67,
    baseEngagementRate: 0.072,
    estimatedFeeInr: 95000,
    postingCadencePerWeek: 3.0,
    momentumSlope: 0.009,
    brandSafetyTier: 'Strong',
    bioSummary: 'Morning 5K run clubs, outdoor conditioning drills, and heat/sweat skincare testing.',
    topics: ['Sweat-Resistant Sunscreen', 'Gym Bag Essentials', 'Outdoor Fest Prep'],
    formatBias: 'Reel / Short',
  },
  {
    id: 'CR-109',
    handleAlias: 'Creator 109 · Northeast Trail Diaries',
    platform: 'YouTube Long-form',
    category: 'Travel & Outdoors',
    secondaryCategory: 'College Lifestyle',
    region: 'Guwahati & Kolkata',
    language: 'English / Hindi',
    audienceAgePrimary: '19–28',
    audienceCollegeShare: 0.64,
    baseFollowers: 198000,
    monthlyGrowthRate: 0.031,
    baseViewRatio: 0.52,
    baseEngagementRate: 0.062,
    estimatedFeeInr: 138000,
    postingCadencePerWeek: 1.8,
    momentumSlope: 0.006,
    brandSafetyTier: 'Strong',
    bioSummary: 'Backpacking guides for college students covering high-altitude sun exposure and humid trails.',
    topics: ['Weekend Trek Gear', 'Sweat-Resistant Sunscreen', 'Monsoon Skin Barrier'],
    formatBias: 'Vlog / Story',
  },
  {
    id: 'CR-110',
    handleAlias: 'Creator 110 · Pocket Skincare Reviews',
    platform: 'YouTube Shorts',
    category: 'Skincare & Beauty',
    secondaryCategory: 'College Lifestyle',
    region: 'Jaipur & Ahmedabad',
    language: 'Hindi / English',
    audienceAgePrimary: '18–24',
    audienceCollegeShare: 0.8,
    baseFollowers: 94000,
    monthlyGrowthRate: 0.044,
    baseViewRatio: 0.71,
    baseEngagementRate: 0.079,
    estimatedFeeInr: 78000,
    postingCadencePerWeek: 4.0,
    momentumSlope: 0.011,
    brandSafetyTier: 'Strong',
    bioSummary: '60-second honest sunscreen texture checks under natural harsh sunlight for Tier-2 city students.',
    topics: ['No White Cast SPF', 'Budget Beauty Finds', 'Hostel Skincare', 'Mineral Sunscreen'],
    formatBias: 'Reel / Short',
  },
  {
    id: 'CR-111',
    handleAlias: 'Creator 111 · Hostel Athlete',
    platform: 'YouTube Shorts',
    category: 'Fitness & Sports',
    secondaryCategory: 'Skincare & Beauty',
    region: 'Chandigarh & Delhi',
    language: 'Hindi / English',
    audienceAgePrimary: '18–25',
    audienceCollegeShare: 0.79,
    baseFollowers: 154000,
    monthlyGrowthRate: 0.025,
    baseViewRatio: 0.48,
    baseEngagementRate: 0.056,
    estimatedFeeInr: 112000,
    postingCadencePerWeek: 3.4,
    momentumSlope: 0.0045,
    brandSafetyTier: 'Strong',
    bioSummary: 'Strength training, hostel nutrition, and sweat-proof outdoor cricket and football prep.',
    topics: ['Gym Bag Essentials', 'Sweat-Resistant Sunscreen', 'Men Skincare Basics'],
    formatBias: 'Tutorial / Review',
  },
  {
    id: 'CR-112',
    handleAlias: 'Creator 112 · Macro Beauty Authority',
    platform: 'Instagram Reels',
    category: 'Skincare & Beauty',
    secondaryCategory: 'Travel & Outdoors',
    region: 'Mumbai & Delhi',
    language: 'English',
    audienceAgePrimary: '21–32',
    audienceCollegeShare: 0.41,
    baseFollowers: 1180000,
    monthlyGrowthRate: 0.012,
    baseViewRatio: 0.22,
    baseEngagementRate: 0.026,
    estimatedFeeInr: 490000,
    postingCadencePerWeek: 2.2,
    momentumSlope: -0.002,
    brandSafetyTier: 'Strong',
    bioSummary: 'Luxury skincare editorials and international brand launches skewed toward older working professionals.',
    topics: ['Mineral Sunscreen', 'Monsoon Skin Barrier'],
    formatBias: 'Carousel / Breakdown',
  },
  {
    id: 'CR-113',
    handleAlias: 'Creator 113 · Flash Deal Reviews',
    platform: 'Instagram Reels',
    category: 'College Lifestyle',
    secondaryCategory: 'Tech & Gadgets',
    region: 'Indore & Lucknow',
    language: 'Hindi',
    audienceAgePrimary: '18–26',
    audienceCollegeShare: 0.67,
    baseFollowers: 295000,
    monthlyGrowthRate: 0.032,
    baseViewRatio: 0.46,
    baseEngagementRate: 0.061,
    estimatedFeeInr: 132000,
    postingCadencePerWeek: 4.2,
    momentumSlope: 0.003,
    anomalyProfile: 'erratic_views',
    brandSafetyTier: 'Needs Review',
    bioSummary: 'Rapid campus product discounts and gadget promos with high variance across sponsored reels.',
    topics: ['Budget Beauty Finds', 'Budget Student Tech', 'Viral Product Tests'],
    formatBias: 'Reel / Short',
  },
  {
    id: 'CR-114',
    handleAlias: 'Creator 114 · Minimalist Tech Desk',
    platform: 'YouTube Long-form',
    category: 'Tech & Gadgets',
    secondaryCategory: 'Finance & Study',
    region: 'Bengaluru',
    language: 'English',
    audienceAgePrimary: '19–28',
    audienceCollegeShare: 0.61,
    baseFollowers: 340000,
    monthlyGrowthRate: 0.027,
    baseViewRatio: 0.42,
    baseEngagementRate: 0.049,
    estimatedFeeInr: 225000,
    postingCadencePerWeek: 1.5,
    momentumSlope: 0.0045,
    brandSafetyTier: 'Strong',
    bioSummary: 'Laptop bags, desk lighting, and engineering student productivity setups.',
    topics: ['Budget Student Tech', 'AI Study Workflows', 'Campus Morning Routine'],
    formatBias: 'Tutorial / Review',
  },
  {
    id: 'CR-115',
    handleAlias: 'Creator 115 · Study With Calm',
    platform: 'YouTube Shorts',
    category: 'Finance & Study',
    secondaryCategory: 'College Lifestyle',
    region: 'Hyderabad & Pune',
    language: 'English / Hindi',
    audienceAgePrimary: '18–23',
    audienceCollegeShare: 0.89,
    baseFollowers: 178000,
    monthlyGrowthRate: 0.035,
    baseViewRatio: 0.54,
    baseEngagementRate: 0.066,
    estimatedFeeInr: 122000,
    postingCadencePerWeek: 3.6,
    momentumSlope: 0.007,
    brandSafetyTier: 'Strong',
    bioSummary: 'Daily placement prep, campus routines, and smart student spending breakdowns.',
    topics: ['AI Study Workflows', 'Campus Morning Routine', 'Student Money Hacks'],
    formatBias: 'Carousel / Breakdown',
  },
  {
    id: 'CR-116',
    handleAlias: 'Creator 116 · UV & Humidity Science',
    platform: 'Instagram Reels',
    category: 'Skincare & Beauty',
    secondaryCategory: 'Fitness & Sports',
    region: 'Kochi & Bengaluru',
    language: 'English',
    audienceAgePrimary: '19–26',
    audienceCollegeShare: 0.71,
    baseFollowers: 128000,
    monthlyGrowthRate: 0.039,
    baseViewRatio: 0.64,
    baseEngagementRate: 0.075,
    estimatedFeeInr: 108000,
    postingCadencePerWeek: 2.8,
    momentumSlope: 0.0088,
    brandSafetyTier: 'Strong',
    bioSummary: 'Short visual explainers on SPF filters, sweating, reapplication myths, and coastal humidity.',
    topics: ['Mineral Sunscreen', 'Sweat-Resistant Sunscreen', 'Monsoon Skin Barrier', 'No White Cast SPF'],
    formatBias: 'Carousel / Breakdown',
  },
  {
    id: 'CR-117',
    handleAlias: 'Creator 117 · Hostel Weekend Trips',
    platform: 'Instagram Reels',
    category: 'Travel & Outdoors',
    secondaryCategory: 'College Lifestyle',
    region: 'Dehradun & Delhi',
    language: 'Hindi / English',
    audienceAgePrimary: '18–25',
    audienceCollegeShare: 0.75,
    baseFollowers: 215000,
    monthlyGrowthRate: 0.026,
    baseViewRatio: 0.49,
    baseEngagementRate: 0.058,
    estimatedFeeInr: 148000,
    postingCadencePerWeek: 2.6,
    momentumSlope: 0.0038,
    brandSafetyTier: 'Strong',
    bioSummary: 'Affordable student treks across Uttarakhand and Himachal with practical backpack gear tips.',
    topics: ['Weekend Trek Gear', 'Outdoor Fest Prep', 'Sweat-Resistant Sunscreen'],
    formatBias: 'Vlog / Story',
  },
  {
    id: 'CR-118',
    handleAlias: 'Creator 118 · Mega Tech Unboxing',
    platform: 'YouTube Long-form',
    category: 'Tech & Gadgets',
    secondaryCategory: 'College Lifestyle',
    region: 'Pan-India',
    language: 'Hindi / English',
    audienceAgePrimary: '18–34',
    audienceCollegeShare: 0.47,
    baseFollowers: 1620000,
    monthlyGrowthRate: 0.011,
    baseViewRatio: 0.19,
    baseEngagementRate: 0.024,
    estimatedFeeInr: 560000,
    postingCadencePerWeek: 2.0,
    momentumSlope: -0.0035,
    brandSafetyTier: 'Strong',
    bioSummary: 'Flagship smartphone unboxings and general gadget comparisons with very large subscriber footprint.',
    topics: ['Budget Student Tech', 'AI Study Workflows'],
    formatBias: 'Tutorial / Review',
  },
  {
    id: 'CR-119',
    handleAlias: 'Creator 119 · Campus Beauty Diary',
    platform: 'Instagram Reels',
    category: 'Skincare & Beauty',
    secondaryCategory: 'College Lifestyle',
    region: 'Kolkata & Bhubaneswar',
    language: 'English / Hindi',
    audienceAgePrimary: '18–23',
    audienceCollegeShare: 0.85,
    baseFollowers: 86000,
    monthlyGrowthRate: 0.042,
    baseViewRatio: 0.69,
    baseEngagementRate: 0.077,
    estimatedFeeInr: 72000,
    postingCadencePerWeek: 3.4,
    momentumSlope: 0.0095,
    brandSafetyTier: 'Strong',
    bioSummary: '5-minute morning get-ready-with-me videos tailored for humid eastern campus mornings.',
    topics: ['Hostel Skincare', 'Campus Morning Routine', 'No White Cast SPF', 'Monsoon Skin Barrier'],
    formatBias: 'Reel / Short',
  },
  {
    id: 'CR-120',
    handleAlias: 'Creator 120 · Daily Mobility & Core',
    platform: 'YouTube Shorts',
    category: 'Fitness & Sports',
    secondaryCategory: 'College Lifestyle',
    region: 'Mumbai & Thane',
    language: 'English',
    audienceAgePrimary: '20–29',
    audienceCollegeShare: 0.56,
    baseFollowers: 230000,
    monthlyGrowthRate: 0.022,
    baseViewRatio: 0.45,
    baseEngagementRate: 0.051,
    estimatedFeeInr: 158000,
    postingCadencePerWeek: 3.2,
    momentumSlope: 0.0022,
    brandSafetyTier: 'Strong',
    bioSummary: 'Outdoor bodyweight circuits, recovery habits, and morning sunlight routines.',
    topics: ['Gym Bag Essentials', 'Sweat-Resistant Sunscreen'],
    formatBias: 'Reel / Short',
  },
  {
    id: 'CR-121',
    handleAlias: 'Creator 121 · Unverified Trend Clips',
    platform: 'YouTube Shorts',
    category: 'College Lifestyle',
    secondaryCategory: 'Travel & Outdoors',
    region: 'Delhi & Jaipur',
    language: 'Hindi',
    audienceAgePrimary: '17–24',
    audienceCollegeShare: 0.72,
    baseFollowers: 380000,
    monthlyGrowthRate: 0.037,
    baseViewRatio: 0.53,
    baseEngagementRate: 0.069,
    estimatedFeeInr: 170000,
    postingCadencePerWeek: 4.5,
    momentumSlope: 0.004,
    anomalyProfile: 'ratio_skew',
    brandSafetyTier: 'Needs Review',
    bioSummary: 'High-frequency remix clips covering campus trends with sparse comment depth relative to views.',
    topics: ['Outdoor Fest Prep', 'Viral Product Tests', 'Budget Beauty Finds'],
    formatBias: 'Reel / Short',
  },
  {
    id: 'CR-122',
    handleAlias: 'Creator 122 · Student Finance Desk',
    platform: 'Instagram Reels',
    category: 'Finance & Study',
    secondaryCategory: 'Tech & Gadgets',
    region: 'Bengaluru & Mumbai',
    language: 'English',
    audienceAgePrimary: '19–26',
    audienceCollegeShare: 0.7,
    baseFollowers: 245000,
    monthlyGrowthRate: 0.028,
    baseViewRatio: 0.47,
    baseEngagementRate: 0.057,
    estimatedFeeInr: 172000,
    postingCadencePerWeek: 2.8,
    momentumSlope: 0.005,
    brandSafetyTier: 'Strong',
    bioSummary: 'Student budgets, internship savings, and value-oriented monthly essential checklists.',
    topics: ['Student Money Hacks', 'Budget Beauty Finds', 'Budget Student Tech'],
    formatBias: 'Carousel / Breakdown',
  },
  {
    id: 'CR-123',
    handleAlias: 'Creator 123 · South Campus Grooming',
    platform: 'YouTube Long-form',
    category: 'Skincare & Beauty',
    secondaryCategory: 'College Lifestyle',
    region: 'Hyderabad & Chennai',
    language: 'English',
    audienceAgePrimary: '18–25',
    audienceCollegeShare: 0.77,
    baseFollowers: 132000,
    monthlyGrowthRate: 0.029,
    baseViewRatio: 0.46,
    baseEngagementRate: 0.061,
    estimatedFeeInr: 105000,
    postingCadencePerWeek: 1.6,
    momentumSlope: 0.0058,
    brandSafetyTier: 'Strong',
    bioSummary: 'Practical tropical-weather grooming routines focused on non-greasy daily sun protection.',
    topics: ['Men Skincare Basics', 'No White Cast SPF', 'Hostel Skincare'],
    formatBias: 'Tutorial / Review',
  },
  {
    id: 'CR-124',
    handleAlias: 'Creator 124 · College Tech Hacks',
    platform: 'Instagram Reels',
    category: 'Tech & Gadgets',
    secondaryCategory: 'Finance & Study',
    region: 'Pune & Noida',
    language: 'Hindi / English',
    audienceAgePrimary: '18–24',
    audienceCollegeShare: 0.86,
    baseFollowers: 175000,
    monthlyGrowthRate: 0.036,
    baseViewRatio: 0.59,
    baseEngagementRate: 0.065,
    estimatedFeeInr: 126000,
    postingCadencePerWeek: 3.5,
    momentumSlope: 0.0072,
    brandSafetyTier: 'Strong',
    bioSummary: 'Shortcuts, apps, and gear comparisons built specifically for undergraduate engineering and design students.',
    topics: ['AI Study Workflows', 'Budget Student Tech', 'Student Money Hacks'],
    formatBias: 'Tutorial / Review',
  },
  {
    id: 'CR-125',
    handleAlias: 'Creator 125 · Macro Fitness Star',
    platform: 'Instagram Reels',
    category: 'Fitness & Sports',
    secondaryCategory: 'Travel & Outdoors',
    region: 'Pan-India',
    language: 'English / Hindi',
    audienceAgePrimary: '20–32',
    audienceCollegeShare: 0.44,
    baseFollowers: 980000,
    monthlyGrowthRate: 0.014,
    baseViewRatio: 0.27,
    baseEngagementRate: 0.031,
    estimatedFeeInr: 390000,
    postingCadencePerWeek: 2.5,
    momentumSlope: -0.001,
    brandSafetyTier: 'Strong',
    bioSummary: 'Mainstream fitness coaching with strong visual polish and broad metro reach.',
    topics: ['Gym Bag Essentials', 'Sweat-Resistant Sunscreen'],
    formatBias: 'Reel / Short',
  },
  {
    id: 'CR-126',
    handleAlias: 'Creator 126 · Incomplete Metrics Feed',
    platform: 'YouTube Shorts',
    category: 'Skincare & Beauty',
    secondaryCategory: 'Travel & Outdoors',
    region: 'Surat & Ahmedabad',
    language: 'Hindi',
    audienceAgePrimary: '18–25',
    audienceCollegeShare: 0.68,
    baseFollowers: 210000,
    monthlyGrowthRate: 0.021,
    baseViewRatio: 0.44,
    baseEngagementRate: 0.048,
    estimatedFeeInr: 118000,
    postingCadencePerWeek: 2.9,
    momentumSlope: 0.0025,
    anomalyProfile: 'missing_shares',
    brandSafetyTier: 'Standard',
    bioSummary: 'Cross-posted short beauty clips with partial reporting exports across recent months.',
    topics: ['Budget Beauty Finds', 'Hostel Skincare', 'Monsoon Skin Barrier'],
    formatBias: 'Reel / Short',
  },
  {
    id: 'CR-127',
    handleAlias: 'Creator 127 · Campus Cycling & Outdoors',
    platform: 'YouTube Long-form',
    category: 'Travel & Outdoors',
    secondaryCategory: 'Fitness & Sports',
    region: 'Bengaluru & Mysuru',
    language: 'English',
    audienceAgePrimary: '19–26',
    audienceCollegeShare: 0.66,
    baseFollowers: 118000,
    monthlyGrowthRate: 0.032,
    baseViewRatio: 0.55,
    baseEngagementRate: 0.067,
    estimatedFeeInr: 96000,
    postingCadencePerWeek: 1.7,
    momentumSlope: 0.0068,
    brandSafetyTier: 'Strong',
    bioSummary: 'Long-ride endurance tests, UV clothing comparisons, and monsoon commute essentials.',
    topics: ['Weekend Trek Gear', 'Sweat-Resistant Sunscreen', 'Outdoor Fest Prep'],
    formatBias: 'Vlog / Story',
  },
  {
    id: 'CR-128',
    handleAlias: 'Creator 128 · Budget Beauty Breakdowns',
    platform: 'Instagram Reels',
    category: 'Skincare & Beauty',
    secondaryCategory: 'Finance & Study',
    region: 'Nagpur & Pune',
    language: 'English / Hindi',
    audienceAgePrimary: '18–24',
    audienceCollegeShare: 0.83,
    baseFollowers: 122000,
    monthlyGrowthRate: 0.037,
    baseViewRatio: 0.63,
    baseEngagementRate: 0.073,
    estimatedFeeInr: 99000,
    postingCadencePerWeek: 3.1,
    momentumSlope: 0.0082,
    brandSafetyTier: 'Strong',
    bioSummary: 'Cost-per-wear skincare sheets and honest drugstore SPF tests designed for student allowances.',
    topics: ['Budget Beauty Finds', 'No White Cast SPF', 'Student Money Hacks', 'Hostel Skincare'],
    formatBias: 'Carousel / Breakdown',
  },
];

export const TOPIC_CATALOG: Array<{
  topic: string;
  category: ContentCategory;
  baseLevel: number;
  slopePerWeek: number;
  seasonalAmp: number;
  seasonalPhase: number;
  baseEr: number;
}> = [
  {
    topic: 'No White Cast SPF',
    category: 'Skincare & Beauty',
    baseLevel: 68,
    slopePerWeek: 1.15,
    seasonalAmp: 12,
    seasonalPhase: 0.4,
    baseEr: 0.072,
  },
  {
    topic: 'Sweat-Resistant Sunscreen',
    category: 'Fitness & Sports',
    baseLevel: 54,
    slopePerWeek: 0.98,
    seasonalAmp: 14,
    seasonalPhase: 0.2,
    baseEr: 0.068,
  },
  {
    topic: 'Hostel Skincare',
    category: 'College Lifestyle',
    baseLevel: 62,
    slopePerWeek: 0.86,
    seasonalAmp: 8,
    seasonalPhase: 1.1,
    baseEr: 0.069,
  },
  {
    topic: 'Mineral Sunscreen',
    category: 'Skincare & Beauty',
    baseLevel: 64,
    slopePerWeek: 0.78,
    seasonalAmp: 10,
    seasonalPhase: 0.6,
    baseEr: 0.064,
  },
  {
    topic: 'Budget Beauty Finds',
    category: 'Skincare & Beauty',
    baseLevel: 76,
    slopePerWeek: 0.62,
    seasonalAmp: 7,
    seasonalPhase: 2.0,
    baseEr: 0.066,
  },
  {
    topic: 'Campus Morning Routine',
    category: 'College Lifestyle',
    baseLevel: 71,
    slopePerWeek: 0.52,
    seasonalAmp: 9,
    seasonalPhase: 1.4,
    baseEr: 0.06,
  },
  {
    topic: 'Monsoon Skin Barrier',
    category: 'Skincare & Beauty',
    baseLevel: 52,
    slopePerWeek: 0.34,
    seasonalAmp: 15,
    seasonalPhase: 3.1,
    baseEr: 0.058,
  },
  {
    topic: 'Outdoor Fest Prep',
    category: 'College Lifestyle',
    baseLevel: 49,
    slopePerWeek: 0.82,
    seasonalAmp: 11,
    seasonalPhase: 0.9,
    baseEr: 0.062,
  },
  {
    topic: 'Men Skincare Basics',
    category: 'Skincare & Beauty',
    baseLevel: 58,
    slopePerWeek: 0.74,
    seasonalAmp: 6,
    seasonalPhase: 0.3,
    baseEr: 0.059,
  },
  {
    topic: 'Weekend Trek Gear',
    category: 'Travel & Outdoors',
    baseLevel: 61,
    slopePerWeek: 0.45,
    seasonalAmp: 10,
    seasonalPhase: 2.6,
    baseEr: 0.061,
  },
  {
    topic: 'AI Study Workflows',
    category: 'Finance & Study',
    baseLevel: 74,
    slopePerWeek: 1.05,
    seasonalAmp: 6,
    seasonalPhase: 1.5,
    baseEr: 0.063,
  },
  {
    topic: 'Viral Product Tests',
    category: 'College Lifestyle',
    baseLevel: 79,
    slopePerWeek: -0.35,
    seasonalAmp: 8,
    seasonalPhase: 0.7,
    baseEr: 0.052,
  },
  {
    topic: 'Budget Student Tech',
    category: 'Tech & Gadgets',
    baseLevel: 72,
    slopePerWeek: 0.25,
    seasonalAmp: 7,
    seasonalPhase: 2.2,
    baseEr: 0.049,
  },
  {
    topic: 'Gym Bag Essentials',
    category: 'Fitness & Sports',
    baseLevel: 56,
    slopePerWeek: 0.41,
    seasonalAmp: 5,
    seasonalPhase: 0.5,
    baseEr: 0.055,
  },
  {
    topic: 'Student Money Hacks',
    category: 'Finance & Study',
    baseLevel: 67,
    slopePerWeek: 0.38,
    seasonalAmp: 4,
    seasonalPhase: 1.9,
    baseEr: 0.057,
  },
];

export const DATA_SOURCES_GOVERNANCE: DataSourceGovernance[] = [
  {
    name: 'Kaggle — Instagram Analytics Dataset',
    sourceUrl: 'https://www.kaggle.com/datasets',
    license: 'CC BY 4.0 (Attribution 4.0 International)',
    accessDate: '2026-12-28',
    status: 'Schema Reference',
    availableFields: ['post_date', 'media_type', 'content_category', 'likes', 'comments', 'shares', 'saves', 'caption_length'],
    missingFields: ['historical_follower_count_at_post_time', 'creator_rate_card_inr', 'verified_audience_age_split'],
    limitations: 'Used strictly as schema and empirical distribution reference. Sandbox container cannot query Kaggle authenticated downloads directly.',
  },
  {
    name: 'Kaggle — Viral Social Media Trends & Engagement',
    sourceUrl: 'https://www.kaggle.com/datasets',
    license: 'CC0: Public Domain',
    accessDate: '2026-12-28',
    status: 'Schema Reference',
    availableFields: ['platform', 'hashtag_topic', 'views', 'likes', 'comments', 'shares', 'engagement_rate'],
    missingFields: ['creator_level_longitudinal_history', 'indian_regional_pricing'],
    limitations: 'Informs cross-platform view-to-engagement ratios and short-form vs long-form variance structure.',
  },
  {
    name: 'SpendWise Calibrated Longitudinal Benchmark',
    sourceUrl: 'local://server/ml/dataset.ts',
    license: 'Internal Synthetic Benchmark (MIT)',
    accessDate: '2026-12-28',
    status: 'Simulated Benchmark',
    availableFields: [
      'creator_id (anonymized)',
      'platform',
      'post_date (18 months chronological)',
      'followers_at_time',
      'views',
      'likes',
      'comments',
      'shares (with realistic missingness)',
      'saves',
      'estimated_fee_inr (simulated)',
    ],
    missingFields: ['live_api_oauth_telemetry', 'contracted_creator_quotes', 'post_campaign_conversion_sales'],
    limitations: 'All post rows, weekly topic series, and INR rate cards are deterministically simulated and calibrated to public social-media benchmarks so the ML pipeline trains, evaluates, and runs offline without fabricating live API claims.',
  },
  {
    name: 'SpendWise Trained Model Artifact',
    sourceUrl: 'local://data/trained_model.json',
    license: 'Generated Locally at Startup',
    accessDate: '2026-12-28',
    status: 'Model Generated',
    availableFields: ['gbm_tree_ensemble', 'random_forest_ensemble', 'ridge_weights', 'conformal_q80_quantile', 'evaluation_report'],
    missingFields: ['image_video_frame_embeddings', 'audio_transcript_features'],
    limitations: 'Chronological split (70% train / 15% calibration / 15% test). Models tabular lagged performance features only; visual hook quality and off-platform press events are unobserved.',
  },
];

export interface GeneratedDataset {
  creators: CreatorProfile[];
  posts: HistoricalPost[];
  rawDuplicatesInjected: number;
  topicHistory: Record<string, WeeklyTrendPoint[]>;
}

export function buildCalibratedDataset(seed = 202701): GeneratedDataset {
  const rng = mulberry32(seed);
  const startDate = new Date('2025-07-01T00:00:00Z').getTime();
  const totalDays = 540; // ~18 months up to late Dec 2026
  const postsPerCreator = 40;

  const allPosts: HistoricalPost[] = [];
  const creatorProfiles: CreatorProfile[] = [];

  for (const c of CREATOR_SEEDS) {
    const creatorPosts: HistoricalPost[] = [];
    const formats: PostFormat[] = ['Reel / Short', 'Tutorial / Review', 'Vlog / Story', 'Carousel / Breakdown'];
    let lastViews = c.baseFollowers * c.baseViewRatio;

    for (let i = 0; i < postsPerCreator; i++) {
      const progress = i / (postsPerCreator - 1);
      const jitterDays = Math.floor(rng() * 5);
      const dayOffset = Math.min(totalDays, Math.floor(progress * totalDays) + jitterDays);
      const postDateObj = new Date(startDate + dayOffset * 86400000);
      const postDate = postDateObj.toISOString().slice(0, 10);

      const monthIdx = postDateObj.getUTCMonth();
      const weekOfYear = (postDateObj.getUTCMonth() * 4.33 + postDateObj.getUTCDate() / 7);
      const seasonalBoost =
        c.category === 'Skincare & Beauty'
          ? 1 + 0.19 * Math.sin(((monthIdx - 1) / 12) * Math.PI * 2)
          : c.category === 'Travel & Outdoors'
          ? 1 + 0.15 * Math.cos(((monthIdx - 10) / 12) * Math.PI * 2)
          : 1 + 0.08 * Math.sin((weekOfYear / 52) * Math.PI * 2);

      const monthsElapsed = dayOffset / 30;
      const followersAtTime = Math.round(
        c.baseFollowers * Math.pow(1 + c.monthlyGrowthRate, monthsElapsed - 16)
      );

      const postFormat = rng() < 0.6 ? c.formatBias : formats[Math.floor(rng() * formats.length)];
      const formatMult =
        postFormat === 'Reel / Short'
          ? 1.14
          : postFormat === 'Tutorial / Review'
          ? 1.03
          : postFormat === 'Vlog / Story'
          ? 0.94
          : 0.91;

      const platformNoise = c.platform === 'YouTube Long-form' ? 0.21 : 0.24;
      const isSponsored = rng() < 0.22;
      const sponsorMult = isSponsored ? 0.87 : 1.0;

      const driftMult = 1 + c.momentumSlope * (i - 18);
      const autoregMult = 0.68 + 0.32 * (lastViews / Math.max(1, followersAtTime * c.baseViewRatio));

      let noise = Math.exp(normalRandom(rng) * platformNoise);
      if (c.anomalyProfile === 'erratic_views' && i % 5 === 0) {
        noise *= rng() < 0.5 ? 2.45 : 0.29;
      }

      const expectedViews =
        followersAtTime * c.baseViewRatio * Math.max(0.55, driftMult) * seasonalBoost * formatMult * sponsorMult * autoregMult;
      const views = Math.max(2500, Math.round(expectedViews * noise));
      lastViews = 0.55 * lastViews + 0.45 * views;

      let er = Math.max(0.011, c.baseEngagementRate * (0.85 + 0.3 * rng()) * (isSponsored ? 0.9 : 1.02));
      if (postFormat === 'Tutorial / Review' || postFormat === 'Carousel / Breakdown') {
        er *= 1.08;
      }

      let likes = Math.round(views * er * (0.76 + 0.08 * rng()));
      let comments = Math.round(likes * (0.045 + 0.025 * rng()));
      let shares: number | null = Math.round(likes * (0.14 + 0.08 * rng()));
      let saves: number | null = Math.round(likes * (0.21 + 0.1 * rng()));

      // Inject realistic statistical anomaly patterns for Campaign Auditor testing
      if (c.anomalyProfile === 'like_spike' && i >= postsPerCreator - 12 && i % 2 === 0) {
        likes = Math.round(views * (0.22 + 0.06 * rng()));
        comments = Math.max(8, Math.round(likes * 0.0045));
      } else if (c.anomalyProfile === 'ratio_skew' && i >= postsPerCreator - 15) {
        comments = Math.max(5, Math.round(likes * 0.006));
        shares = Math.round(likes * 0.012);
      } else if (c.anomalyProfile === 'missing_shares' && i % 2 === 0) {
        shares = null;
        saves = null;
      } else if (rng() < 0.045) {
        shares = null;
      }

      const finalEr = Number(((likes + comments + (shares ?? 0) + (saves ?? 0)) / Math.max(1, views)).toFixed(4));
      const topic = c.topics[i % c.topics.length];
      const captionLength = Math.round(65 + rng() * 190);

      const post: HistoricalPost = {
        postId: `${c.id}-P${String(i + 1).padStart(3, '0')}`,
        creatorId: c.id,
        platform: c.platform,
        category: c.category,
        postFormat,
        postDate,
        topic,
        followersAtTime,
        views,
        likes,
        comments,
        shares,
        saves,
        engagementRate: finalEr,
        captionLength,
        isSponsored,
        dataOrigin: 'synthetic-calibrated',
      };

      creatorPosts.push(post);
      allPosts.push(post);
    }

    creatorPosts.sort((a, b) => a.postDate.localeCompare(b.postDate));
    const avgHistoricalViews = Math.round(
      creatorPosts.reduce((s, p) => s + p.views, 0) / creatorPosts.length
    );
    const recent5 = creatorPosts.slice(-5);
    const recent5AvgViews = Math.round(
      recent5.reduce((s, p) => s + p.views, 0) / recent5.length
    );
    const avgEngagementRate = Number(
      (creatorPosts.reduce((s, p) => s + p.engagementRate, 0) / creatorPosts.length).toFixed(4)
    );
    const missingShareRate = Number(
      (creatorPosts.filter((p) => p.shares === null).length / creatorPosts.length).toFixed(3)
    );
    const latestFollowers = creatorPosts[creatorPosts.length - 1].followersAtTime;

    creatorProfiles.push({
      creatorId: c.id,
      handleAlias: c.handleAlias,
      platform: c.platform,
      category: c.category,
      secondaryCategory: c.secondaryCategory,
      region: c.region,
      language: c.language,
      audienceAgePrimary: c.audienceAgePrimary,
      audienceCollegeShare: c.audienceCollegeShare,
      followers: latestFollowers,
      estimatedFeeInr: c.estimatedFeeInr,
      priceSource: 'simulated-rate-card',
      postingCadencePerWeek: c.postingCadencePerWeek,
      brandSafetyTier: c.brandSafetyTier,
      bioSummary: c.bioSummary,
      avgHistoricalViews,
      recent5AvgViews,
      avgEngagementRate,
      missingShareRate,
      postCount: creatorPosts.length,
      lastPostDate: creatorPosts[creatorPosts.length - 1].postDate,
      topicsCovered: c.topics,
    });
  }

  // Inject a small set of exact duplicate rows so preprocessing explicitly removes them
  const rawDuplicatesInjected = 6;
  for (let d = 0; d < rawDuplicatesInjected; d++) {
    allPosts.push({ ...allPosts[d * 37] });
  }

  // Build 36 weeks of historical topic time series ending Dec 21, 2026
  const topicHistory: Record<string, WeeklyTrendPoint[]> = {};
  const endWeekMs = new Date('2026-12-21T00:00:00Z').getTime();
  const weeks = 36;

  for (const t of TOPIC_CATALOG) {
    const series: WeeklyTrendPoint[] = [];
    for (let w = 0; w < weeks; w++) {
      const weekMs = endWeekMs - (weeks - 1 - w) * 7 * 86400000;
      const weekStart = new Date(weekMs).toISOString().slice(0, 10);
      const season = t.seasonalAmp * Math.sin((w / 26) * Math.PI * 2 + t.seasonalPhase);
      const noise = normalRandom(rng) * 3.1;
      const volumeIndex = Math.max(20, Number((t.baseLevel + t.slopePerWeek * w + season + noise).toFixed(1)));
      const avgEngagementRate = Math.max(
        0.02,
        Number((t.baseEr + 0.0003 * t.slopePerWeek * w + normalRandom(rng) * 0.003).toFixed(4))
      );
      series.push({
        weekIndex: w,
        weekStart,
        volumeIndex,
        avgEngagementRate,
      });
    }
    topicHistory[t.topic] = series;
  }

  return {
    creators: creatorProfiles,
    posts: allPosts,
    rawDuplicatesInjected,
    topicHistory,
  };
}

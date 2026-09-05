
// ==========================================
// EVBUZ CORE NAMESPACE & EVENT DELEGATOR
// ==========================================
window.EVBUZ = window.EVBUZ || {};

// Global Error Boundary
window.onerror = function(msg, url, line, col, error) {
  console.error("Global Error Boundary Caught:", msg, "at line", line);
  return false;
};
window.onunhandledrejection = function(event) {
  console.error("Unhandled Promise Rejection:", event.reason);
};

// Central Safe Storage Utility (Protects Safari Private Mode and Corrupted JSON)
const SafeStorage = {
  get(key, defaultVal = null) {
    try {
      const val = localStorage.getItem(key);
      return val !== null ? val : defaultVal;
    } catch (e) {
      return defaultVal;
    }
  },
  getJSON(key, defaultVal = null) {
    try {
      const val = localStorage.getItem(key);
      if (!val) return defaultVal;
      return JSON.parse(val);
    } catch (e) {
      return defaultVal;
    }
  },
  set(key, val) {
    try {
      localStorage.setItem(key, String(val));
      return true;
    } catch (e) {
      return false;
    }
  },
  setJSON(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
      return true;
    } catch (e) {
      return false;
    }
  }
};
window.SafeStorage = SafeStorage;

// Event Delegator
document.addEventListener('DOMContentLoaded', () => {
  // Global Escape key dismissals
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (document.getElementById('blogModal')?.classList.contains('active-modal')) {
        closeBlogModal();
      } else if (document.getElementById('carModal')?.classList.contains('active-modal')) {
        closeModal();
      } else if (document.getElementById('changelogModal')?.classList.contains('active-modal')) {
        closeChangelogModal();
      } else if (document.getElementById('settingsDrawer')?.classList.contains('active-drawer')) {
        toggleSettingsDrawer();
      } else if (document.getElementById('soundscapePanel')?.style.display === 'block') {
        toggleSoundscapePanel();
      }
    }
  });

  // Modal Backdrop click dismissals
  document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) {
        if (backdrop.id === 'carModal') closeModal();
        if (backdrop.id === 'blogModal') closeBlogModal();
        if (backdrop.id === 'changelogModal') closeChangelogModal();
      }
    });
  });

  // Keyboard accessibility delegation for Enter / Space on interactive nodes
  document.body.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      let target = e.target;
      while (target && target !== document.body) {
        if (target.hasAttribute('data-action') && target.getAttribute('data-trigger') === 'click') {
          if (target.tagName !== 'INPUT' && target.tagName !== 'TEXTAREA') {
            e.preventDefault();
            target.click();
            break;
          }
        }
        target = target.parentElement;
      }
    }
  });

  ['click', 'input', 'change', 'dragover', 'drop', 'dragenter', 'dragleave'].forEach(eventType => {
    document.body.addEventListener(eventType, (e) => {
      if (eventType === 'dragover' || eventType === 'dragenter') {
        let dragTarget = e.target;
        while (dragTarget && dragTarget !== document.body) {
          if (dragTarget.getAttribute('data-trigger') === 'drop') {
            e.preventDefault();
            dragTarget.classList.add('drag-over');
            break;
          }
          dragTarget = dragTarget.parentElement;
        }
      }
      if (eventType === 'dragleave') {
        let dragTarget = e.target;
        while (dragTarget && dragTarget !== document.body) {
          if (dragTarget.getAttribute('data-trigger') === 'drop') {
            dragTarget.classList.remove('drag-over');
            break;
          }
          dragTarget = dragTarget.parentElement;
        }
      }
      let target = e.target;
      while (target && target !== document.body) {
        if (target.hasAttribute('data-action') && target.getAttribute('data-trigger') === eventType) {
          const action = target.getAttribute('data-action');
          const argsStr = target.getAttribute('data-args');
          const args = argsStr ? argsStr.split(',') : [];
          
          if (eventType === 'input' || eventType === 'change') {
            args.push(target.value);
          }
          
          if (eventType === 'dragover' || eventType === 'drop') {
            args.push(e);
          }
          
          // Special handlers
          if (action === 'switchTabHome') {
            if (typeof switchTab === 'function') switchTab('home');
            window.scrollTo({top:0, behavior:'smooth'});
            if(eventType === 'click') e.preventDefault();
            return;
          }
          if (action === 'hwTempUpdate') {
            document.getElementById('hwTempVal').innerText = target.value;
            if (typeof runHighwaySim === 'function') runHighwaySim();
            return;
          }

          if (target.tagName === 'A' && target.getAttribute('href') === '#') {
            e.preventDefault();
          }

          // Call global function
          if (typeof window[action] === 'function') {
            if (eventType === 'dragover') e.preventDefault(); // necessary for drag/drop
            window[action](...args);
          }
          break; // Stop climbing DOM tree once an action is found
        }
        target = target.parentElement;
      }
    });
  });
});

// Debounce Utility
function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

// Localized Integer Parser to prevent NaN issues in Bangla
function parseLocalizedInt(str) {
  if (str === null || str === undefined) return 0;
  const s = String(str);
  const banglaDigits = {'০':'0','১':'1','২':'2','৩':'3','৪':'4','৫':'5','৬':'6','৭':'7','৮':'8','৯':'9'};
  const cleanStr = s.replace(/,/g, '').replace(/[০-৯]/g, d => banglaDigits[d]);
  return parseInt(cleanStr.replace(/[^0-9-]/g, ''), 10) || 0;
}

/* ==========================================
   EVBUZ APPLICATION ENGINE (JAVASCRIPT)
   Interactivity, Math Calculators & Database
   ========================================== */

// 1. GLOBAL MARKET CONFIGURATION VARIABLES (Flexibility Core)
let GLOBAL_MARKET_RATES = {
  usdRate: 117.00,       // BDT bank conversion rate per 1 USD
  octanePrice: 125.00,   // BDT per Liter
  dpdcRate: 8.50        // BDT per kWh residential peak
};

// Load saved market rates if available
const savedRates = SafeStorage.getJSON("GLOBAL_MARKET_RATES");
if (savedRates) {
  GLOBAL_MARKET_RATES = savedRates;
}

// 1.5 GLOBAL BILINGUAL TRANSLATION SYSTEM
let currentLanguage = SafeStorage.get("language", "en");

const TRANSLATIONS = {
  en: {
    // Nav
    nav_home: "Home",
    nav_showroom: "Showroom",
    nav_tools: "Tools",
    nav_blog: "Blog",
    nav_feed: "Feed",
    nav_directory: "Directory",

    // Headers
    showroom_title: 'Car <span class="text-gradient">Showroom</span>',
    showroom_subtitle: "Popular Electric & Hybrid Vehicles trending in Bangladesh.",
    tools_title: 'Calculators & <span class="text-gradient">Tools</span>',
    tools_subtitle: "Custom tools calculated for Bangladesh's road taxes, auction sheets, and traffic rates.",
    feed_title: 'Community <span class="text-gradient">Feed</span>',
    feed_subtitle: "Talk modifications, share builds, and read reviews from local BD drivers.",
    blog_title: 'Car <span class="text-gradient">Blog</span>',
    blog_subtitle: "Expert advice, local BD roadtrips, and hybrid car maintenance guides.",
    dir_title: 'BD Auto <span class="text-gradient">Directory</span>',
    dir_subtitle: "Locate active EV chargers, specialized hybrid workshops, and detailing shops.",

    // Hero
    hero_badge: "⚡ THE FUTURE OF DHAKA'S ROADS",
    hero_title: 'Drive Electric. <br>Feel the <span class="text-gradient">EVBUZ</span>.',
    hero_desc: "Explore Bangladesh's rising hybrid & electric car culture. Find specs, calculate tax, and connect with Dhaka's top enthusiasts.",
    hero_btn_showroom: "Explore Showroom",
    hero_btn_savings: "Estimate Savings",

    // Metrics
    metric_active: "Active EVs in Dhaka",
    metric_stations: "Charging Stations",
    metric_savings: "Avg. Savings vs Petrol",

    // Quick cost calculator
    quick_calc_title: "⚡ Quick Cost Calculator",
    quick_calc_desc: "See how much you save moving from octane to electricity in Bangladesh.",
    monthly_dist: "Monthly Distance",
    octane_cost: "Octane Cost (Monthly)",
    ev_cost: "EV Cost (Residential DPDC)",
    net_savings: "Net Savings:",
    per_month: "/ month",

    // Swiper filters
    filter_all: "All Vehicles",
    filter_ev: "Electric (BEV)",
    filter_hybrid: "Hybrid",
    filter_sedan: "Sedans",
    filter_suv: "SUVs",
    filter_hatchback: "Hatchbacks",

    // Calculator tabs
    subtab_savings: "⚡ Fuel Savings",
    subtab_tax: "৳ Import Tax",
    subtab_brta: "📋 BRTA Fees",
    subtab_auction: "🇯🇵 Auction Sheet",
    subtab_traffic: "🚦 Range Simulator",

    // Savings calculator
    savings_calc_title: "⚡ Hybrid / EV Fuel Savings Calculator",
    savings_calc_subtitle: "Compare running costs of fossil fuel vehicles against EVs using Dhaka utility and fuel prices.",
    lbl_monthly_dist: "Monthly Driving Distance (km)",
    lbl_fuel_price: "Octane/Petrol Price (BDT/L)",
    lbl_ice_efficiency: "ICE Car Fuel Efficiency (km/L)",
    lbl_elec_tariff: "DPDC Residential Electricity Tariff (BDT/kWh)",
    lbl_ev_efficiency: "EV Battery Efficiency (km/kWh)",
    btn_calc_savings: "Calculate Savings",
    lbl_octane_car: "Octane Car",
    lbl_ev_car: "Electric Vehicle",
    lbl_annual_savings: "Your Estimated Annual Savings:",

    // Import tax
    tax_calc_title: "৳ Bangladesh Import Tax Estimator",
    tax_calc_subtitle: "Estimate import duties and registration taxes based on engine size (CC), electric power (kW), and vehicle condition.",
    lbl_vehicle_source: "Vehicle Power Source",
    lbl_engine_capacity: "Engine Capacity (CC)",
    lbl_motor_power: "Motor Power Rating (kW)",
    lbl_vehicle_condition: "Vehicle Condition",
    lbl_cf_value: "C&F Invoice Value ($ USD)",
    btn_calc_duties: "Calculate Duties",
    lbl_tax_summary: "Estimate Summary (NBR Regulations)",
    lbl_cf_bdt: "C&F Value (BDT Equivalent):",
    lbl_customs_duty: "Customs Duty (CD) & SD:",
    lbl_ait_vat: "AIT & VAT:",
    lbl_brta_reg_ait: "Est. BRTA Registration + AIT:",
    lbl_total_landed: "Estimated Total Landed Cost:",
    tax_disclaimer: "⚠️ <strong>Disclaimer:</strong> NBR tax calculations vary based on exchange rates and custom valuation yellow books. This represents a close average approximation.",

    // BRTA calculator
    brta_calc_title: "📋 BRTA Registration Fee Estimator",
    brta_calc_subtitle: "Compute vehicle registration costs, yearly road taxes, and Advanced Income Taxes (AIT) in Bangladesh.",
    lbl_brta_fuel_type: "Vehicle Fuel Type",
    lbl_brta_displacement: "Engine Displacement (CC)",
    lbl_brta_motor: "EV Motor Power (kW)",
    lbl_brta_market_value: "Assessed Market Value of Car (BDT)",
    btn_calc_brta: "Calculate BRTA Fees",
    lbl_brta_summary: "Est. BRTA Charge Sheet (First Year)",
    lbl_brta_base: "BRTA Base Registration Cost:",
    lbl_brta_ait: "Advanced Income Tax (AIT):",
    lbl_brta_road: "Road Tax & Digital Plate Fee:",
    lbl_brta_total: "Total First-Year BRTA Cost:",
    brta_note: "💡 <strong>Note:</strong> Road tax & digital plates are paid once. Advanced Income Tax (AIT) is payable every year during fitness renewals.",

    // Auction sheet decoder
    auction_calc_title: "🇯🇵 USS Japanese Auction Sheet Decoder",
    auction_calc_subtitle: "Deconstruct Japan's inspection marks and overall grading standard into plain English.",
    lbl_overall_grade: "Overall Car Grade",
    lbl_map_code: "Map Code / Symbol",
    lbl_severity_level: "Symbol Severity Level",
    lbl_inspection_translation: "Inspection Sheet Translation",

    // Traffic simulator
    traffic_calc_title: "🚦 Dhaka Traffic & AC EV Range Simulator",
    traffic_calc_subtitle: "Test how battery range shrinks in Dhaka gridlocks with cooling fans running at 100%.",
    lbl_select_ev: "Select Electric Vehicle",
    lbl_traffic_level: "Dhaka Traffic Level",
    lbl_ac_intensity: "Air Conditioning Intensity",
    lbl_standard_range: "Standard Range",
    lbl_dhaka_actual: "DHAKA ACTUAL RANGE",
    lbl_range_drain: "⚡ Range Drain:",
    lbl_loss: "loss",

    // Feed tabs & buttons
    feed_post_placeholder: "What's your latest build or question, Dhaka?",
    feed_cat_general: "General",
    feed_cat_builds: "My Build",
    feed_cat_evtech: "EV Tech",
    feed_cat_auction: "Auction Sheet Help",
    feed_btn_post: "Post Buzz",

    // Directory
    dir_all: "All Places",
    dir_chargers: "⚡ Charging Hubs",
    dir_workshops: "🔧 Specialist Workshops",
    dir_search_placeholder: "Search by area (e.g. Gulshan, Uttara, Purbachal)...",
    blog_search_placeholder: "Search articles...",

    // Extra
    dhaka_car_culture: "🔥 Dhaka Car Culture",
    view_all_posts: "See all posts",
    spotlight_tag: "CAR MEET SPOTLIGHT",
    spotlight_title: "Dhaka EV & Clean Drive Meet 2026",
    spotlight_desc: "Over 50 electric vehicles and hybrids gathered at Purbachal Expressway last Friday. A massive display of BYD Seals, Tesla Model Ys, and customized Toyota Prius models showing off Dhaka's silent revolution.",
    spotlight_author: "By Redwan Hussain",
    likes: "Likes",
    comments: "Comments",
    call_hub: "Call Hub",
    landed_approx: "Landed Approx BDT",
    specs_review: "Specs & Review",
    suitability: "GC Suitability",
    low: "Low",
    moderate: "Moderate",
    excellent: "Excellent",
    battery_label: "Battery",
    power_label: "Power System",
    est_range: "Est. Range",
    clearance: "Clearance",
    technical_specs: "Technical Specification Hub",
    modal_est_landed: "ESTIMATED LANDED MARKET PRICE (Connected to USD Rate):",
    // HUD
    subtab_hud: "🚗 HUD Simulator",
    hud_title: "🚗 Holographic HUD Simulator",
    hud_desc: "Interactive Head-Up Display visualizing real-time telemetry and custom exterior paints.",
    hud_paint: "Exterior Paint Color",
    hud_start_btn: "Start Drive Simulation",
    hud_stop_btn: "Stop Simulation",
    // Highway
    subtab_highway: "🗺️ Highway Range",
    highway_title: "🗺️ Highway Range Predictor",
    highway_desc: "Calculate expected EV range and charging stops across major BD highways.",
    highway_route: "Select Route",
    highway_vehicle: "Select Vehicle",
    highway_temp: "Outside Temp",
    highway_traffic: "Traffic Density",
    highway_traffic_low: "Low",
    highway_traffic_med: "Medium",
    highway_traffic_high: "High",
    highway_rain: "Rain Intensity",
    highway_rain_none: "None",
    highway_rain_light: "Light",
    highway_rain_heavy: "Heavy",
    highway_res_range: "Est. Range",
    highway_res_stops: "Required Stops",
    // Sound
    sound_title: "🔊 Engine Soundscape",
    sound_status_off: "SYSTEM OFF",
    sound_status_idle: "SYSTEM IDLE",
    sound_status_rev: "SYSTEM REVVING",
    sound_tone_hypercar: "Hypercar",
    sound_tone_deep: "Deep EV Hum",
    sound_tone_cyber: "Cyber Rumble",
    sound_pedal: "Accelerator Pedal",
    // Solar
    solar_title: "☀️ Solar Canopy Tracker",
    solar_desc: "Live sun position & estimated energy absorption",
    solar_intensity: "Intensity",
    solar_yield: "Est. Yield",
    solar_efficiency: "Panel Eff.",
    // Compare
    compare_title: "⚖️ Compare Vehicles",
    compare_drag_here: "Drag Car Here",
    compare_battery: "Battery",
    compare_range: "Range",
    compare_power: "Power",
    compare_clearance: "Clearance",
    compare_price: "Landed Cost",
    
    // Blog Filters
    blog_filter_all: "All Articles",
    blog_filter_roadtrip: "Road Trips",
    blog_filter_maintenance: "Maintenance",
    blog_filter_policies: "Policies",
    
    // Feed Filters & Sorting
    feed_filter_all: "All Categories",
    feed_filter_evtech: "EV Tech",
    feed_filter_builds: "Builds",
    feed_filter_auction: "Auction Sheet Help",
    feed_sort_label: "Sort by:",
    feed_sort_latest: "Latest",
    feed_sort_likes: "Most Liked",
    
    // Directory Detailing
    dir_detailing: "✨ Detailing & Wraps",
    
    // Privacy Banner
    privacy_title: "🛡️ Privacy & Cookies",
    privacy_desc: "We use local storage cookies to remember your vehicle wishlist, calculator settings, and language preferences. No tracking data leaves your device.",
    privacy_decline: "Decline",
    privacy_accept: "Accept",
    
    // Changelog
    changelog_title: "🚀 What's New in v2.0",
    changelog_close: "Awesome",
    
    // Custom options & compare extensions
    winner: "WIN",
    opt_cc_1000: "Up to 1000 cc",
    opt_cc_1500: "1001 to 1500 cc (Popular: Aqua, Axio, Grace, Vezel)",
    opt_cc_2000: "1501 to 2000 cc (Popular: Noah, Harrier, X-Trail)",
    opt_cc_2500: "2001 to 2500 cc",
    opt_cc_3000: "2501 to 3000 cc",
    opt_cc_4000: "Above 3000 cc",
    opt_kw_100: "Up to 100 kW (Wuling Bingo, BYD Dolphin)",
    opt_kw_150: "101 to 200 kW (BYD Seal RWD, MG4, Tesla Model 3)",
    opt_kw_300: "201 to 300 kW (BYD Seal AWD)",
    opt_kw_400: "Above 300 kW (Performance EVs)",
    opt_age_new: "Brand New",
    opt_age_recon5: "Reconditioned (3 - 5 Years Old)",
    opt_age_recon2: "Reconditioned (1 - 2 Years Old)",
    opt_brta_cc_1500: "Up to 1500 cc (Popular: Premiox/Grace/Aqua/Axio)",
    opt_brta_cc_2000: "1501 cc to 2000 cc (Popular: Harrier/Noah/Prado)",
    opt_brta_cc_2500: "2001 cc to 2500 cc",
    highway_elevation: "Elevation Profile",
    settings_title: "⚙️ Global Settings",
    settings_desc: "Adjust UI preferences and local market variables.",
    settings_theme_mode: "Theme Mode",
    settings_accent_color: "Accent Color",
    settings_usd_rate: "Bank Exchange Rate (BDT/USD)",
    settings_octane_rate: "Octane Price (BDT/L)",
    settings_dpdc_rate: "DPDC Electric Rate (BDT/kWh)",
    settings_apply_btn: "Apply Changes",
    tax_popular_presets: "Popular Presets:",
    brta_projection_title: "5-Year Projection (Including Annual AIT & Fitness)",
    changelog_subtitle: "Premium Hub Enhancements",
    changelog_item_1: "✨ Detailing & Wraps Directory: Find paint protection and wrap shops in Dhaka.",
    changelog_item_2: "💬 Threaded Comments & Likes: Share and comment in the active forum.",
    changelog_item_3: "📚 EV Car Blog: 4 new detailed articles with reading progress bars.",
    changelog_item_4: "⚖️ Presets & Decoders: Japanese auction sheet symbols translated instantly.",
    changelog_footer: "Thank you for being part of Dhaka's EV revolution!",
    opt_brta_cc_3000: "2501 cc to 3000 cc",
    opt_brta_cc_4000: "Above 3000 cc",
    opt_brta_kw_80: "Up to 100 kW (Subsidized)",
    opt_brta_kw_180: "101 kW to 200 kW",
    opt_brta_kw_280: "201 kW to 300 kW",
    opt_brta_kw_400: "Above 300 kW",
    opt_auc_grade_S: "Grade S / 6 (Brand New)",
    opt_auc_grade_5: "Grade 5 (As Good As New)",
    opt_auc_grade_45: "Grade 4.5 (Excellent Reconditioned)",
    opt_auc_grade_4: "Grade 4 (Very Good - Normal Wear)",
    opt_auc_grade_35: "Grade 3.5 (Good - Minor Touchup)",
    opt_auc_grade_3: "Grade 3 (Average - visible scratches)",
    opt_auc_grade_R: "Grade R / RA (Accident Repair)",
    opt_auc_grade_XX: "Grade XX (Unrepaired Damage)",
    opt_auc_sym_none: "-- No Symbols --",
    opt_auc_sym_A: "A - Scratch",
    opt_auc_sym_U: "U - Dent",
    opt_auc_sym_W: "W - Repair / Wavy Panel",
    opt_auc_sym_S: "S - Rust",
    opt_auc_sym_C: "C - Corrosion",
    opt_auc_sym_X: "X - Needs Replacement",
    opt_auc_sym_XX: "XX - Panel Replaced",
    opt_elev_flat: "Flat (Delta Plains)",
    opt_elev_hilly: "Hilly (Chattogram Hill Tracts)",
    opt_elev_steep: "Steep (Bandarban Slopes)",
    btn_tax_ev: "Electric (EV)",
    btn_tax_hybrid: "Hybrid",
    btn_tax_ice: "Fossil Fuel (ICE)",
    btn_brta_ev: "EV (Electric)",
    btn_brta_ice: "ICE / Hybrid",
    btn_auc_lvl_1: "1 (Minor)",
    btn_auc_lvl_2: "2 (Medium)",
    btn_auc_lvl_3: "3 (Large)",
    btn_auc_lvl_4: "4 (Severe)",
    btn_sim_traffic_express: "Expressway",
    btn_sim_traffic_normal: "Typical Dhaka",
    btn_sim_traffic_gridlock: "Extreme Gridlock",
    btn_sim_ac_off: "AC Off",
    btn_sim_ac_eco: "Eco AC",
    btn_sim_ac_summer: "40°C Heat"
  },
  bn: {
    // Nav
    nav_home: "হোম",
    nav_showroom: "শোরুম",
    nav_tools: "টুলস",
    nav_blog: "ব্লগ",
    nav_feed: "ফিড",
    nav_directory: "ডিরেক্টরি",

    // Headers
    showroom_title: 'গাড়ির <span class="text-gradient">শোরুম</span>',
    showroom_subtitle: "বাংলাদেশে বর্তমান জনপ্রিয় ইলেকট্রিক ও হাইব্রিড গাড়ি সমূহের বিস্তারিত তথ্য।",
    tools_title: 'ক্যালকুলেটর ও <span class="text-gradient">টুলস</span>',
    tools_subtitle: "বাংলাদেশের রোড ট্যাক্স, জাপানি অকশন শিট এবং ট্রাফিক রেঞ্জের জন্য কাস্টম ক্যালকুলেটর।",
    feed_title: 'কমিউনিটি <span class="text-gradient">ফিড</span>',
    feed_subtitle: "গাড়ির মডিফিকেশন নিয়ে আলোচনা করুন, আপনার গাড়ি শেয়ার করুন এবং স্থানীয় ড্রাইভারদের রিভিউ পড়ুন।",
    blog_title: 'কার <span class="text-gradient">ব্লগ</span>',
    blog_subtitle: "অভিজ্ঞদের পরামর্শ, স্থানীয় রোড ট্রিপ গাইড এবং হাইব্রিড গাড়ির ব্যাটারি রক্ষণাবেক্ষণ গাইড।",
    dir_title: 'অটো <span class="text-gradient">ডিরেক্টরি</span>',
    dir_subtitle: "সচল ইভি চার্জার স্টেশন, বিশেষায়িত হাইব্রিড ওয়ার্কশপ এবং ডিটেইলিং শপ সমূহের অবস্থান।",

    // Hero
    hero_badge: "⚡ ঢাকার রাস্তার ভবিষ্যৎ",
    hero_title: 'ইলেকট্রিক চালান। <br><span class="text-gradient">EVBUZ</span> অনুভব করুন।',
    hero_desc: "বাংলাদেশের হাইব্রিড ও ইলেকট্রিক গাড়ির বিপ্লব অন্বেষণ করুন। স্পেসিফিকেশন খুঁজুন, ট্যাক্স হিসেব করুন এবং ঢাকার গাড়ি প্রেমীদের সাথে যুক্ত হোন।",
    hero_btn_showroom: "শোরুম অন্বেষণ করুন",
    hero_btn_savings: "সাশ্রয় হিসেব করুন",

    // Metrics
    metric_active: "ঢাকায় সক্রিয় ইভি সমূহ",
    metric_stations: "চার্জিং স্টেশন সমূহ",
    metric_savings: "তেলের তুলনায় গড় সাশ্রয়",

    // Quick cost calculator
    quick_calc_title: "⚡ দ্রুত সাশ্রয় ক্যালকুলেটর",
    quick_calc_desc: "অকটেন থেকে বিদ্যুতে স্থানান্তরিত হলে বাংলাদেশে আপনার কত টাকা সাশ্রয় হবে তা দেখুন।",
    monthly_dist: "মাসিক দূরত্ব",
    octane_cost: "অকটেন খরচ (মাসিক)",
    ev_cost: "ইভি খরচ (আবাসিক ডিপিডিসি)",
    net_savings: "নীট সাশ্রয়:",
    per_month: "/ মাস",

    // Swiper filters
    filter_all: "সব গাড়ি",
    filter_ev: "ইলেকট্রিক (BEV)",
    filter_hybrid: "হাইব্রিড",
    filter_sedan: "সেডান",
    filter_suv: "এসইউভি",
    filter_hatchback: "হ্যাচব্যাক",

    // Calculator tabs
    subtab_savings: "⚡ জ্বালানি সাশ্রয়",
    subtab_tax: "৳ আমদানি শুল্ক",
    subtab_brta: "📋 বিআরটিএ ফি",
    subtab_auction: "🇯🇵 অকশন শিট",
    subtab_traffic: "🚦 রেঞ্জ সিমুলেটর",

    // Savings calculator
    savings_calc_title: "⚡ হাইব্রিড / ইভি জ্বালানি সাশ্রয় ক্যালকুলেটর",
    savings_calc_subtitle: "অকটেন গাড়ির তুলনায় ইভি/হাইব্রিড গাড়ি ব্যবহারে আপনার মাসিক ও বার্ষিক জ্বালানি খরচ সাশ্রয়ের তুলনামূলক বিবরণী।",
    lbl_monthly_dist: "মাসিক ড্রাইভিং দূরত্ব (কিলোমিটার)",
    lbl_fuel_price: "অকটেন/পেট্রোল মূল্য (টাকা/লিটার)",
    lbl_ice_efficiency: "তেল চালিত গাড়ির মাইলেজ (কিমি/লিটার)",
    lbl_elec_tariff: "ডিপিডিসি আবাসিক বিদ্যুৎ বিল (টাকা/কিলোওয়াট)",
    lbl_ev_efficiency: "ইভি ব্যাটারির দক্ষতা (কিমি/কিলোওয়াট)",
    btn_calc_savings: "সাশ্রয় হিসেব করুন",
    lbl_octane_car: "অকটেন চালিত গাড়ি",
    lbl_ev_car: "ইলেকট্রিক গাড়ি",
    lbl_annual_savings: "আপনার আনুমানিক বার্ষিক সাশ্রয়:",

    // Import tax
    tax_calc_title: "৳ বাংলাদেশ আমদানি শুল্ক ক্যালকুলেটর",
    tax_calc_subtitle: "ইঞ্জিন ডিসপ্লেসমেন্ট (CC), মোটর পাওয়ার (kW) এবং গাড়ির বয়স অনুযায়ী কাস্টমস ট্যাক্স ও ভ্যাটের হিসেব।",
    lbl_vehicle_source: "গাড়ির শক্তির উৎস",
    lbl_engine_capacity: "ইঞ্জিন ক্ষমতা (সিসি)",
    lbl_motor_power: "মোটর পাওয়ার রেটিং (কিলোওয়াট)",
    lbl_vehicle_condition: "গাড়ির অবস্থা",
    lbl_cf_value: "সি অ্যান্ড এফ মূল্য (ইউএস ডলার $)",
    btn_calc_duties: "শুল্ক হিসেব করুন",
    lbl_tax_summary: "শুল্কের আনুমানিক বিবরণী (জাতীয় রাজস্ব বোর্ড)",
    lbl_cf_bdt: "সি অ্যান্ড এফ মূল্য BDT সমতুল্য:",
    lbl_customs_duty: "কাস্টমস ডিউটি (CD) ও SD:",
    lbl_ait_vat: "এআইটি এবং ভ্যাট:",
    lbl_brta_reg_ait: "অনু. বিআরটিএ রেজিস্ট্রেশন + AIT:",
    lbl_total_landed: "মোট আনুমানিক ল্যান্ডেড মূল্য:",
    tax_disclaimer: "⚠️ <strong>সতর্কতা:</strong> রাজস্ব বোর্ডের ট্যাক্স হিসেব ব্যাংক এক্সচেঞ্জ রেট এবং শুল্ক মূল্যায়নের ইয়েলো বুক অনুযায়ী কিছুটা কম-বেশি হতে পারে। এটি একটি কাছাকাছি নির্ভরযোগ্য গড় হিসেব।",

    // BRTA calculator
    brta_calc_title: "📋 বিআরটিএ রেজিস্ট্রেশন ফি ক্যালকুলেটর",
    brta_calc_subtitle: "বাংলাদেশে গাড়ির রেজিস্ট্রেশন খরচ, বার্ষিক রোড ট্যাক্স এবং অ্যাডভান্সড ইনকাম ট্যাক্স (AIT) হিসেব করুন।",
    lbl_brta_fuel_type: "গাড়ির জ্বালানির ধরন",
    lbl_brta_displacement: "ইঞ্জিন ডিসপ্লেসমেন্ট (সিসি)",
    lbl_brta_motor: "ইভি মোটর পাওয়ার (কিলোওয়াট)",
    lbl_brta_market_value: "গাড়ির নির্ধারিত বাজার মূল্য (টাকা BDT)",
    btn_calc_brta: "বিআরটিএ ফি হিসেব করুন",
    lbl_brta_summary: "বিআরটিএ ফি বিবরণী (প্রথম বছর)",
    lbl_brta_base: "বিআরটিএ মূল রেজিস্ট্রেশন ফি:",
    lbl_brta_ait: "অগ্রিম আয়কর (AIT):",
    lbl_brta_road: "রোড ট্যাক্স ও ডিজিটাল প্লেট ফি:",
    lbl_brta_total: "প্রথম বছর রেজিস্ট্রেশন ফি:",
    brta_note: "💡 <strong>বিশেষ দ্রষ্টব্য:</strong> রোড ট্যাক্স ও ডিজিটাল প্লেট ফি কেবল একবারই দিতে হয়। ফিটনেস নবায়নের সময় প্রতি বছর অগ্রিম আয়কর (AIT) প্রদেয় হবে।",

    // Auction sheet decoder
    auction_calc_title: "🇯🇵 ইউএসএস জাপানি অকশন শিট ডিকোডার",
    auction_calc_subtitle: "জাপানের অকশন শিটের কঠিন ইন্সপেকশন কোড এবং গ্রেডগুলোকে সহজ বাংলায় অনুবাদ করুন।",
    lbl_overall_grade: "গাড়ির সামগ্রিক গ্রেড",
    lbl_map_code: "ম্যাপ কোড / সিম্বল",
    lbl_severity_level: "ক্ষতির তীব্রতা স্তর",
    lbl_inspection_translation: "অকশন শিটের অনুবাদ ও বিশ্লেষণ",

    // Traffic simulator
    traffic_calc_title: "🚦 ঢাকা ট্রাফিক এবং এসি ইভি রেঞ্জ সিমুলেটর",
    traffic_calc_subtitle: "১০০% এসি সচল রেখে ঢাকার তীব্র জ্যামে ব্যাটারির রেঞ্জ কতটা কমে তা যাচাই করুন।",
    lbl_select_ev: "ইলেকট্রিক গাড়ি নির্বাচন করুন",
    lbl_traffic_level: "ঢাকার ট্রাফিক স্তর",
    lbl_ac_intensity: "এসি কুলিং এর তীব্রতা",
    lbl_standard_range: "স্ট্যান্ডার্ড রেঞ্জ",
    lbl_dhaka_actual: "ঢাকার প্রকৃত রেঞ্জ",
    lbl_range_drain: "⚡ রেঞ্জ ক্ষয়:",
    lbl_loss: "ক্ষতি",

    // Feed tabs & buttons
    feed_post_placeholder: "ঢাকার গাড়ি নিয়ে আপনার সর্বশেষ কাজ বা প্রশ্নটি কী?",
    feed_cat_general: "সাধারণ আলোচনা",
    feed_cat_builds: "আমার গাড়ি",
    feed_cat_evtech: "ইভি প্রযুক্তি",
    feed_cat_auction: "অকশন শিট সাহায্য",
    feed_btn_post: "পোস্ট করুন",

    // Directory
    dir_all: "সকল স্থান",
    dir_chargers: "⚡ চার্জিং স্টেশন",
    dir_workshops: "🔧 বিশেষায়িত ওয়ার্কশপ",
    dir_search_placeholder: "এলাকার নাম লিখে খুঁজুন (উদাঃ গুলশান, উত্তরা, পূর্বাচল)...",
    blog_search_placeholder: "ব্লগ নিবন্ধ খুঁজুন...",

    // Extra
    dhaka_car_culture: "🔥 ঢাকার গাড়ি সংস্কৃতি",
    view_all_posts: "সকল পোস্ট দেখুন",
    spotlight_tag: "কার মিট স্পটলাইট",
    spotlight_title: "ঢাকা ইভি ও ক্লিন ড্রাইভ মিট ২০২৬",
    spotlight_desc: "গত শুক্রবার পূর্বাচল এক্সপ্রেসওয়েতে সমবেত হয়েছিল ৫০টিরও বেশি ইলেকট্রিক ও হাইব্রিড গাড়ি। ঢাকার নীরব বিপ্লব ফুটিয়ে তুলেছিল দৃষ্টিনন্দন বিওয়াইডি সিল, টেসলা মডেল ওয়াই এবং আকর্ষণীয় কাস্টমাইজড টয়োটা প্রিয়াস সমূহ।",
    spotlight_author: "রেদওয়ান হুসাইন দ্বারা লিখিত",
    likes: "লাইক",
    comments: "মন্তব্য",
    call_hub: "কল করুন",
    landed_approx: "আনুমানিক ল্যান্ডেড মূল্য",
    specs_review: "স্পেসিফিকেশন ও রিভিউ",
    suitability: "গ্রাউন্ড ক্লিয়ারেন্স রেটিং",
    low: "নিচু",
    moderate: "মাঝারি",
    excellent: "দারুণ",
    battery_label: "ব্যাটারি",
    power_label: "পাওয়ার সিস্টেম",
    est_range: "আনু. রেঞ্জ",
    clearance: "ক্লিয়ারেন্স",
    technical_specs: "প্রযুক্তিগত স্পেসিফিকেশন হাব",
    modal_est_landed: "আনুমানিক ল্যান্ডেড বাজার মূল্য (ইউএস ডলার রেটের সাথে সংযুক্ত):",
    // HUD
    subtab_hud: "🚗 হাড সিমুলেটর",
    hud_title: "🚗 হলোগ্রাফিক হাড সিমুলেটর",
    hud_desc: "রিয়েল-টাইম টেলিমেট্রি এবং কাস্টম গাড়ির রঙ প্রদর্শনের ইন্টারেক্টিভ হেড-আপ ডিসপ্লে।",
    hud_paint: "গাড়ির বাইরের রঙ",
    hud_start_btn: "ড্রাইভ সিমুলেশন শুরু করুন",
    hud_stop_btn: "সিমুলেশন থামান",
    // Highway
    subtab_highway: "🗺️ হাইওয়ে রেঞ্জ",
    highway_title: "🗺️ হাইওয়ে রেঞ্জ প্রেডিক্টর",
    highway_desc: "প্রধান মহাসড়ক জুড়ে প্রত্যাশিত ইভি রেঞ্জ এবং চার্জিং স্টপের হিসেব।",
    highway_route: "রুট নির্বাচন করুন",
    highway_vehicle: "গাড়ি নির্বাচন করুন",
    highway_temp: "বাইরের তাপমাত্রা",
    highway_traffic: "ট্রাফিক ঘনত্ব",
    highway_traffic_low: "কম",
    highway_traffic_med: "মাঝারি",
    highway_traffic_high: "তীব্র",
    highway_rain: "বৃষ্টির তীব্রতা",
    highway_rain_none: "নেই",
    highway_rain_light: "হালকা",
    highway_rain_heavy: "ভারী",
    highway_res_range: "আনু. রেঞ্জ",
    highway_res_stops: "প্রয়োজনীয় স্টপ",
    // Sound
    sound_title: "🔊 ইঞ্জিন সাউন্ডস্কেপ",
    sound_status_off: "সিস্টেম বন্ধ",
    sound_status_idle: "সিস্টেম অলস",
    sound_status_rev: "সিস্টেম রেভিং",
    sound_tone_hypercar: "হাইপারকার",
    sound_tone_deep: "ডিপ ইভি হাম",
    sound_tone_cyber: "সাইবার রাম্বল",
    sound_pedal: "অ্যাক্সিলারেটর প্যাডেল",
    // Solar
    solar_title: "☀️ সোলার ক্যানোপি ট্র্যাকার",
    solar_desc: "লাইভ সূর্যের অবস্থান এবং আনুমানিক শক্তি শোষণ",
    solar_intensity: "তীব্রতা",
    solar_yield: "আনু. ফলন",
    solar_efficiency: "প্যানেল দক্ষতা",
    // Compare
    compare_title: "⚖️ গাড়ি তুলনা করুন",
    compare_drag_here: "এখানে গাড়ি টেনে আনুন",
    compare_battery: "ব্যাটারি",
    compare_range: "রেঞ্জ (কিমি)",
    compare_power: "পাওয়ার (হর্সপাওয়ার)",
    compare_clearance: "ক্লিয়ারেন্স (মিমি)",
    compare_price: "ল্যান্ডেড (টাকা)",
    
    // Blog Filters
    blog_filter_all: "সব নিবন্ধ",
    blog_filter_roadtrip: "রোড ট্রিপ",
    blog_filter_maintenance: "রক্ষণাবেক্ষণ",
    blog_filter_policies: "নীতিমালা",
    
    // Feed Filters & Sorting
    feed_filter_all: "সব ক্যাটাগরি",
    feed_filter_evtech: "ইভি প্রযুক্তি",
    feed_filter_builds: "আমার গাড়ি",
    feed_filter_auction: "অকশন শিট সাহায্য",
    feed_sort_label: "সাজান:",
    feed_sort_latest: "সর্বশেষ",
    feed_sort_likes: "সর্বোচ্চ লাইক",
    
    // Directory Detailing
    dir_detailing: "✨ ডিটেইলিং ও র‍্যাপ",
    
    // Privacy Banner
    privacy_title: "🛡️ প্রাইভেসী এবং কুকিজ",
    privacy_desc: "আপনার উইশলিস্ট, ক্যালকুলেটরের তথ্য এবং ভাষা পছন্দ মনে রাখতে আমরা লোকাল স্টোরেজ ব্যবহার করি। কোনো ট্র্যাকিং ডাটা আপনার ডিভাইসের বাইরে যায় না।",
    privacy_decline: "প্রত্যাখ্যান",
    privacy_accept: "সম্মত",
    
    // Changelog
    changelog_title: "🚀 ২.০ সংস্করণে নতুন কী আছে",
    changelog_close: "অসাধারণ",
    
    // Custom options & compare extensions
    winner: "বিজয়ী",
    opt_cc_1000: "১০০০ সিসি পর্যন্ত",
    opt_cc_1500: "১০০১ থেকে ১৫০০ সিসি (জনপ্রিয়: অ্যাকুয়া, এক্সিও, গ্রেস, ভেজেল)",
    opt_cc_2000: "১৫০১ থেকে ২০০০ সিসি (জনপ্রিয়: নোয়া, হ্যারিয়ার, এক্স-ট্রেইল)",
    opt_cc_2500: "২০০১ থেকে ২৫০০ সিসি",
    opt_cc_3000: "২৫০১ থেকে ৩০০০ সিসি",
    opt_cc_4000: "৩০০০ সিসি-র উপরে",
    opt_kw_100: "১০০ কিলোওয়াট পর্যন্ত (উলিং বিঙ্গো, বিওয়াইডি ডলফিন)",
    opt_kw_150: "১০১ থেকে ২০০ কিলোওয়াট (বিওয়াইডি সিল, এমজি৪, টেসলা মডেল ৩)",
    opt_kw_300: "২০১ থেকে ৩০০ কিলোওয়াট (বিওয়াইডি সিল AWD)",
    opt_kw_400: "৩০০ কিলোওয়াট-এর উপরে (পারফরম্যান্স ইভি)",
    opt_age_new: "ব্র্যান্ড নিউ",
    opt_age_recon5: "রিকন্ডিশনড (৩ - ৫ বছরের পুরোনো)",
    opt_age_recon2: "রিকন্ডিশনড (১ - ২ বছরের পুরোনো)",
    opt_brta_cc_1500: "১৫০০ সিসি পর্যন্ত (জনপ্রিয়: প্রিমিও/গ্রেস/অ্যাকুয়া/এক্সিও)",
    opt_brta_cc_2000: "১৫০১ সিসি থেকে ২০০০ সিসি (জনপ্রিয়: হ্যারিয়ার/নোয়া/প্রাদো)",
    opt_brta_cc_2500: "২০০১ সিসি থেকে ২৫০০ সিসি",
    opt_brta_cc_3000: "২৫০১ সিসি থেকে ৩০০০ সিসি",
    opt_brta_cc_4000: "৩০০০ সিসি-র উপরে",
    opt_brta_kw_80: "১০০ কিলোওয়াট পর্যন্ত (ভর্তুকি প্রাপ্ত)",
    opt_brta_kw_180: "১০১ কিলোওয়াট থেকে ২০০ কিলোওয়াট",
    opt_brta_kw_280: "২০১ কিলোওয়াট থেকে ৩০০ কিলোওয়াট",
    opt_brta_kw_400: "৩০০ কিলোওয়াট-এর উপরে",
    opt_auc_grade_S: "গ্রেড S / ৬ (ব্র্যান্ড নিউ)",
    opt_auc_grade_5: "গ্রেড ৫ (শোরুম কন্ডিশন)",
    opt_auc_grade_45: "গ্রেড ৪.৫ (চমৎকার রিকন্ডিশনড)",
    opt_auc_grade_4: "গ্রেড ৪ (খুব ভালো - সাধারণ ব্যবহার)",
    opt_auc_grade_35: "গ্রেড ৩.৫ (ভালো - সামান্য টাচ-আপ)",
    opt_auc_grade_3: "গ্রেড ৩ (সাধারণ - দৃশ্যমান টোল/আঁচড়)",
    opt_auc_grade_R: "গ্রেড R / RA (অ্যাক্সিডেন্ট মেরামতকৃত)",
    opt_auc_grade_XX: "গ্রেড XX (অমেরামতকৃত ক্ষতিগ্রস্ত)",
    opt_auc_sym_none: "-- কোনো সিম্বল নেই --",
    opt_auc_sym_A: "A - আঁচড় (স্ক্র্যাচ)",
    opt_auc_sym_U: "U - টোল (ডেন্ট)",
    opt_auc_sym_W: "W - মেরামত / ঢেউখেলানো পেইন্ট",
    opt_auc_sym_S: "S - মরিচা (রাস্ট)",
    opt_auc_sym_C: "C - ক্ষয় (করোসন)",
    opt_auc_sym_X: "X - প্রতিস্থাপন প্রয়োজন",
    opt_auc_sym_XX: "XX - প্যানেল প্রতিস্থাপিত",
    opt_elev_flat: "সমতল (বদ্বীপ সমভূমি)",
    opt_elev_hilly: "পাহাড়ি (চট্টগ্রাম পাহাড়ি অঞ্চল)",
    opt_elev_steep: "খাড়া পাহাড়ি (বান্দরবান ঢাল)",
    btn_tax_ev: "ইলেকট্রিক (EV)",
    btn_tax_hybrid: "হাইব্রিড",
    btn_tax_ice: "তেল চালিত (ICE)",
    btn_brta_ev: "ইভি (ইলেকট্রিক)",
    btn_brta_ice: "আইসিই / হাইব্রিড",
    btn_auc_lvl_1: "১ (সামান্য)",
    btn_auc_lvl_2: "২ (মাঝারি)",
    btn_auc_lvl_3: "৩ (গুরুতর)",
    btn_auc_lvl_4: "৪ (চরম)",
    btn_sim_traffic_express: "এক্সপ্রেসওয়ে",
    btn_sim_traffic_normal: "সাধারণ ঢাকা ট্রাফিক",
    btn_sim_traffic_gridlock: "তীব্র গ্রিডলক",
    btn_sim_ac_off: "এসি বন্ধ",
    btn_sim_ac_eco: "ইকো এসি",
    highway_elevation: "উচ্চতার রূপরেখা",
    settings_title: "⚙️ গ্লোবাল সেটিংস",
    settings_desc: "ইউজার ইন্টারফেস ও লোকাল বাজার দর পরিবর্তন করুন।",
    settings_theme_mode: "থিম মোড",
    settings_accent_color: "অ্যাকসেন্ট কালার",
    settings_usd_rate: "ব্যাংক ডলার রেট (টাকা/ডলার)",
    settings_octane_rate: "অকটেন মূল্য (টাকা/লিটার)",
    settings_dpdc_rate: "ডিপিডিসি বিদ্যুৎ রেট (টাকা/ইউনিট)",
    settings_apply_btn: "পরিবর্তন সংরক্ষণ করুন",
    tax_popular_presets: "জনপ্রিয় মডেল:",
    brta_projection_title: "৫ বছরের আনুমানিক খরচ (বার্ষিক এআইটি ও ফিটনেস সহ)",
    changelog_subtitle: "নতুন ও আধুনিক ফিচারসমূহ",
    changelog_item_1: "✨ র‍্যাপ ও ডিটেইলিং ডিরেক্টরি: ঢাকার সেরা অটো ডিটেইলিং ও র‍্যাপ শপ।",
    changelog_item_2: "💬 থ্রেডেড কমেন্টস ও লাইক: ফোরামে সরাসরি কমেন্ট ও আলোচনা করুন।",
    changelog_item_3: "📚 ইভি কার ব্লগ: রিডিং প্রগ্রেস বার সহ ৪টি তথ্যবহুল আর্টিকেল।",
    changelog_item_4: "⚖️ অকশন শিট ডিকোড: জাপানি অকশন শিটের সংকেত সরাসরি বাংলা ও ইংরেজিতে।",
    changelog_footer: "ঢাকার ইলেকট্রিক গাড়ির বিপ্লবে সাথে থাকার জন্য ধন্যবাদ!",
    btn_sim_ac_summer: "৪০°সেঃ তীব্র গরম"
  }
};

// 2. SHOWROOM VEHICLE DATASET (Optimized for Bangladesh Market - Bilingual Enabled)
const SHOWROOM_VEHICLES = [
  {
    id: "byd-seal",
    name_en: "BYD Seal (Premium RWD)",
    name_bn: "বিওয়াইডি সিল (প্রিমিয়াম আরডব্লিউডি)",
    type: "EV",
    body: "Sedan",
    tagline_en: "Sleek Electric Sports Sedan overtaking Dhaka's luxury segment",
    tagline_bn: "ঢাকার বিলাসবহুল সেগমেন্টে এগিয়ে থাকা দৃষ্টিনন্দন ইলেকট্রিক স্পোর্টস সেডান",
    baseCnfUsd: 24000, 
    image: "https://images.unsplash.com/photo-1617788138017-80ad40651399?auto=format&fit=crop&q=80&w=600",
    specs: {
      battery_en: "82.5 kWh LFP Blade",
      battery_bn: "৮২.৫ কিলোওয়াট-আওয়ার এলএফপি ব্লেড",
      range_en: "570 km (WLTP)",
      range_bn: "৫৭০ কিমি (WLTP)",
      power_en: "312 HP / 230 kW",
      power_bn: "৩১২ হর্সপাওয়ার / ২৩০ কিলোওয়াট",
      charging_en: "45 mins (150kW Fast)",
      charging_bn: "৪৫ মিনিট (১৫০ কিলোওয়াট ফাস্ট)",
      clearance_en: "120 mm",
      clearance_bn: "১২০ মিমি",
      clearanceGrade: "low",
      clearanceGradeLabel_en: "Low (Requires caution on Dhaka speedbumps)",
      clearanceGradeLabel_bn: "নিচু (ঢাকার স্পিডবাম্পগুলোতে সতর্কতা প্রয়োজন)"
    },
    details_en: "The BYD Seal has taken Dhaka's automotive scene by storm. Offering sports car performance combined with zero emissions, a premium cabin, and advanced cell-to-body LFP batteries. Its low ground clearance means careful driving is needed over local speedbumps, but its value proposition is unmatched in the luxury EV space.",
    details_bn: "বিওয়াইডি সিল ঢাকার অটোমোটিভ অঙ্গনে ঝড় তুলেছে। এটি স্পোর্টস কারের পারফরম্যান্সের সাথে জিরো এমিশন, প্রিমিয়াম কেবিন এবং উন্নত সেল-টু-বডি এলএফপি ব্যাটারির সমন্বয় অফার করে। এর নিচু গ্রাউন্ড ক্লিয়ারেন্সের কারণে ঢাকার স্পিডবাম্পগুলোতে খুব সাবধানে গাড়ি চালাতে হবে, তবে বিলাসবহুল ইভি সেগমেন্টে এর ভ্যালু প্রোপজিশন সত্যিই অসাধারণ।"
  },
  {
    id: "toyota-corolla-cross",
    name_en: "Toyota Corolla Cross Hybrid",
    name_bn: "টয়োটা করোলা ক্রস হাইব্রিড",
    type: "Hybrid",
    body: "SUV",
    tagline_en: "The practical SUV king for Dhaka's flooded monsoon roads",
    tagline_bn: "ঢাকার বর্ষার জলাবদ্ধ রাস্তাগুলোর জন্য অত্যন্ত ব্যবহারিক এসইউভি রাজা",
    baseCnfUsd: 19000,
    image: "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&q=80&w=600",
    specs: {
      battery_en: "1.3 kWh NiMH Hybrid",
      battery_bn: "১.৩ কিলোওয়াট-আওয়ার এনআইএমএইচ হাইব্রিড",
      range_en: "850+ km (Combined Fuel)",
      range_bn: "৮৫০+ কিমি (হাইব্রিড ফুয়েল)",
      power_en: "121 HP / 1.8L Engine",
      power_bn: "১২১ হর্সপাওয়ার / ১.৮ লিটার ইঞ্জিন",
      charging_en: "Self-Charging Hybrid",
      charging_bn: "সেলফ-চার্জিং হাইব্রিড",
      clearance_en: "161 mm",
      clearance_bn: "১৬১ মিমি",
      clearanceGrade: "moderate",
      clearanceGradeLabel_en: "Moderate (Great for local waterlogging & potholes)",
      clearanceGradeLabel_bn: "মাঝারি (জলাবদ্ধতা ও গর্তযুক্ত ঢাকার রাস্তার জন্য উপযুক্ত)"
    },
    details_en: "The Toyota Corolla Cross Hybrid is the ultimate daily driver in Bangladesh. Combining Toyota's bulletproof hybrid efficiency with high driving height. It breezes over standard local waterlogging, has excellent resale value in Bangladesh, and offers a highly fuel-efficient 20+ km/L in stop-and-go Dhaka traffic.",
    details_bn: "টয়োটা করোলা ক্রস হাইব্রিড বাংলাদেশে প্রতিদিনের যাতায়াতের জন্য সেরা গাড়ি। টয়োটার নির্ভরযোগ্য হাইব্রিড দক্ষতার সাথে উঁচু ড্রাইভিং হাইটের চমৎকার সমন্বয়। এটি ঢাকার জলাবদ্ধ রাস্তা অনায়াসে পাড়ি দিতে পারে, এর চমৎকার রিসেল ভ্যালু রয়েছে এবং ঢাকার জ্যামেও ২০+ কিমি/লিটার পর্যন্ত মাইলেজ দেয়।"
  },
  {
    id: "wuling-bingo",
    name_en: "Wuling Bingo EV (Lollipop)",
    name_bn: "উলিং বিঙ্গো ইভি (ললিপপ)",
    type: "EV",
    body: "Hatchback",
    baseCnfUsd: 11000,
    tagline_en: "The hyper-cute, affordable electric city hatchback",
    tagline_bn: "ঢাকার শহরের অলিগলির জন্য সাশ্রয়ী ও অত্যন্ত আকর্ষণীয় ইলেকট্রিক হ্যাচব্যাক",
    image: "https://images.unsplash.com/photo-1563720223185-11003d516935?auto=format&fit=crop&q=80&w=600",
    specs: {
      battery_en: "31.9 kWh LFP",
      battery_bn: "৩১.৯ কিলোওয়াট-আওয়ার এলএফপি",
      range_en: "333 km (CLTC)",
      range_bn: "৩৩৩ কিমি (CLTC)",
      power_en: "68 HP / 50 kW",
      power_bn: "৬৮ হর্সপাওয়ার / ৫০ কিলোওয়াট",
      charging_en: "35 mins (DC Fast)",
      charging_bn: "৩৫ মিনিট (ডিসি ফাস্ট)",
      clearance_en: "150 mm",
      clearance_bn: "১৫০ মিমি",
      clearanceGrade: "moderate",
      clearanceGradeLabel_en: "Moderate (Compact & nimble in heavy traffic)",
      clearanceGradeLabel_bn: "মাঝারি (তীব্র জ্যামে চলার জন্য ছোট ও চটপটে)"
    },
    details_en: "Wuling Bingo is one of the most cost-efficient EVs currently imported to Bangladesh. Ideal for navigating the narrow alleys of Old Dhaka and tight parking spaces in Gulshan. With its chic retro styling, robust LFP battery, and extremely low running cost, it is an ideal secondary vehicle for Dhaka families.",
    details_bn: "উলিং বিঙ্গো বাংলাদেশে আমদানিকৃত সবচেয়ে সাশ্রয়ী ইভিগুলোর একটি। পুরান ঢাকার সরু গলি এবং গুলশানের সংকীর্ণ পার্কিং স্পেসে সহজে চলার জন্য অত্যন্ত উপযোগী। এর আকর্ষণীয় রেট্রো ডিজাইন, মজবুত এলএফপি ব্যাটারি এবং অত্যন্ত কম রানিং খরচের কারণে এটি ঢাকার পরিবারগুলোর জন্য একটি চমৎকার সেকেন্ডারি গাড়ি।"
  },
  {
    id: "tesla-model-3",
    name_en: "Tesla Model 3 (Highland)",
    name_bn: "টেসলা মডেল ৩ (হাইল্যান্ড)",
    type: "EV",
    body: "Sedan",
    baseCnfUsd: 26000,
    tagline_en: "The tech enthusiast's ultimate software-first machine",
    tagline_bn: "প্রযুক্তিপ্রেমীদের জন্য সেরা সফটওয়্যার-ভিত্তিক চমৎকার মেশিন",
    image: "https://images.unsplash.com/photo-1619767886558-efdc259cde1a?auto=format&fit=crop&q=80&w=600",
    specs: {
      battery_en: "60 kWh LFP",
      battery_bn: "৬০ কিলোওয়াট-আওয়ার এলএফপি",
      range_en: "513 km (WLTP)",
      range_bn: "৫১৩ কিমি (WLTP)",
      power_en: "283 HP / 208 kW",
      power_bn: "২৮৩ হর্সপাওয়ার / ২০৮ কিলোওয়াট",
      charging_en: "25 mins (Supercharger)",
      charging_bn: "২৫ মিনিট (সুপারচার্জার)",
      clearance_en: "138 mm",
      clearance_bn: "১৩৮ মিমি",
      clearanceGrade: "low",
      clearanceGradeLabel_en: "Low (Requires careful angles on tall speedbumps)",
      clearanceGradeLabel_bn: "নিচু (স্পিডবাম্পগুলোতে সাবধানে এঙ্গেল করে চালাতে হবে)"
    },
    details_en: "The new Tesla Model 3 Highland edition brings exceptional soundproofing, a redesigned sleek facade, and remarkable motor efficiency to Bangladesh. Tesla's Autopilot features offer comfort, though restricted by chaotic Dhaka traffic lanes. The perfect computer-on-wheels for tech-forward Bangladeshi drivers.",
    details_bn: "নতুন টেসলা মডেল ৩ হাইল্যান্ড সংস্করণটি বাংলাদেশে চমৎকার সাউন্ডপ্রুফিং, একটি নতুন আকর্ষণীয় ডিজাইন এবং অসাধারণ মোটর দক্ষতা নিয়ে এসেছে। টেসলার অটোপাইলট ফিচার আরামদায়ক ড্রাইভিং অফার করে, যদিও ঢাকার বিশৃঙ্খল ট্রাফিকে এটি কিছুটা সীমাবদ্ধ। প্রযুক্তিপ্রেমী বাংলাদেশি চালকদের জন্য এটি চাকার উপর নিখুঁত একটি কম্পিউটার।"
  },
  {
    id: "mg4-ev",
    name_en: "MG4 EV (Luxury)",
    name_bn: "এমজি৪ ইভি (লাক্সারি)",
    type: "EV",
    body: "SUV",
    baseCnfUsd: 17500,
    tagline_en: "Sporty, sharp crossover styling with European handling",
    tagline_bn: "ইউরোপীয় হ্যান্ডলিং সহ স্পোর্টি এবং চমৎকার ক্রসওভার স্টাইলিং",
    image: "https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&q=80&w=600",
    specs: {
      battery_en: "64 kWh Ternary Lithium",
      battery_bn: "৬৪ কিলোওয়াট-আওয়ার টারনারি লিথিয়াম",
      range_en: "435 km (WLTP)",
      range_bn: "৪৩৫ কিমি (WLTP)",
      power_en: "201 HP / 150 kW",
      power_bn: "২০১ হর্সপাওয়ার / ১৫০ কিলোওয়াট",
      charging_en: "32 mins (DC Fast)",
      charging_bn: "৩২ মিনিট (ডিসি ফাস্ট)",
      clearance_en: "150 mm",
      clearance_bn: "১৫০ মিমি",
      clearanceGrade: "moderate",
      clearanceGradeLabel_en: "Moderate (Comfortable clearance for flyover ramps)",
      clearanceGradeLabel_bn: "মাঝারি (ফ্লাইওভারের র‍্যাম্পের জন্য আরামদায়ক ক্লিয়ারেন্স)"
    },
    details_en: "MG Bangladesh has created a strong dealer support network, making the MG4 EV an incredibly secure electric purchase. It features sharp futuristic rear spoilers, rear-wheel drive fun, and a 5-star Euro NCAP safety rating. An ideal choice for families wanting performance, design, and reliable service support.",
    details_bn: "এমজি বাংলাদেশ একটি শক্তিশালী ডিলার সাপোর্ট নেটওয়ার্ক তৈরি করেছে, যা এমজি৪ ইভি-কে একটি নিরাপদ ইলেকট্রিক পারচেজে পরিণত করেছে। এতে রয়েছে ফিউচারিস্টিক স্পয়লার, রিয়ার-হুইল ড্রাইভের দারুণ মজা এবং ৫-স্টার সেফটি রেটিং। পারফরম্যান্স, ডিজাইন এবং নির্ভরযোগ্য সার্ভিস সাপোর্ট চাওয়া পরিবারগুলোর জন্য একটি সেরা পছন্দ।"
  },
  {
    id: "toyota-harrier-hybrid",
    name_en: "Toyota Harrier Hybrid (Z Pack)",
    name_bn: "টয়োটা হ্যারিয়ার হাইব্রিড (জেড প্যাক)",
    type: "Hybrid",
    body: "SUV",
    baseCnfUsd: 32000,
    tagline_en: "The absolute premium status symbol of Bangladesh's roads",
    tagline_bn: "বাংলাদেশের রাস্তায় আভিজাত্য ও মর্যাদার অনন্য প্রতীক",
    image: "https://images.unsplash.com/photo-1606016159991-dfe4f2746ad5?auto=format&fit=crop&q=80&w=600",
    specs: {
      battery_en: "1.6 kWh Hybrid battery",
      battery_bn: "১.৬ কিলোওয়াট-আওয়ার হাইব্রিড ব্যাটারি",
      range_en: "1000+ km (Combined Fuel)",
      range_bn: "১০০০+ কিমি (হাইব্রিড ফুয়েল)",
      power_en: "218 HP / 2.5L Engine",
      power_bn: "২১৮ হর্সপাওয়ার / ২.৫ লিটার ইঞ্জিন",
      charging_en: "Self-Charging Hybrid",
      charging_bn: "সেলফ-চার্জিং হাইব্রিড",
      clearance_en: "190 mm",
      clearance_bn: "১৯০ মিমি",
      clearanceGrade: "excellent",
      clearanceGradeLabel_en: "Excellent (Zero worries about flooding or deep potholes)",
      clearanceGradeLabel_bn: "দারুণ (জলাবদ্ধতা বা গভীর গর্ত নিয়ে কোনো দুশ্চিন্তা নেই)"
    },
    details_en: "The Toyota Harrier has long been the gold standard of premium SUVs in Bangladesh. The hybrid version packs a massive 2.5-liter engine with active electric-assist motors, providing smooth, luxurious, and hushed cruising. It commands supreme prestige on Dhaka highways and handles rural roads with effortless grace.",
    details_bn: "টয়োটা হ্যারিয়ার দীর্ঘ দিন ধরে বাংলাদেশে প্রিমিয়াম এসইউভির গোল্ড স্ট্যান্ডার্ড। এর হাইব্রিড সংস্করণে রয়েছে একটি শক্তিশালী ২.৫ লিটারের ইঞ্জিন ও ইলেকট্রিক মোটর, যা অত্যন্ত মসৃণ এবং বিলাসবহুল ড্রাইভিং অভিজ্ঞতা দেয়। এটি ঢাকার রাস্তায় অত্যন্ত রাজকীয় মর্যাদা লাভ করে এবং গ্রামীণ পথগুলো অনায়াসে পাড়ি দেয়।"
  },
  {
    id: "honda-vezel-hybrid",
    name_en: "Honda Vezel Hybrid (Z Pack)",
    name_bn: "হোন্ডা ভেজেল হাইব্রিড (জেড প্যাক)",
    type: "Hybrid",
    body: "SUV",
    baseCnfUsd: 18500,
    tagline_en: "The sporty, sleek crossover defining Dhaka's middle-class luxury",
    tagline_bn: "ঢাকার মধ্যবিত্তের আভিজাত্যকে সংজ্ঞায়িত করা চমৎকার স্পোর্টি ক্রসওভার",
    image: "https://images.unsplash.com/photo-1619767886558-efdc259cde1a?auto=format&fit=crop&q=80&w=600",
    specs: {
      battery_en: "0.9 kWh Li-ion Hybrid",
      battery_bn: "০.৯ কিলোওয়াট-আওয়ার লি-আয়ন হাইব্রিড",
      range_en: "750+ km (Combined Fuel)",
      range_bn: "৭৫০+ কিমি (হাইব্রিড ফুয়েল)",
      power_en: "152 HP / 1.5L i-DCD Engine",
      power_bn: "১৫২ হর্সপাওয়ার / ১.৫ লিটার i-DCD ইঞ্জিন",
      charging_en: "Self-Charging Hybrid",
      charging_bn: "সেলফ-চার্জিং হাইব্রিড",
      clearance_en: "185 mm",
      clearance_bn: "১৮৫ মিমি",
      clearanceGrade: "excellent",
      clearanceGradeLabel_en: "Excellent (Clears high Dhaka speedbumps easily)",
      clearanceGradeLabel_bn: "দারুণ (ঢাকার উঁচু স্পিডবাম্পগুলো অনায়াসে পার হয়)"
    },
    details_en: "The Honda Vezel Hybrid is a staple on Bangladeshi roads. Its sharp, sporty coupe-SUV silhouette combines excellent cabin space with a sophisticated dual-clutch hybrid drivetrain. Offering great resale value and high ground clearance, it is a highly practical choice for navigating urban traffic and rain-flooded streets alike.",
    details_bn: "হোন্ডা ভেজেল হাইব্রিড বাংলাদেশের রাস্তায় খুবই পরিচিত একটি নাম। এর আকর্ষণীয় স্পোর্টি কুপ-এসইউভি ডিজাইন, চমৎকার কেবিন স্পেস and অত্যাধুনিক ডুয়াল-ক্লাচ হাইব্রিড ড্রাইভট্রেনের দারুণ সমন্বয়। চমৎকার রিসেল ভ্যালু এবং ভালো গ্রাউন্ড ক্লিয়ারেন্সের কারণে এটি ঢাকার ট্রাফিক ও বৃষ্টির জলাবদ্ধ রাস্তায় চলার জন্য দারুণ উপযোগী।"
  },
  {
    id: "nissan-xtrail-epower",
    name_en: "Nissan X-Trail e-POWER (4WD)",
    name_bn: "নিসান এক্স-ট্রেইল ই-পাওয়ার (4WD)",
    type: "Hybrid",
    body: "SUV",
    baseCnfUsd: 31000,
    tagline_en: "100% electric motor drive with zero range anxiety",
    tagline_bn: "রেঞ্জ নিয়ে কোনো দুশ্চিন্তা ছাড়াই ১০০% ইলেকট্রিক মোটরের ড্রাইভিং অনুভূতি",
    image: "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&q=80&w=600",
    specs: {
      battery_en: "2.1 kWh Li-ion e-POWER",
      battery_bn: "২.১ কিলোওয়াট-আওয়ার লি-আয়ন ই-পাওয়ার",
      range_en: "900+ km (Combined Fuel)",
      range_bn: "৯০০+ কিমি (হাইব্রিড ফুয়েল)",
      power_en: "211 HP / Dual Motors",
      power_bn: "২১১ হর্সপাওয়ার / ডুয়াল মোটরস",
      charging_en: "Self-Charging (VC-Turbo Gen)",
      charging_bn: "সেলফ-চার্জিং (ভিসি-টার্বো জেনারেটর)",
      clearance_en: "205 mm",
      clearance_bn: "২০৫ মিমি",
      clearanceGrade: "excellent",
      clearanceGradeLabel_en: "Excellent (Breezes through deep potholes & monsoons)",
      clearanceGradeLabel_bn: "দারুণ (গভীর গর্ত ও বর্ষার জলাবদ্ধতা অনায়াসে পাড়ি দেয়)"
    },
    details_en: "Nissan's e-POWER system is unique: the wheels are 100% driven by electric motors, while a highly efficient 1.5L variable compression turbo engine acts solely as an onboard generator to charge the battery. This gives Dhaka buyers the instant response and quiet smoothness of an EV without ever needing to plug in.",
    details_bn: "নিসানের ই-পাওয়ার প্রযুক্তিটি অনন্য: চাকাগুলো পুরোপুরি ইলেকট্রিক মোটর দ্বারা চালিত হয়, অন্যদিকে একটি দক্ষ ১.৫ লিটারের টার্বো ইঞ্জিন কেবলমাত্র ব্যাটারি চার্জ করার জন্য জেনারেটর হিসেবে কাজ করে। এটি ঢাকার ক্রেতাদের চার্জ করার ঝামেলা ছাড়াই একটি ইভির তাৎক্ষণিক রেসপন্স এবং নিস্তব্ধতা প্রদান করে।"
  },
  {
    id: "toyota-axio-hybrid",
    name_en: "Toyota Corolla Axio Hybrid",
    name_bn: "টয়োটা করোলা এক্সিও হাইব্রিড",
    type: "Hybrid",
    body: "Sedan",
    baseCnfUsd: 12500,
    tagline_en: "The absolute budget hybrid king of daily Dhaka commuting",
    tagline_bn: "ঢাকার দৈনিক যাতায়াতের জন্য সেরা সাশ্রয়ী বাজেট হাইব্রিড রাজা",
    image: "https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&q=80&w=600",
    specs: {
      battery_en: "0.9 kWh NiMH Hybrid",
      battery_bn: "০.৯ কিলোওয়াট-আওয়ার এনআইএমএইচ হাইব্রিড",
      range_en: "800+ km (Combined Fuel)",
      range_bn: "৮০০+ কিমি (হাইব্রিড ফুয়েল)",
      power_en: "73 HP / 1.5L Atkinson Engine",
      power_bn: "৭৩ হর্সপাওয়ার / ১.৫ লিটার অ্যাটকিনসন ইঞ্জিন",
      charging_en: "Self-Charging Hybrid",
      charging_bn: "সেলফ-চার্জিং হাইব্রিড",
      clearance_en: "160 mm",
      clearance_bn: "১৬০ মিমি",
      clearanceGrade: "moderate",
      clearanceGradeLabel_en: "Moderate (Standard sedan height, drive with care)",
      clearanceGradeLabel_bn: "মাঝারি (স্ট্যান্ডার্ড সেডান উচ্চতা, সাবধানে ড্রাইভ করুন)"
    },
    details_en: "The Toyota Axio Hybrid is the unsung hero of corporate Dhaka. Celebrated for its legendary durability, low running cost, and cheap spare parts availability across Bangladesh. Delivering an outstanding 24+ km/L fuel economy on highways, it is the ultimate economical commuter sedan for Bangladeshi families.",
    details_bn: "টয়োটা এক্সিও হাইব্রিড ঢাকার করপোরেট পেশাদারদের কাছে অত্যন্ত জনপ্রিয় ও বিশ্বস্ত। এর কিংবদন্তিতুল্য স্থায়িত্ব, কম রানিং খরচ এবং সহজলভ্য সস্তা পার্টসের জন্য এটি সুপরিচিত। হাইওয়েতে ২৪+ কিমি/লিটার পর্যন্ত অসাধারণ মাইলেজ দেওয়া এই গাড়িটি যেকোনো মধ্যবিত্ত পরিবারের জন্য অত্যন্ত লাভজনক।"
  },
  {
    id: "toyota-premio",
    name_en: "Toyota Premio (F Grade)",
    name_bn: "টয়োটা প্রিমিও (এফ গ্রেড)",
    type: "Hybrid",
    body: "Sedan",
    baseCnfUsd: 18000,
    tagline_en: "The gold standard of elegance and executive prestige in Bangladesh",
    tagline_bn: "বাংলাদেশের আভিজাত্য এবং করপোরেট মর্যাদার অন্যতম স্বর্ণমান",
    image: "https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&q=80&w=600",
    specs: {
      battery_en: "0.9 kWh NiMH Hybrid",
      battery_bn: "০.৯ কিলোওয়াট-আওয়ার এনআইএমএইচ হাইব্রিড",
      range_en: "900+ km (Combined Fuel)",
      range_bn: "৯০০+ কিমি (হাইব্রিড ফুয়েল)",
      power_en: "109 HP / 1.5L Engine",
      power_bn: "১০৯ হর্সপাওয়ার / ১.৫ লিটার ইঞ্জিন",
      charging_en: "Self-Charging Hybrid",
      charging_bn: "সেলফ-চার্জিং হাইব্রিড",
      clearance_en: "160 mm",
      clearance_bn: "১৬০ মিমি",
      clearanceGrade: "moderate",
      clearanceGradeLabel_en: "Moderate (Excellent standard executive sedan height)",
      clearanceGradeLabel_bn: "মাঝারি (চমৎকার স্ট্যান্ডার্ড এক্সিকিউটিভ সেডান উচ্চতা)"
    },
    details_en: "The Toyota Premio has been an absolute household legend and status symbol in Bangladesh for decades. Known for its luxurious wooden trim interior, whisper-quiet cabin insulation, and supreme passenger legroom. The 1.5L hybrid engine F Grade brings incredible modern fuel efficiency to this classic executive symbol.",
    details_bn: "টয়োটা প্রিমিও গত কয়েক দশক ধরে বাংলাদেশে একটি অত্যন্ত জনপ্রিয় পারিবারিক লিজেন্ড এবং স্ট্যাটাস সিম্বল। এর মার্জিত কাঠের ট্রিম ইন্টেরিয়র, নিস্তব্ধ কেবিন এবং সর্বোচ্চ লেগরুমের জন্য এটি অত্যন্ত সমাদৃত। ১.৫ লিটার হাইব্রিড ইঞ্জিনের এফ গ্রেড সংস্করণটি এই ক্লাসিক করপোরেট প্রতীকে দারুণ ফুয়েল এফিসিয়েন্সি যোগ করেছে।"
  },
  {
    id: "toyota-aqua",
    name_en: "Toyota Aqua (G Grade)",
    name_bn: "টয়োটা অ্যাকুয়া (জি গ্রেড)",
    type: "Hybrid",
    body: "Hatchback",
    baseCnfUsd: 9500,
    tagline_en: "The absolute fuel-efficiency king of Bangladeshi households",
    tagline_bn: "বাংলাদেশি পরিবারগুলোর যাতায়াতের জন্য সেরা ফুয়েল-এফিসিয়েন্ট কিং",
    image: "https://images.unsplash.com/photo-1563720223185-11003d516935?auto=format&fit=crop&q=80&w=600",
    specs: {
      battery_en: "0.9 kWh Hybrid Synergy",
      battery_bn: "০.৯ কিলোওয়াট-আওয়ার হাইব্রিড সিনার্জি",
      range_en: "950+ km (Combined Fuel)",
      range_bn: "৯৫০+ কিমি (হাইব্রিড ফুয়েল)",
      power_en: "99 HP / 1.5L Atkinson Engine",
      power_bn: "৯৯ হর্সপাওয়ার / ১.৫ লিটার অ্যাটকিনসন ইঞ্জিন",
      charging_en: "Self-Charging Hybrid",
      charging_bn: "সেলফ-চার্জিং হাইব্রিড",
      clearance_en: "140 mm",
      clearance_bn: "১৪০ মিমি",
      clearanceGrade: "low",
      clearanceGradeLabel_en: "Low (Requires angles on tall speedbumps)",
      clearanceGradeLabel_bn: "নিচু (ঢাকার উঁচু স্পিডবাম্পগুলোতে সতর্কতা প্রয়োজন)"
    },
    details_en: "The Toyota Aqua is celebrated across Bangladesh as the ultimate fuel saver. Reaching up to 26+ km/L on highways, it is a highly reliable urban hatchback. The premium G Grade adds leather-wrapped details, projector headlamps, and advanced safety features, making it the perfect commuter vehicle.",
    details_bn: "টয়োটা অ্যাকুয়া বাংলাদেশে জ্বালানি সাশ্রয়ের রাজা হিসেবে পরিচিত। হাইওয়েতে ২৬+ কিমি/লিটার পর্যন্ত মাইলেজ দেওয়া এই হ্যাচব্যাকটি অত্যন্ত নির্ভরযোগ্য। প্রিমিয়াম জি গ্রেড সংস্করণটিতে যুক্ত হয়েছে লেদার ইন্টেরিয়র, প্রজেক্টর হেডল্যাম্প এবং আধুনিক সেফটি ফিচার, যা এটিকে একটি নিখুঁত দৈনিক যাতায়াতের বাহন করে তোলে।"
  },
  {
    id: "toyota-fielder",
    name_en: "Toyota Fielder Hybrid",
    name_bn: "টয়োটা ফিল্ডার হাইব্রিড",
    type: "Hybrid",
    body: "SUV",
    baseCnfUsd: 10500,
    tagline_en: "Bangladesh's ultimate family and utility hybrid wagon",
    tagline_bn: "পারিবারিক এবং বাণিজ্যিক ব্যবহারের জন্য বাংলাদেশের সেরা হাইব্রিড ওয়াগন",
    image: "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&q=80&w=600",
    specs: {
      battery_en: "0.9 kWh Hybrid Synergy",
      battery_bn: "০.৯ কিলোওয়াট-আওয়ার হাইব্রিড সিনার্জি",
      range_en: "850+ km (Combined Fuel)",
      range_bn: "৮৫০+ কিমি (হাইব্রিড ফুয়েল)",
      power_en: "99 HP / 1.5L Engine",
      power_bn: "৯৯ হর্সপাওয়ার / ১.৫ লিটার ইঞ্জিন",
      charging_en: "Self-Charging Hybrid",
      charging_bn: "সেলফ-চার্জিং হাইব্রিড",
      clearance_en: "160 mm",
      clearance_bn: "১৬০ মিমি",
      clearanceGrade: "moderate",
      clearanceGradeLabel_en: "Moderate (Excellent family utility wagon height)",
      clearanceGradeLabel_bn: "মাঝারি (পারিবারিক ও ইউটিলিটি ওয়াগনের জন্য চমৎকার ক্লিয়ারেন্স)"
    },
    details_en: "The Toyota Corolla Fielder Hybrid is arguably the most versatile and durable wagon in Bangladesh. Beloved by local businesses and family travelers alike for its massive cargo space, flat-folding rear seats, and bulletproof hybrid reliability. The ideal workhorse for city and cross-country BD trips.",
    details_bn: "টয়োটা করোলা ফিল্ডার হাইব্রিড নিঃসন্দেহে বাংলাদেশের সবচেয়ে বহুমুখী এবং টেকসই ওয়াগন। এর বিশাল বুট স্পেস, সম্পূর্ণ ফ্ল্যাট ভাঁজ করা পেছনের সিট এবং অত্যন্ত নির্ভরযোগ্য হাইব্রিড ইঞ্জিনের জন্য এটি ব্যবসায়ী ও পরিবারগুলোর অত্যন্ত প্রিয়। এটি শহর এবং ঢাকার বাইরে ভ্রমণের জন্য চমৎকার একটি নির্ভরযোগ্য বাহন।"
  },
  {
    id: "tesla-model-y",
    name_en: "Tesla Model Y",
    name_bn: "টেসলা মডেল ওয়াই",
    type: "EV",
    body: "SUV",
    baseCnfUsd: 35000,
    tagline_en: "The world's best-selling electric crossover",
    tagline_bn: "বিশ্বের সবচেয়ে বেশি বিক্রিত ইলেকট্রিক ক্রসওভার",
    image: "https://images.unsplash.com/photo-1560958089-b8a1929cea89?auto=format&fit=crop&q=80&w=600",
    specs: {
      battery_en: "75 kWh Long Range",
      battery_bn: "৭৫ কিলোওয়াট-আওয়ার লং রেঞ্জ",
      range_en: "533 km (WLTP)",
      range_bn: "৫৩৩ কিমি (WLTP)",
      power_en: "384 HP / Dual Motor",
      power_bn: "৩৮৪ হর্সপাওয়ার / ডুয়াল মোটর",
      charging_en: "27 mins (Supercharger)",
      charging_bn: "২৭ মিনিট (সুপারচার্জার)",
      clearance_en: "167 mm",
      clearance_bn: "১৬৭ মিমি",
      clearanceGrade: "moderate",
      clearanceGradeLabel_en: "Moderate (Great for urban Dhaka and highways)",
      clearanceGradeLabel_bn: "মাঝারি (শহরের রাস্তা এবং হাইওয়ের জন্য চমৎকার)"
    },
    details_en: "The Tesla Model Y brings the much-needed ground clearance to the Tesla lineup, making it vastly more suitable for Bangladeshi roads than the Model 3. It features a cavernous interior, panoramic glass roof, and the blistering acceleration dual-motor AWD system.",
    details_bn: "টেসলা মডেল ওয়াই টেসলা লাইনআপে অত্যন্ত প্রয়োজনীয় গ্রাউন্ড ক্লিয়ারেন্স নিয়ে আসে, যা একে মডেল ৩ এর চেয়ে বাংলাদেশের রাস্তার জন্য অনেক বেশি উপযুক্ত করে তোলে। এতে রয়েছে বিশাল ইন্টেরিয়র, প্যানোরামিক গ্লাস রুফ এবং চমৎকার এক্সিলারেশন।"
  },
  {
    id: "byd-atto-3",
    name_en: "BYD Atto 3",
    name_bn: "বিওয়াইডি অ্যাত্তো ৩",
    type: "EV",
    body: "SUV",
    baseCnfUsd: 22000,
    tagline_en: "The revolutionary budget-friendly premium EV SUV",
    tagline_bn: "বিপ্লবী বাজেট-বান্ধব প্রিমিয়াম ইভি এসইউভি",
    image: "https://images.unsplash.com/photo-1678129013063-e38fb50b9231?auto=format&fit=crop&q=80&w=600",
    specs: {
      battery_en: "60.48 kWh Blade",
      battery_bn: "৬০.৪৮ কিলোওয়াট-আওয়ার ব্লেড",
      range_en: "420 km (WLTP)",
      range_bn: "৪২০ কিমি (WLTP)",
      power_en: "201 HP",
      power_bn: "২০১ হর্সপাওয়ার",
      charging_en: "45 mins (80kW DC)",
      charging_bn: "৪৫ মিনিট (৮০ কিলোওয়াট ডিসি)",
      clearance_en: "175 mm",
      clearance_bn: "১৭৫ মিমি",
      clearanceGrade: "excellent",
      clearanceGradeLabel_en: "Excellent (Smoothly tackles potholes and waterlogging)",
      clearanceGradeLabel_bn: "দারুণ (গর্ত এবং জলাবদ্ধতা মসৃণভাবে মোকাবিলা করে)"
    },
    details_en: "The BYD Atto 3 is dominating the EV market in Bangladesh due to its incredibly quirky interior styling, robust LFP blade battery tech, and fantastic ground clearance. It is the definitive middle-class entry into the luxury EV segment.",
    details_bn: "বিওয়াইডি অ্যাত্তো ৩ এর অবিশ্বাস্য অভ্যন্তরীণ স্টাইলিং, এলএফপি ব্লেড ব্যাটারি প্রযুক্তি এবং দুর্দান্ত গ্রাউন্ড ক্লিয়ারেন্সের কারণে বাংলাদেশের ইভি বাজারে আধিপত্য বিস্তার করছে। এটি প্রিমিয়াম ইভি সেগমেন্টে প্রবেশ করার অন্যতম সেরা মাধ্যম।"
  },
  {
    id: "honda-en1",
    name_en: "Honda e:N1",
    name_bn: "হোন্ডা ই:এন১",
    type: "EV",
    body: "SUV",
    baseCnfUsd: 28000,
    tagline_en: "Honda's electric vision built for urban mobility",
    tagline_bn: "শহুরে চলাচলের জন্য তৈরি হোন্ডার ইলেকট্রিক ভিশন",
    image: "https://images.unsplash.com/photo-1617788138017-80ad40651399?auto=format&fit=crop&q=80&w=600",
    specs: {
      battery_en: "68.8 kWh Li-ion",
      battery_bn: "৬৮.৮ কিলোওয়াট-আওয়ার লি-আয়ন",
      range_en: "412 km (WLTP)",
      range_bn: "৪১২ কিমি (WLTP)",
      power_en: "201 HP",
      power_bn: "২০১ হর্সপাওয়ার",
      charging_en: "40 mins (100kW DC)",
      charging_bn: "৪০ মিনিট (১০০ কিলোওয়াট ডিসি)",
      clearance_en: "165 mm",
      clearance_bn: "১৬৫ মিমি",
      clearanceGrade: "moderate",
      clearanceGradeLabel_en: "Moderate (Great for city potholes)",
      clearanceGradeLabel_bn: "মাঝারি (শহরের গর্তের জন্য চমৎকার)"
    },
    details_en: "Honda's e:N1 is essentially the electric sibling to the popular HR-V/Vezel. It brings Honda's trusted reliability and driving dynamics into the EV era, perfectly suited for the bustling traffic and unpredictable roads of Dhaka.",
    details_bn: "হোন্ডা ই:এন১ মূলত জনপ্রিয় এইচআর-ভি/ভেজেল-এর ইলেকট্রিক সংস্করণ। এটি হোন্ডার বিশ্বস্ত নির্ভরযোগ্যতা এবং ড্রাইভিং ডায়নামিক্স ইভি যুগে নিয়ে এসেছে, যা ঢাকার যানজট এবং রাস্তার জন্য উপযুক্ত।"
  },
  {
    id: "hyundai-ioniq-5",
    name_en: "Hyundai Ioniq 5",
    name_bn: "হুন্ডাই আইওনিক ৫",
    type: "EV",
    body: "SUV",
    baseCnfUsd: 38000,
    tagline_en: "The retro-futuristic EV masterpiece",
    tagline_bn: "রেট্রো-ফিউচারিস্টিক ইভি মাস্টারপিস",
    image: "https://images.unsplash.com/photo-1620882813504-26df489bc4cb?auto=format&fit=crop&q=80&w=600",
    specs: {
      battery_en: "77.4 kWh",
      battery_bn: "৭৭.৪ কিলোওয়াট-আওয়ার",
      range_en: "507 km (WLTP)",
      range_bn: "৫০৭ কিমি (WLTP)",
      power_en: "225 HP / RWD",
      power_bn: "২২৫ হর্সপাওয়ার / আরডব্লিউডি",
      charging_en: "18 mins (800V Ultra-fast)",
      charging_bn: "১৮ মিনিট (৮০০ ভোল্ট আল্ট্রা-ফাস্ট)",
      clearance_en: "160 mm",
      clearance_bn: "১৬০ মিমি",
      clearanceGrade: "moderate",
      clearanceGradeLabel_en: "Moderate (Standard crossover height)",
      clearanceGradeLabel_bn: "মাঝারি (স্ট্যান্ডার্ড ক্রসওভার উচ্চতা)"
    },
    details_en: "The award-winning Hyundai Ioniq 5 features pixel-inspired design and an ultra-fast 800V charging architecture. Its lounge-like interior and futuristic looks make it an absolute head-turner on Bangladeshi streets.",
    details_bn: "অ্যাওয়ার্ড বিজয়ী হুন্ডাই আইওনিক ৫-এ রয়েছে পিক্সেল-অনুপ্রাণিত ডিজাইন এবং আল্ট্রা-ফাস্ট ৮০০ভি চার্জিং আর্কিটেকচার। এর লাউঞ্জ-সদৃশ ইন্টেরিয়র এবং ফিউচারিস্টিক লুক একে বাংলাদেশি রাস্তায় সবার নজরে আনে।"
  },
  {
    id: "byd-dolphin",
    name_en: "BYD Dolphin (Standard Range)",
    name_bn: "বিওয়াইডি ডলফিন (স্ট্যান্ডার্ড রেঞ্জ)",
    type: "EV",
    body: "Hatchback",
    baseCnfUsd: 14000,
    tagline_en: "The ocean-inspired compact electric hatchback ruling urban Dhaka",
    tagline_bn: "ঢাকার নগরজীবনের জন্য উপযোগী সমুদ্র-অনুপ্রাণিত স্মার্ট ইলেকট্রিক হ্যাচব্যাক",
    image: "https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&q=80&w=600",
    specs: {
      battery_en: "44.9 kWh LFP Blade",
      battery_bn: "৪৪.৯ কিলোওয়াট-আওয়ার এলএফপি ব্লেড",
      range_en: "405 km (NEDC)",
      range_bn: "৪০৫ কিমি (NEDC)",
      power_en: "94 HP / 70 kW",
      power_bn: "৯৪ হর্সপাওয়ার / ৭০ কিলোওয়াট",
      charging_en: "30 mins (60kW DC Fast)",
      charging_bn: "৩০ মিনিট (৬০ কিলোওয়াট ডিসি ফাস্ট)",
      clearance_en: "130 mm",
      clearance_bn: "১৩০ মিমি",
      clearanceGrade: "low",
      clearanceGradeLabel_en: "Low (Requires caution over tall Dhaka speedbumps)",
      clearanceGradeLabel_bn: "নিচু (ঢাকার উঁচু স্পিডবাম্পগুলোতে সতর্কতা প্রয়োজন)"
    },
    details_en: "The BYD Dolphin is a smash hit among young professionals and families in Dhaka. Packed with BYD's ultra-safe Blade Battery, rotating central infotainment touchscreen, and nimble turning radius that makes weaving through congested lanes effortless. An outstanding entry-level EV with premium ride refinement.",
    details_bn: "বিওয়াইডি ডলফিন ঢাকার তরুণ পেশাজীবী ও পরিবারগুলোর কাছে অত্যন্ত জনপ্রিয়। এতে রয়েছে বিওয়াইডির অতি-সুরক্ষিত ব্লেড ব্যাটারি, রোটেটিং টাচস্ক্রিন ইনফোটেইনমেন্ট এবং চমৎকার টার্নিং রেডিয়াস যা যানজটপূর্ণ গলিতেও সহজে চালানো যায়। সাশ্রয়ী মূল্যে প্রিমিয়াম রাইডিং অনুভূতির এক অসাধারণ ইভি।"
  },
  {
    id: "byd-sealion-6",
    name_en: "BYD Sealion 6 (DM-i Super Hybrid)",
    name_bn: "বিওয়াইডি সিলিয়ন ৬ (ডিএম-আই সুপার হাইব্রিড)",
    type: "Hybrid",
    body: "SUV",
    baseCnfUsd: 23500,
    tagline_en: "The ultra-long range plug-in hybrid SUV taking Dhaka by storm",
    tagline_bn: "ঢাকা মাতানো আল্ট্রা-লং রেঞ্জ প্লাগ-ইন সুপার হাইব্রিড এসইউভি",
    image: "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&q=80&w=600",
    specs: {
      battery_en: "18.3 kWh Blade PHEV",
      battery_bn: "১৮.৩ কিলোওয়াট-আওয়ার ব্লেড পিএইচইভি",
      range_en: "1100+ km (Combined Fuel)",
      range_bn: "১১০০+ কিমি (হাইব্রিড ফুয়েল)",
      power_en: "214 HP / Dual Motor",
      power_bn: "২১৪ হর্সপাওয়ার / ডুয়াল মোটর",
      charging_en: "35 mins (DC Fast Charge)",
      charging_bn: "৩৫ মিনিট (ডিসি ফাস্ট চার্জ)",
      clearance_en: "180 mm",
      clearance_bn: "১৮০ মিমি",
      clearanceGrade: "excellent",
      clearanceGradeLabel_en: "Excellent (Clears major monsoon floods & uneven rural roads)",
      clearanceGradeLabel_bn: "দারুণ (বর্ষার জলাবদ্ধতা এবং ভাঙাচোরা রাস্তা অনায়াসে পার হয়)"
    },
    details_en: "BYD's Sealion 6 with DM-i Super Hybrid tech is the dream vehicle for Bangladeshi drivers wanting long cross-country range without any charging anxiety. Running primarily on its electric motor for silent Dhaka commuting, its 1.5L Xiaoyun engine kicks in seamlessly for high-speed highway cruising across the country.",
    details_bn: "বিওয়াইডি সিলিয়ন ৬ ডিএম-আই সুপার হাইব্রিড প্রযুক্তি চার্জিংয়ের ঝামেলা ছাড়াই দূরপাল্লার ভ্রমণের জন্য বাংলাদেশি চালকদের স্বপ্নের বাহন। ঢাকার ভেতরে শান্ত ও পরিবেশবান্ধব ইলেকট্রিক মোটরে চলে এবং হাইওয়েতে এর ১.৫ লিটার ইঞ্জিন যুক্ত হয়ে ১,১০০ কিলোমিটারের বেশি অবিচ্ছিন্ন রেঞ্জ দেয়।"
  },
  {
    id: "toyota-prius-gen5",
    name_en: "Toyota Prius (5th Gen Dynamic Force)",
    name_bn: "টয়োটা প্রিয়াস (৫ম প্রজন্ম ডায়নামিক ফোর্স)",
    type: "Hybrid",
    body: "Sedan",
    baseCnfUsd: 21000,
    tagline_en: "The jaw-dropping fifth-generation hybrid icon with supercar styling",
    tagline_bn: "সুপারকারের মতো আকর্ষণীয় ডিজাইনে ৫ম প্রজন্মের নতুন হাইব্রিড আইকন",
    image: "https://images.unsplash.com/photo-1617788138017-80ad40651399?auto=format&fit=crop&q=80&w=600",
    specs: {
      battery_en: "0.9 kWh Hybrid Synergy",
      battery_bn: "০.৯ কিলোওয়াট-আওয়ার হাইব্রিড সিনার্জি",
      range_en: "1050+ km (Combined Fuel)",
      range_bn: "১০৫০+ কিমি (হাইব্রিড ফুয়েল)",
      power_en: "193 HP / 2.0L Engine",
      power_bn: "১৯৩ হর্সপাওয়ার / ২.০ লিটার ইঞ্জিন",
      charging_en: "Self-Charging Hybrid",
      charging_bn: "সেলফ-চার্জিং হাইব্রিড",
      clearance_en: "150 mm",
      clearance_bn: "১৫০ মিমি",
      clearanceGrade: "moderate",
      clearanceGradeLabel_en: "Moderate (Sleek sports-coupe stance, drive carefully over ramps)",
      clearanceGradeLabel_bn: "মাঝারি (স্পোর্টস কুপ ডিজাইন, র‍্যাম্প ও স্পিডবাম্পে সাবধানে চালাতে হবে)"
    },
    details_en: "The 5th Generation Toyota Prius underwent a breathtaking transformation into an aerodynamic sports coupe while retaining its crown as the fuel-efficiency champion. Delivering nearly 28 km/L combined mileage and an eager 193 HP powertrain, it offers showstopping presence and legendary Japanese engineering.",
    details_bn: "টয়োটা প্রিয়াসের ৫ম প্রজন্ম এবার অবিশ্বাস্য রূপান্তরের মধ্য দিয়ে স্পোর্টস কুপ ডিজাইনে আবির্ভূত হয়েছে। লিটারে প্রায় ২৮ কিমি অভাবনীয় মাইলেজের পাশাপাশি ১৯৩ হর্সপাওয়ারের শক্তিশালী ইঞ্জিন গাড়িটিকে যেমন আকর্ষণীয় করেছে, তেমনি টয়োটার বিশ্বস্ত জাপানি নির্ভরযোগ্যতা বজায় রেখেছে।"
  },
  {
    id: "mg-zs-ev",
    name_en: "MG ZS EV (Exclusive)",
    name_bn: "এমজি জেডএস ইভি (এক্সক্লুসিভ)",
    type: "EV",
    body: "SUV",
    baseCnfUsd: 19500,
    tagline_en: "Bangladesh's pioneering affordable electric compact SUV",
    tagline_bn: "বাংলাদেশে সাশ্রয়ী ইলেকট্রিক এসইউভির অন্যতম নির্ভরযোগ্য পথিকৃৎ",
    image: "https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&q=80&w=600",
    specs: {
      battery_en: "51.1 kWh LFP",
      battery_bn: "৫১.১ কিলোওয়াট-আওয়ার এলএফপি",
      range_en: "320 km (WLTP)",
      range_bn: "৩২০ কিমি (WLTP)",
      power_en: "174 HP / 130 kW",
      power_bn: "১৭৪ হর্সপাওয়ার / ১৩০ কিলোওয়াট",
      charging_en: "40 mins (50kW DC Fast)",
      charging_bn: "৪০ মিনিট (৫০ কিলোওয়াট ডিসি ফাস্ট)",
      clearance_en: "161 mm",
      clearance_bn: "১৬১ মিমি",
      clearanceGrade: "moderate",
      clearanceGradeLabel_en: "Moderate (Great everyday ground clearance for city and highway)",
      clearanceGradeLabel_bn: "মাঝারি (শহর ও হাইওয়ের প্রতিদিনের ব্যবহারের জন্য উপযুক্ত ক্লিয়ারেন্স)"
    },
    details_en: "The MG ZS EV paved the way for mass electric adoption in Bangladesh. With an established nationwide servicing footprint, spacious panoramic sunroof, and practical upright SUV stance, it provides carefree daily driving over potholes and expressway tollways alike.",
    details_bn: "এমজি জেডএস ইভি বাংলাদেশে ইলেকট্রিক গাড়ির জনপ্রিয়তা বিস্তারে অগ্রণী ভূমিকা রেখেছে। সারা দেশে প্রতিষ্ঠিত সার্ভিস নেটওয়ার্ক, প্যানোরামিক সানরুফ এবং উঁচু এসইউভি বডির কারণে এটি ভাঙাচোরা রাস্তা ও হাইওয়েতে অত্যন্ত স্বাচ্ছন্দ্যময় ড্রাইভিং উপহার দেয়।"
  },
  {
    id: "kia-ev6",
    name_en: "Kia EV6 (GT-Line AWD)",
    name_bn: "কিয়া ইভি৬ (জিটি-লাইন এডব্লিউডি)",
    type: "EV",
    body: "SUV",
    baseCnfUsd: 36000,
    tagline_en: "Futuristic spaceship styling with 800V hyper-charging architecture",
    tagline_bn: "ফিউচারিস্টিক ডিজাইন এবং ৮০০ ভোল্ট হাইপার-চার্জিং আর্কিটেকচার",
    image: "https://images.unsplash.com/photo-1560958089-b8a1929cea89?auto=format&fit=crop&q=80&w=600",
    specs: {
      battery_en: "77.4 kWh Ultra-Pack",
      battery_bn: "৭৭.৪ কিলোওয়াট-আওয়ার আল্ট্রা-প্যাক",
      range_en: "528 km (WLTP)",
      range_bn: "৫২৮ কিমি (WLTP)",
      power_en: "320 HP / Dual Motor AWD",
      power_bn: "৩২০ হর্সপাওয়ার / ডুয়াল মোটর এডব্লিউডি",
      charging_en: "18 mins (800V Ultra-fast)",
      charging_bn: "১৮ মিনিট (৮০০ ভোল্ট আল্ট্রা-ফাস্ট)",
      clearance_en: "160 mm",
      clearance_bn: "১৬০ মিমি",
      clearanceGrade: "moderate",
      clearanceGradeLabel_en: "Moderate (Ideal crossover clearance for expressways & city)",
      clearanceGradeLabel_bn: "মাঝারি (এক্সপ্রেসওয়ে এবং শহরের জন্য আদর্শ ক্রসওভার ক্লিয়ারেন্স)"
    },
    details_en: "The Kia EV6 GT-Line is a design revelation. Built on Hyundai-Kia's cutting-edge E-GMP platform, it can charge from 10% to 80% in just 18 minutes on compatible high-output DC chargers. Dual-motor all-wheel drive launches it from 0-100 km/h in 5.2 seconds, making it one of the fastest EVs on Dhaka roads.",
    details_bn: "কিয়া ইভি৬ জিটি-লাইন ডিজাইনের এক অনন্য বিস্ময়। অত্যাধুনিক ই-জিএমপি প্ল্যাটফর্মে নির্মিত এই গাড়িটি মাত্র ১৮ মিনিটে ১০% থেকে ৮০% পর্যন্ত চার্জ হতে সক্ষম। ডুয়াল মোটর অল-হুইল ড্রাইভের কারণে এটি মাত্র ৫.২ সেকেন্ডে ০-১০০ কিমি গতি তুলতে পারে, যা ঢাকার রাস্তায় অন্যতম দ্রুততম ইভি।"
  },
  {
    id: "bmw-i4",
    name_en: "BMW i4 eDrive40 (M Sport)",
    name_bn: "বিএমডাব্লিউ আই৪ ইড্রাইভ৪০ (এম স্পোর্ট)",
    type: "EV",
    body: "Sedan",
    baseCnfUsd: 48000,
    tagline_en: "The ultimate German electric driving machine in Gulshan & Banani",
    tagline_bn: "গুলশান ও বনানীর রাস্তায় জার্মান লাক্সারি ইলেকট্রিক ড্রাইভিং মেশিন",
    image: "https://images.unsplash.com/photo-1617788138017-80ad40651399?auto=format&fit=crop&q=80&w=600",
    specs: {
      battery_en: "83.9 kWh Slim Pack",
      battery_bn: "৮৩.৯ কিলোওয়াট-আওয়ার স্লিম প্যাক",
      range_en: "590 km (WLTP)",
      range_bn: "৫৯০ কিমি (WLTP)",
      power_en: "335 HP / Rear-Wheel Drive",
      power_bn: "৩৩৫ হর্সপাওয়ার / রিয়ার-হুইল ড্রাইভ",
      charging_en: "31 mins (200kW DC Fast)",
      charging_bn: "৩১ মিনিট (২০০ কিলোওয়াট ডিসি ফাস্ট)",
      clearance_en: "125 mm",
      clearance_bn: "১২৫ মিমি",
      clearanceGrade: "low",
      clearanceGradeLabel_en: "Low (Executive luxury stance, careful on Dhaka speedbumps)",
      clearanceGradeLabel_bn: "নিচু (এক্সিকিউটিভ লাক্সারি হাইট, স্পিডবাম্পে সতর্কতা আবশ্যক)"
    },
    details_en: "The BMW i4 eDrive40 brings authentic Bavarian driving dynamics into the zero-emission era. Featuring BMW's iconic kidney grille, curved dashboard display, and a massive 590 km WLTP range. A favorite among executive elites looking for peerless German prestige and sporty rear-wheel-drive feedback.",
    details_bn: "বিএমডাব্লিউ আই৪ ইড্রাইভ৪০ পরিবেশবান্ধব জিরো এমিশনের সাথে নিয়ে এসেছে খাঁটি বাভারিয়ান স্পোর্টি ড্রাইভিং অনুভূতি। এতে রয়েছে বিএমডাব্লিউর কার্ভড ড্যাশবোর্ড ডিসপ্লে এবং প্রায় ৫৯০ কিলোমিটারের বিশাল রেঞ্জ। আভিজাত্য ও স্পোর্টি পারফরম্যান্সের মেলবন্ধনে করপোরেট নির্বাহীদের প্রথম পছন্দ।"
  },
  {
    id: "nissan-leaf",
    name_en: "Nissan Leaf e+ (Long Range)",
    name_bn: "নিসান লিফ ই+ (লং রেঞ্জ)",
    type: "EV",
    body: "Hatchback",
    baseCnfUsd: 15000,
    tagline_en: "The battle-tested global EV pioneer trusted by millions",
    tagline_bn: "বিশ্বজুড়ে কোটি মানুষের আস্থার প্রতীক বিশ্বস্ত ইলেকট্রিক পথপ্রদর্শক",
    image: "https://images.unsplash.com/photo-1563720223185-11003d516935?auto=format&fit=crop&q=80&w=600",
    specs: {
      battery_en: "62 kWh Li-ion",
      battery_bn: "৬২ কিলোওয়াট-আওয়ার লি-আয়ন",
      range_en: "385 km (WLTP)",
      range_bn: "৩৮৫ কিমি (WLTP)",
      power_en: "214 HP / 160 kW",
      power_bn: "২১৪ হর্সপাওয়ার / ১৬০ কিলোওয়াট",
      charging_en: "45 mins (CHAdeMO / 100kW)",
      charging_bn: "৪৫ মিনিট (CHAdeMO / ১০০ কিলোওয়াট)",
      clearance_en: "155 mm",
      clearance_bn: "১৫৫ মিমি",
      clearanceGrade: "moderate",
      clearanceGradeLabel_en: "Moderate (Comfortable everyday clearance for Dhaka alleys)",
      clearanceGradeLabel_bn: "মাঝারি (ঢাকার গলিপথে প্রতিদিনের ব্যবহারের জন্য উপযুক্ত ক্লিয়ারেন্স)"
    },
    details_en: "The Nissan Leaf is synonymous with electric reliability. The upgraded e+ variant features a larger 62 kWh battery pack and e-Pedal one-pedal driving that makes crawling through Dhaka traffic effortless and energy-regenerative. Easy maintenance and trusted global safety standards make it a smart family pick.",
    details_bn: "নিসান লিফ দীর্ঘ দিন ধরে বিশ্বস্ত ইলেকট্রিক গাড়ির প্রতীক। আপগ্রেডেড ই+ সংস্করণে রয়েছে ৬২ কিলোওয়াট-আওয়ার ব্যাটারি এবং সুবিধাজনক ই-পেডাল ওয়ান-পেডাল ড্রাইভিং যা ঢাকার ট্রাফিকে অত্যন্ত স্বাচ্ছন্দ্যময় অভিজ্ঞতা দেয়। সহজ রক্ষণাবেক্ষণ ও বিশ্বমানের সেফটির কারণে এটি পরিবারগুলোর জন্য নির্ভরযোগ্য পছন্দ।"
  },
  {
    id: "porsche-taycan",
    name_en: "Porsche Taycan 4S",
    name_bn: "পোর্শে তাইকান ৪এস",
    type: "EV",
    body: "Sedan",
    baseCnfUsd: 72000,
    tagline_en: "The breathtaking pinnacle of electric sports car engineering",
    tagline_bn: "ইলেকট্রিক স্পোর্টস কার প্রযুক্তির অনন্য ও শ্বাসরুদ্ধকর শীর্ষবিন্দু",
    image: "https://images.unsplash.com/photo-1619767886558-efdc259cde1a?auto=format&fit=crop&q=80&w=600",
    specs: {
      battery_en: "93.4 kWh Performance Plus",
      battery_bn: "৯৩.৪ কিলোওয়াট-আওয়ার পারফরম্যান্স প্লাস",
      range_en: "512 km (WLTP)",
      range_bn: "৫১২ কিমি (WLTP)",
      power_en: "522 HP / Launch Control",
      power_bn: "৫২২ হর্সপাওয়ার / লঞ্চ কন্ট্রোল",
      charging_en: "22 mins (800V 270kW DC)",
      charging_bn: "২২ মিনিট (৮০০ ভোল্ট ২৭০ কিলোওয়াট ডিসি)",
      clearance_en: "128 mm",
      clearance_bn: "১২৮ মিমি",
      clearanceGrade: "moderate",
      clearanceGradeLabel_en: "Moderate (Smart Air Suspension automatically raises for speedbumps)",
      clearanceGradeLabel_bn: "মাঝারি (স্মার্ট এয়ার সাসপেনশন যা স্পিডবাম্প দেখলে নিজে থেকেই উপরে উঠে)"
    },
    details_en: "The Porsche Taycan 4S is pure adrenaline and undisputed status on Bangladeshi roads. Featuring Porsche's 2-speed transmission on the rear axle, 800-volt charging architecture, and smart adaptive air suspension that remembers speedbump GPS locations to automatically raise ride height. The absolute gold standard of luxury electric sedans.",
    details_bn: "পোর্শে তাইকান ৪এস বাংলাদেশের রাস্তায় রোমাঞ্চকর গতি এবং পরম মর্যাদার এক অবিসংবাদিত নাম। এতে রয়েছে ২-স্পিড ট্রান্সমিশন, ৮০০ ভোল্ট সুপারচার্জিং এবং স্মার্ট অ্যাডাপটিভ এয়ার সাসপেনশন যা জিপিএস ট্র্যাক করে স্পিডবাম্প এলে গাড়িকে স্বয়ংক্রিয়ভাবে উঁচুতে তোলে। বিলাসবহুল ইলেকট্রিক স্পোর্টস সেডানের এক অতুলনীয় মাস্টারপিস।"
  }
];

// 3. MOCK COMMUNITY POSTS DATASET
let MOCK_COMMUNITY_POSTS = [
  {
    id: "post-1",
    createdAt: Date.now() - 2 * 3600 * 1000,
    authorName: "Tanvir Rahman",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=100",
    timeAgo: "2 hours ago",
    category: "EV-Tech",
    title: "⚡ BYD Blade Battery vs Dhaka Summer Heat?",
    content: "Has anyone experienced thermal throttling on their BYD Seal during these extreme 40-degree Dhaka afternoons? Hit 100% AC and drove from Uttara to Gulshan today—battery temp stayed remarkably stable, but wanted to check if anyone noticed range drops due to cooling systems running flat out?",
    likes: 34,
    liked: false,
    commentsCount: 2,
    comments: [
      { authorName: "Sajid Al-Mahi", content: "Blade battery thermal management is top notch! Mine stayed at 32°C even in Banani traffic.", timeAgo: "1 hour ago" },
      { authorName: "Mahir Adnan", content: "Agreed. I get about 5-8% range drop but no thermal throttling.", timeAgo: "30 mins ago" }
    ]
  },
  {
    id: "post-2",
    createdAt: Date.now() - 5 * 3600 * 1000,
    authorName: "Mahir Adnan",
    avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=100",
    timeAgo: "5 hours ago",
    category: "Auction-Sheet",
    title: "🔍 USS Auction Sheet Verifications - Saved me from a disaster!",
    content: "Just imported a Toyota Corolla Fielder Hybrid. The local dealer claimed it was a 'Grade 4.5A pristine import.' I did a check on the USS auction chassis database using a sheet verifier: turned out it was a Grade R accident repair car with a replaced left side fender! PLEASE verify auction sheets before handing over booking money, guys. Best 1000 BDT spent.",
    likes: 56,
    liked: true,
    commentsCount: 1,
    comments: [
      { authorName: "Niaz Morshed", content: "Very true, USS verification is absolutely essential in BD! Dealers fabricate grading sheets easily.", timeAgo: "3 hours ago" }
    ]
  },
  {
    id: "post-3",
    createdAt: Date.now() - 24 * 3600 * 1000,
    authorName: "Raihan Chowdhury",
    avatar: "https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&q=80&w=100",
    timeAgo: "1 day ago",
    category: "Builds",
    title: "🔥 Dropped my Aqua Hybrid on TEIN Coil-overs!",
    content: "Wanted to show off the new stance! Just fitted TEIN Flex Z coilovers on my aqua. Dhaka speedbumps are crying, but the highway stability on Dhaka-Mawa expressway is now absolutely mental. Body roll is completely gone! Let me know if you want the contact of the shop in Tejgaon that did the installation.",
    likes: 89,
    liked: false,
    commentsCount: 2,
    comments: [
      { authorName: "Zahid Ahmed", content: "Does it scrape on Gulshan-1 speedbumps? Stance looks sick though!", timeAgo: "12 hours ago" },
      { authorName: "Raihan Chowdhury", content: "@Zahid Ahmed If you take it at an angle, it doesn't scrape! Totally worth it.", timeAgo: "10 hours ago" }
    ]
  }
];

// Load saved community posts if available
const savedCommunityPosts = SafeStorage.getJSON("MOCK_COMMUNITY_POSTS");
if (savedCommunityPosts) {
  MOCK_COMMUNITY_POSTS = savedCommunityPosts;
} else {
  SafeStorage.setJSON("MOCK_COMMUNITY_POSTS", MOCK_COMMUNITY_POSTS);
}

// 4. MOCK DIRECTORY DATABASE (EV Chargers & Specialist Workshops)
const DIRECTORY_PLACES = [
  {
    id: "dir-1",
    name: "Tejgaon Shell EV Supercharger Hub",
    type: "charger",
    area: "Tejgaon, Dhaka",
    amenities: "⚡ 120kW DC Dual Charger (CCS2) | 22kW AC Type 2 charger | Lounge with Wi-Fi & Coffee shop",
    status: "active",
    statusLabel: "Active - 2 of 2 bays free",
    contact: "+8801711223344",
    hours: "24/7"
  },
  {
    id: "dir-2",
    name: "Hybrid Battery Specialist BD",
    type: "workshop",
    area: "Pragati Sarani, Dhaka",
    amenities: "🔧 Specialized in Hybrid Battery Cell Balancing, Replacement (Lexus, Toyota, Honda), and cooling service.",
    status: "active",
    statusLabel: "Open (Booking Required)",
    contact: "+8801999887766",
    hours: "9:30 AM - 7:00 PM (Friday Closed)"
  },
  {
    id: "dir-3",
    name: "Purbachal Expressway Fast Charger",
    type: "charger",
    area: "Purbachal, Dhaka",
    amenities: "⚡ 60kW DC Fast Charger (CCS2/GB-T combo) | Snack kiosk nearby",
    status: "active",
    statusLabel: "Active - 1 bay free",
    contact: "+8801811556677",
    hours: "24/7"
  },
  {
    id: "dir-4",
    name: "Apex Auto Care & Detailing Studio",
    type: "detailing",
    area: "Gulshan-1, Dhaka",
    amenities: "✨ High-end Paint Correction, Ceramic & Graphene Coatings, Paint Protection Film (PPF), and under-chassis armor coatings.",
    status: "active",
    statusLabel: "Open - 4 bays open",
    contact: "+8801611334455",
    hours: "10:00 AM - 8:30 PM (Daily)"
  },
  {
    id: "dir-5",
    name: "Uttara Sector 11 Public Charger",
    type: "charger",
    area: "Uttara, Dhaka",
    amenities: "⚡ 7kW AC Charger (Type 2) | Residential public lane",
    status: "inactive",
    statusLabel: "Temporary Offline (Grid Maintenance)",
    contact: "+8801555112233",
    hours: "8:00 AM - 10:00 PM"
  },
  {
    id: "dir-6",
    name: "Dhanmondi Charging Point",
    type: "charger",
    area: "Dhanmondi Rd 27, Dhaka",
    amenities: "⚡ 22kW AC Type 2 Fast Charger | Location inside commercial mall parking lot | Café and restroom accessible",
    status: "active",
    statusLabel: "Active - 1 of 1 bays free",
    contact: "+8801711990011",
    hours: "10:00 AM - 10:00 PM"
  },
  {
    id: "dir-7",
    name: "Mirpur EV & Hybrid Care Clinic",
    type: "workshop",
    area: "Mirpur 10, Dhaka",
    amenities: "🔧 Comprehensive diagnostics scanner, hybrid battery conditioning, ABS actuator repairs, and suspension tuning.",
    status: "active",
    statusLabel: "Open - Call ahead",
    contact: "+8801811224466",
    hours: "9:00 AM - 6:00 PM (Friday Closed)"
  },
  {
    id: "dir-8",
    name: "Gulshan Club Private EV Station",
    type: "charger",
    area: "Gulshan-2, Dhaka",
    amenities: "⚡ 22kW AC Type 2 smart charger | Accessible for members and guests | Secure underground parking area",
    status: "active",
    statusLabel: "Active - Member Card Required",
    contact: "+88029884407",
    hours: "6:00 AM - 11:30 PM"
  },
  {
    id: "dir-9",
    name: "Banani Wrap Studio & PPF Lab",
    type: "detailing",
    area: "Banani Rd 11, Dhaka",
    amenities: "✨ Premium vehicle vinyl wrapping, custom decals, self-healing Paint Protection Film (PPF), and paint correction.",
    status: "active",
    statusLabel: "Open - Booking advised",
    contact: "+8801712345678",
    hours: "10:00 AM - 9:00 PM"
  },
  {
    id: "dir-10",
    name: "ElectroDrive Hybrid Diagnostics",
    type: "workshop",
    area: "Mohakhali C/A, Dhaka",
    amenities: "🔧 Specialized dealership-level electrical diagnostics, hybrid inverter unit cooling flushes, and steering rack rebuilds.",
    status: "active",
    statusLabel: "Open - 2 slots free",
    contact: "+8801911998877",
    hours: "9:00 AM - 7:00 PM (Daily)"
  },
  {
    id: "dir-11",
    name: "Purbachal Bypass Super Charging Hub",
    type: "charger",
    area: "Purbachal Expressway Bypass, Dhaka",
    amenities: "⚡ Dual 80kW DC Fast Chargers (CCS2 & GB/T) | Multi-vehicle high voltage bay | Food court & retail access",
    status: "active",
    statusLabel: "Active - 3 of 4 bays free",
    contact: "+8801811223399",
    hours: "24/7"
  },
  {
    id: "dir-12",
    name: "Shield Auto Wrap & Paint Protection",
    type: "detailing",
    area: "Tejgaon Industrial Area, Dhaka",
    amenities: "✨ Professional TPU self-healing PPF wraps, window tinting, car detailing, and paintless dent removal (PDR).",
    status: "active",
    statusLabel: "Open - Call for quotes",
    contact: "+8801611776655",
    hours: "9:30 AM - 8:00 PM"
  }
];

// 5. JAPANESE AUCTION SHEET KNOWLEDGE DB [NEW]
const AUCTION_SHEET_GRADES = {
  "S": { 
    title_en: "Grade S / 6", 
    title_bn: "গ্রেড S / ৬", 
    desc_en: "Brand New / Showroom quality. Undriven vehicle since rolling off factory floor, with odometer showing under 50 km.",
    desc_bn: "ব্র্যান্ড নিউ / শোরুম কোয়ালিটি। ফ্যাক্টরি থেকে বের হওয়ার পর চালানো হয়নি এমন গাড়ি, ওডোমিটারে ৫০ কিমি-এর কম রিডিং।"
  },
  "5": { 
    title_en: "Grade 5", 
    title_bn: "গ্রেড ৫", 
    desc_en: "Flawless reconditioned car. Under 5,000 km mileage. Exterior panels and interior are in mint factory condition.",
    desc_bn: "নিখুঁত রিকন্ডিশনড গাড়ি। ৫,০০০ কিমি-এর কম মাইলেজ। এক্সটেরিয়র এবং ইন্টেরিয়র একদম নিখুঁত ফ্যাক্টরি কন্ডিশন।"
  },
  "4.5": { 
    title_en: "Grade 4.5", 
    title_bn: "গ্রেড ৪.৫", 
    desc_en: "Excellent reconditioned grade (Highly Recommended). Excellent interior & exterior. Minor hairline blemishes that are barely noticeable.",
    desc_bn: "চমৎকার রিকন্ডিশনড গ্রেড (অত্যন্ত সাজেস্টেড)। চমৎকার ইন্টেরিয়র এবং এক্সটেরিয়র। সামান্য হেয়ারলাইন স্ক্র্যাচ থাকতে পারে যা সহজে চোখে পড়ে না।"
  },
  "4": { 
    title_en: "Grade 4", 
    title_bn: "গ্রেড ৪", 
    desc_en: "Very Good reconditioned grade (Standard BD Import). May show very minor scratches, tiny dents, or light interior bolster wear. Reliable.",
    desc_bn: "খুব ভালো রিকন্ডিশনড গ্রেড (স্ট্যান্ডার্ড বিডি ইম্পোর্ট)। খুব সামান্য স্ক্র্যাচ, ছোট টোল বা সামান্য সিট ক্ষয়ের দাগ থাকতে পারে। নির্ভরযোগ্য।"
  },
  "3.5": { 
    title_en: "Grade 3.5", 
    title_bn: "গ্রেড ৩.৫", 
    desc_en: "Good/Average reconditioned grade. Body panels will show visible scratches, small dents, or minor carpet blemishes. Easily fixable by local denting shops.",
    desc_bn: "সাধারণ মানের রিকন্ডিশনড গ্রেড। দৃশ্যমান স্ক্র্যাচ, ছোট ডেন্ট বা কার্পেটে সামান্য দাগ থাকতে পারে। স্থানীয় ডেন্টিং শপে সহজেই মেরামত করা সম্ভব।"
  },
  "3": { 
    title_en: "Grade 3", 
    title_bn: "গ্রেড ৩", 
    desc_en: "Average condition. Visible scratches and noticeable panel dents present. Requires minor paint touch-ups and extensive detailing.",
    desc_bn: "সাধারণ মানের নিচে। বডিতে দৃশ্যমান স্ক্র্যাচ এবং বড় ডেন্ট রয়েছে। সামান্য ডেন্ট-পেইন্ট এবং ভালো ডিটেইলিং-এর কাজ প্রয়োজন।"
  },
  "R": { 
    title_en: "Grade R / RA", 
    title_bn: "গ্রেড R / RA", 
    desc_en: "Repaired/Restored vehicle (Accident history). Car suffered collision damage in Japan but was fully repaired by manufacturer-certified standards. Look out for chassis frame markings!",
    desc_bn: "মেরামত করা গাড়ি (অ্যাক্সিডেন্ট হিস্ট্রি)। জাপানে ক্ষতিগ্রস্ত হওয়ার পর প্রস্তুতকারকের মানদণ্ডে সম্পূর্ণ মেরামত করা গাড়ি। চেসিস ফ্রেমের মার্কিংগুলো ভালোভাবে দেখে নিন!"
  },
  "XX": { 
    title_en: "Grade XX", 
    title_bn: "গ্রেড XX", 
    desc_en: "Unrepaired damaged vehicle. Heavy collision panel damages. Typically bought by salvage yards or parts suppliers.",
    desc_bn: "মেরামতহীন ক্ষতিগ্রস্ত গাড়ি। ভারী সংঘর্ষের ফলে বডি প্যানেল ক্ষতিগ্রস্ত। সাধারণত পার্টস বা স্ক্র্যাপ হিসেবে বিক্রির জন্য উপযুক্ত।"
  }
};

const AUCTION_SHEET_SYMBOLS = {
  "none": "No additional inspector map symbols selected.",
  "A": {
    name_en: "A (Scratch)",
    name_bn: "A (আঁচড় / স্ক্র্যাচ)",
    levels_en: {
      1: "Hairline scratch. Can be easily removed via simple detailing compound buffing.",
      2: "Noticeable scratch, but does not penetrate the prime paint clear-coat. Recommended touchup.",
      3: "Deep, long scratch penetrating into the primary paint. Requires spray touch-up.",
      4: "Severe scraping. Metal panel underneath is exposed. High risk of corrosion if untreated."
    },
    levels_bn: {
      1: "সামান্য চুলের মতো আঁচড়। পলিশ বা ডিটেইলিং বাফিং করলেই দূর হয়ে যায়।",
      2: "দৃশ্যমান স্ক্র্যাচ, তবে প্রাইমারি পেইন্ট ভেদ করেনি। টাচ-আপ করার পরামর্শ দেওয়া হলো।",
      3: "গভীর ও দীর্ঘ আঁচড় যা প্রাইমারি পেইন্ট ভেদ করেছে। স্প্রে টাচ-আপ প্রয়োজন।",
      4: "গুরুতর স্ক্র্যাচ। নিচে মেটাল শিট বের হয়ে গেছে। প্রলেপ না দিলে মরিচা পড়ার উচ্চ ঝুঁকি রয়েছে।"
    }
  },
  "U": {
    name_en: "U (Dent)",
    name_bn: "U (টোল / ডেন্ট)",
    levels_en: {
      1: "Tiny dimple dent, smaller than a coin. Barely visible unless inspected at an angle.",
      2: "Small dent. Visible to the naked eye. Can be easily restored using local paintless dent repair (PDR).",
      3: "Medium creased dent. Requires professional panel pulling and block sanding.",
      4: "Severe denting. The panel is structural crumpled. Body shop filler work is mandatory."
    },
    levels_bn: {
      1: "একেবারে ছোট টোল, কয়েনের চেয়েও ছোট। কোনো কোণ থেকে আলোর বিপরীতে না তাকালে বোঝা যায় না।",
      2: "ছোট ডেন্ট। খালি চোখে দৃশ্যমান। লোকাল পেইন্টলেস ডেন্ট রিপেয়ার (PDR) দিয়ে সহজেই ঠিক করা যায়।",
      3: "মাঝারি ধরনের টোল। প্রফেশনাল প্যানেল পুলিং এবং স্যান্ডিং কাজ প্রয়োজন।",
      4: "গুরুতর ডেন্ট। বডি প্যানেল দুমড়ে গেছে। মেটাল শিট ফিলার বা ডেন্টিং-এর কাজ অবশ্যই করতে হবে।"
    }
  },
  "W": {
    name_en: "W (Repair / Wavy Paint)",
    name_bn: "W (মেরামত / ঢেউখেলানো পেইন্ট)",
    levels_en: {
      1: "Extremely high-quality Japanese repair. Paint is wavy but matches factory texture under standard light.",
      2: "Slightly visible wave repair. Minor color mismatch can be seen under close inspection.",
      3: "Poor wave repair. Heavy body filler compound detected underneath panel. Prone to cracking.",
      4: "Extensive panels repair. Thick bondo compound and mismatched respray clearly visible."
    },
    levels_bn: {
      1: "খুবই ভালো মানের জাপানি মেরামত। পেইন্ট কিছুটা ঢেউখেলানো হলেও কারখানার পেইন্টের সাথে মিলে যায়।",
      2: "সামান্য দৃশ্যমান ঢেউখেলানো ভাব। খুব কাছে থেকে দেখলে রঙের সামান্য অমিল চোখে পড়তে পারে।",
      3: "নিম্নমানের মেরামত। প্যানেলের নিচে অতিরিক্ত বডি ফিলার ব্যবহার করা হয়েছে। ফাটল ধরার ঝুঁকি আছে।",
      4: "ব্যাপক মেরামত ও রি-স্প্রে। অতিরিক্ত ফিলার ও অসামঞ্জস্যপূর্ণ রি-স্প্রে স্পষ্টভাবে দৃশ্যমান।"
    }
  },
  "S": {
    name_en: "S (Rust)",
    name_bn: "S (মরিচা / রাস্ট)",
    levels_en: {
      1: "Underbody pin-head surface rust. Normal for vehicles originating from cold Japanese snowy areas.",
      2: "Visible rust spots forming on under-chassis. Strongly recommend anti-rust undercoating immediately.",
      3: "Deep structural under-car rust. Demands grinding and active rust-converter coating.",
      4: "Severe sheet metal rust holes. Avoid import unless pre-negotiated for scrap salvage."
    },
    levels_bn: {
      1: "নিচের অংশে পিন-হেড পরিমাণ মরিচা। জাপানের তুষারপাত প্রবণ এলাকার গাড়িতে এটি স্বাভাবিক।",
      2: "নিচের চ্যাসিসে দৃশ্যমান মরিচা তৈরি হচ্ছে। দ্রুত অ্যান্টি-রাস্ট আন্ডারকোট করিয়ে নেওয়ার পরামর্শ রইল।",
      3: "চ্যাসিসের গভীরে মরিচা। গ্রাইন্ডিং করে রাস্ট-কনভার্টার প্রলেপ দেওয়া প্রয়োজন।",
      4: "গুরুতর মরিচাজনিত ফুটো। পার্টস বা স্ক্র্যাপ হিসেবে ছাড়া এ ধরনের গাড়ি আমদানি এড়িয়ে চলুন।"
    }
  },
  "C": {
    name_en: "C (Corrosion)",
    name_bn: "C (ক্ষয় / করোসন)",
    levels_en: {
      1: "Minor localized under-chassis scale rust. Paint is bubbling slightly near mounting brackets.",
      2: "Rust corrosion eating panel corners. Demands prompt sandblast grinding.",
      3: "Advanced structural oxidation. Suspension mounting brackets show structural deterioration.",
      4: "Severe frame corrosion. Structural integrity compromised. Safety hazard."
    },
    levels_bn: {
      1: "নিচের চ্যাসিসে সামান্য ক্ষয়। মাউন্টিং ব্র্যাকেটের কাছে পেইন্ট বুদবুদ হয়ে ফুলে উঠছে।",
      2: "প্যানেলের কোণায় ক্ষয়। দ্রুত স্যান্ডব্লাস্ট গ্রাইন্ডিং করা প্রয়োজন।",
      3: "চ্যাসিস কাঠামোর মারাত্মক অক্সিডেশন। সাসপেনশন মাউন্টিং ব্র্যাকেট দুর্বল হয়ে পড়েছে।",
      4: "গুরুতর ক্ষয় ও জং। চ্যাসিস ফ্রেমের স্থায়িত্ব নষ্ট হয়েছে। এটি চালানো খুবই ঝুঁকিপূর্ণ।"
    }
  },
  "X": {
    name_en: "X (Needs Replacement)",
    name_bn: "X (প্যানেল প্রতিস্থাপন প্রয়োজন)",
    levels_en: {
      1: "Panel has major structural tearing or deep damage that cannot be safely dent-pulled. Needs a complete new panel.",
      2: "Panel has major structural tearing or deep damage that cannot be safely dent-pulled. Needs a complete new panel.",
      3: "Panel has major structural tearing or deep damage that cannot be safely dent-pulled. Needs a complete new panel.",
      4: "Panel has major structural tearing or deep damage that cannot be safely dent-pulled. Needs a complete new panel."
    },
    levels_bn: {
      1: "প্যানেল মারাত্মকভাবে ক্ষতিগ্রস্ত যা মেরামত করা সম্ভব নয়। এটি সম্পূর্ণ নতুন প্যানেল দিয়ে বদলাতে হবে।",
      2: "প্যানেল মারাত্মকভাবে ক্ষতিগ্রস্ত যা মেরামত করা সম্ভব নয়। এটি সম্পূর্ণ নতুন প্যানেল দিয়ে বদলাতে হবে।",
      3: "প্যানেল মারাত্মকভাবে ক্ষতিগ্রস্ত যা মেরামত করা সম্ভব নয়। এটি সম্পূর্ণ নতুন প্যানেল দিয়ে বদলাতে হবে।",
      4: "প্যানেল মারাত্মকভাবে ক্ষতিগ্রস্ত যা মেরামত করা সম্ভব নয়। এটি সম্পূর্ণ নতুন প্যানেল দিয়ে বদলাতে হবে।"
    }
  },
  "XX": {
    name_en: "XX (Panel Replaced)",
    name_bn: "XX (প্যানেল প্রতিস্থাপন করা হয়েছে)",
    levels_en: {
      1: "Panel has already been replaced with an OEM part during Japanese service repairs. (Common on front fenders).",
      2: "Panel has already been replaced with an OEM part during Japanese service repairs. (Common on front fenders).",
      3: "Panel has already been replaced with an OEM part during Japanese service repairs. (Common on front fenders).",
      4: "Panel has already been replaced with an OEM part during Japanese service repairs. (Common on front fenders)."
    },
    levels_bn: {
      1: "জাপানেই সার্ভিসিংয়ের সময় প্যানেলটি অরিজিনাল OEM পার্টস দিয়ে বদলানো হয়েছে (যেমন: সামনের মাডগার্ড)।",
      2: "জাপানেই সার্ভিসিংয়ের সময় প্যানেলটি অরিজিনাল OEM পার্টস দিয়ে বদলানো হয়েছে (যেমন: সামনের মাডগার্ড)।",
      3: "জাপানেই সার্ভিসিংয়ের সময় প্যানেলটি অরিজিনাল OEM পার্টস দিয়ে বদলানো হয়েছে (যেমন: সামনের মাডগার্ড)।",
      4: "জাপানেই সার্ভিসিংয়ের সময় প্যানেলটি অরিজিনাল OEM পার্টস দিয়ে বদলানো হয়েছে (যেমন: সামনের মাডগার্ড)।"
    }
  }
};

// 5.5 PREMIUM DYNAMIC CAR BLOG DATASET [NEW]
const BLOG_POSTS = [
  {
    id: "blog-1",
    title_en: "Dhaka to Cox's Bazar EV Roadtrip Guide: Charging & Route Planning",
    title_bn: "ঢাকা থেকে কক্সবাজার ইভি রোড ট্রিপ গাইড: চার্জিং ও রুট প্ল্যানিং",
    summary_en: "Can you actually drive an electric vehicle from Dhaka to Cox's Bazar? We outline the active fast charging hubs, optimal highway speeds, and highway mileage tips.",
    summary_bn: "আপনি কি সত্যিই ঢাকা থেকে কক্সবাজারে একটি ইলেকট্রিক গাড়ি চালাতে পারবেন? আমরা সচল ফাস্ট চার্জিং স্টেশন, আদেশ গতি এবং হাইওয়েতে রেঞ্জ বাড়ানোর টিপসগুলো তুলে ধরছি।",
    content_en: "Yes, you can! With the rapid expansion of highway DC fast chargers, driving your BYD Seal or Tesla Model Y from Dhaka to Cox's Bazar is now fully viable. The journey spans roughly 400 km. Your first critical stop is the Comilla Highway Fast Charger (approx. 100 km). Charge for 20 minutes while enjoying a quick snack. Next, stop at Chittagong Outer Ring Road Charger for a top-up. Keep your speed around 80-90 km/h on the tollways for maximum range efficiency. Ensure AC is on Eco mode to save 8-10% battery life.",
    content_bn: "হ্যাঁ, আপনি পারবেন! হাইওয়ে ডিসি ফাস্ট চার্জারের দ্রুত সম্প্রসারণের সাথে, ঢাকা থেকে কক্সবাজারে আপনার বিওয়াইডি সিল বা টেসলা মডেল ওয়াই ড্রাইভ করা এখন পুরোপুরি বাস্তবসম্মত। এই যাত্রা প্রায় ৪০০ কিলোমিটার। আপনার প্রথম গুরুত্বপূর্ণ স্টপ হলো কুমিল্লা হাইওয়ে ফাস্ট চার্জার (প্রায় ১০০ কিমি)। সেখানে ২০ মিনিট চার্জ দিয়ে একটি কুইক স্ন্যাক্স উপভোগ করুন। এরপর, চট্টগ্রাম আউটার রিং রোড চার্জারে টপ-আপ করুন। সর্বোচ্চ রেঞ্জ দক্ষতার জন্য এক্সপ্রেসওয়েতে গতি ৮০-৯০ কিমি/ঘণ্টার কাছাকাছি রাখুন। ৮-১০% ব্যাটারি বাঁচাতে এসি ইকো মোডে রাখুন।",
    image: "https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&q=80&w=600",
    category_en: "Road Trip",
    category_bn: "রোড ট্রিপ",
    author_en: "Sajid Al-Mahi",
    author_bn: "সাজিদ আল-মাহি",
    date_en: "May 18, 2026",
    date_bn: "১৮ মে, ২০২৬",
    readTime_en: "5 min read",
    readTime_bn: "৫ মিনিট পাঠ"
  },
  {
    id: "blog-2",
    title_en: "Hybrid Battery Maintenance in Extreme 40°C Dhaka Summer Heat",
    title_bn: "তীব্র ৪০ ডিগ্রি ঢাকার গরমে হাইব্রিড ব্যাটারির সঠিক রক্ষণাবেক্ষণ",
    summary_en: "Dhaka summers are brutal. Learn how extreme temperatures affect your Toyota nickel-metal hydride (NiMH) or lithium hybrid batteries, and how to keep them cool.",
    summary_bn: "ঢাকার গ্রীষ্মকাল অত্যন্ত তীব্র। চরম তাপমাত্রা কীভাবে আপনার টয়োটার নিকেল-মেটাল হাইড্রাইড বা লিথিয়াম হাইব্রিড ব্যাটারিকে প্রভাবিত করে এবং কীভাবে তা ঠাণ্ডা রাখবেন তা জানুন।",
    content_en: "High temperatures are the silent killer of hybrid battery packs. When the ambient temperature hits 40°C in Dhaka gridlocks, your hybrid's battery cooling fan under the rear seat works at 100% capacity. If the dust filter is clogged with lint, air flow is restricted, leading to overheating, cell degradation, and active dashboard warning lights (ABS/VSC). Tip 1: Clean the hybrid battery cooling vent filter every 5,000 km. Tip 2: Avoid parking under direct sunlight. Tip 3: Keep your cabin cooling active; a cool cabin means a cool battery pack since it draws cabin air for ventilation.",
    content_bn: "অতিরিক্ত গরম তাপমাত্রা হাইব্রিড ব্যাটারি প্যাকের নীরব ঘাতক। যখন ঢাকার তীব্র জ্যামে তাপমাত্রা ৪০ ডিগ্রি ছুঁয়ে যায়, তখন আপনার হাইব্রিড গাড়ির পেছনের সিটের নিচের কুলিং ফ্যানটি ১০০% ক্ষমতায় কাজ করে। যদি এর ডাস্ট ফিল্টারটি ময়লা জমে বন্ধ হয়ে থাকে, তবে বাতাস চলাচল বাধাগ্রস্ত হয়, যা অতিরিক্ত গরম হওয়া, সেলের ক্ষতি এবং ড্যাশবোর্ডে ওয়ার্নিং লাইটের কারণ হতে পারে। টিপ ১: প্রতি ৫,০০০ কিমিতে ব্যাটারির কুলিং ভেন্ট ফিল্টার পরিষ্কার করুন। টিপ ২: সরাসরি রোদে পার্কিং এড়িয়ে চলুন। টিপ ৩: কেবিনের এসি সচল রাখুন; একটি ঠাণ্ডা কেবিন মানে একটি ঠাণ্ডা ব্যাটারি প্যাক, কারণ এটি কেবিনের ঠাণ্ডা বাতাস টেনে নেয়।",
    image: "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&q=80&w=600",
    category_en: "Maintenance",
    category_bn: "রক্ষণাবেক্ষণ",
    author_en: "Dr. Imtiaz Ahmed",
    author_bn: "ডাঃ ইমতিয়াজ আহমেদ",
    date_en: "May 12, 2026",
    date_bn: "১২ মে, ২০২৬",
    readTime_en: "4 min read",
    readTime_bn: "৪ মিনিট পাঠ"
  },
  {
    id: "blog-3",
    title_en: "Reconditioned NBR Car Duty Policies & Yellow Book Taxes Explained",
    title_bn: "রিকন্ডিশন্ড গাড়ির শুল্ক নীতিমালা এবং রাজস্ব বোর্ডের কাস্টমস ট্যাক্স ব্যাখ্যা",
    summary_en: "Decoding the National Board of Revenue's (NBR) latest import duty policies, depreciation schedules for 1-5 year old Japanese cars, and yellow book yellow values.",
    summary_bn: "জাতীয় রাজস্ব বোর্ডের (NBR) সর্বশেষ গাড়ি আমদানি শুল্ক নীতিমালা, ১-৫ বছরের জাপানি গাড়ির অবমূল্যায়ন (Depreciation) এবং কাস্টমসের ইয়েলো বুক মূল্যায়ন পদ্ধতি ডিকোড করা হলো।",
    content_en: "Importing a reconditioned vehicle from USS Tokyo or CAA Japan requires understanding NBR's complex assessment system. NBR doesn't calculate tax on your purchase invoice. They use the 'Yellow Book' assessed values. Reconditioned cars enjoy depreciation write-offs: 10% for 1 year old, 25% for 3 years, and up to 35% for 5-year-old cars. Hybrids between 1001-1500cc have a subsidized duty rate compared to standard fossil fuel vehicles. However, a major AIT is levied every year on engine capacity during fitness renewals (৳25,000 up to 1500cc, rising to ৳75,000 for 2500cc).",
    content_bn: "টোকিও বা সিএএ জাপান থেকে রিকন্ডিশন্ড গাড়ি আমদানির জন্য রাজস্ব বোর্ডের কাস্টমস মূল্যায়ন প্রক্রিয়া বোঝা অত্যন্ত জরুরি। রাজস্ব বোর্ড আপনার কেনা ইনভয়েসের ওপর ট্যাক্স ধরে না; তারা 'ইয়েলো বুক' নির্ধারিত মূল্য ব্যবহার করে। রিকন্ডিশন্ড গাড়িগুলো বছর অনুযায়ী অবমূল্যায়নের সুবিধা পায়: ১ বছরের জন্য ১০%, ৩ বছরের জন্য ২৫% এবং ৫ বছরের গাড়ির জন্য ৩৫% পর্যন্ত অবমূল্যায়ন। ১০০১-১৫০০ সিসির হাইব্রিড গাড়িগুলোতে তুলনামূলক কম শুল্ক দিতে হয়। তবে বার্ষিক ফিটনেস নবায়নের সময় বড় অংকের অগ্রিম আয়কর (AIT) দিতে হয় (১৫০০ সিসি পর্যন্ত ২৫,০০০ টাকা, যা ২৫০০ সিসির জন্য ৭৫,০০০ টাকায় পৌঁছায়)।",
    image: "https://images.unsplash.com/photo-1563720223185-11003d516935?auto=format&fit=crop&q=80&w=600",
    category_en: "Policies",
    category_bn: "নীতিমালা",
    author_en: "Niaz Morshed",
    author_bn: "নিয়াজ মোর্শেদ",
    date_en: "May 05, 2026",
    date_bn: "৫ মে, ২০২৬",
    readTime_en: "6 min read",
    readTime_bn: "৬ মিনিট পাঠ"
  },
  {
    id: "blog-4",
    title_en: "Public EV Charging Etiquette: A Guide for Dhaka's Hubs",
    title_bn: "পাবলিক ইভি চার্জিং শিষ্টাচার: ঢাকার হাবসমূহের জন্য গাইড",
    summary_en: "With public EV chargers popping up across Tejgaon and Purbachal, practicing proper etiquette is crucial for smooth charging experiences.",
    summary_bn: "তেজগাঁও এবং পূর্বাচলে নতুন ইভি চার্জার চালুর সাথে সাথে, নির্বিঘ্ন চার্জিং অভিজ্ঞতার জন্য সঠিক শিষ্টাচার অনুসরণ করা অত্যন্ত গুরুত্বপূর্ণ।",
    content_en: "As the EV community grows in Dhaka, mutual respect at public charging hubs is vital. First rule: Do not park at a charging bay if you are not actively charging (often called 'ICE-ing' when fossil fuel cars do it, or just blocking when done charging). Second rule: Unplug and move your car immediately once you hit 80% charge. DC fast charging slows down significantly after 80%, so leaving your car plugged in blocks others who need it urgently. Third rule: Keep the charging cable neatly coiled after use to prevent safety hazards and cable damage.",
    content_bn: "ঢাকায় ইভি কমিউনিটি বড় হওয়ার সাথে সাথে, চার্জিং হাবগুলোতে পারস্পরিক সম্মান প্রদর্শন গুরুত্বপূর্ণ। প্রথম নিয়ম: আপনি যদি সক্রিয়ভাবে চার্জ না করেন, তবে চার্জিং বে-তে গাড়ি পার্ক করবেন না। দ্বিতীয় নিয়ম: আপনার গাড়ির চার্জ ৮০% হয়ে গেলে সাথে সাথে গাড়িটি সরিয়ে নিন। ৮০% চার্জের পর ডিসি চার্জার অনেক ধীর গতিতে কাজ করে, তাই গাড়ি ফেলে রাখলে অন্যদের অসুবিধা হয়। তৃতীয় নিয়ম: ব্যবহারের পর চার্জিং ক্যাবলটি গুছিয়ে রাখুন যাতে ক্যাবলের ক্ষতি না হয় ও কেউ হোঁচট না খায়।",
    image: "https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?auto=format&fit=crop&q=80&w=600",
    category_en: "Road Trip",
    category_bn: "রোড ট্রিপ",
    author_en: "Farhan Tanvir",
    author_bn: "ফারহান তানভীর",
    date_en: "June 02, 2026",
    date_bn: "২ জুন, ২০২৬",
    readTime_en: "4 min read",
    readTime_bn: "৪ মিনিট পাঠ"
  },
  {
    id: "blog-5",
    title_en: "Solar Canopy Integration: Maximizing Range via Rooftops in BD",
    title_bn: "সোলার ক্যানোপি স্থাপন: বাংলাদেশে গাড়ির ছাদ থেকে রেঞ্জ বৃদ্ধির উপায়",
    summary_en: "Is solar canopy integration worth it under Bangladesh's sunny skies? We calculate the energy yield and range offsets.",
    summary_bn: "বাংলাদেশের রৌদ্রোজ্জ্বল আবহাওয়ায় সোলার ক্যানোপি স্থাপন কি সত্যিই সাশ্রয়ী? আমরা এর শক্তি উৎপাদন ও সম্ভাব্য মাইলেজ বৃদ্ধির হিসেব তুলে ধরেছি।",
    content_en: "With abundant sunlight throughout the year, installing solar panel canopies on carports or integrating PV roofs on vehicles is gaining interest. On a typical sunny Dhaka afternoon, a 300W high-efficiency monocrystalline solar roof canopy can generate roughly 1.2 to 1.5 kWh of clean energy over 5 hours of outdoor parking. This translates to about 8-10 km of free driving range daily. While this seems modest, it completely offsets the range drain from standby power draw and sentry modes, while keeping hybrid battery starter systems perfectly topped up.",
    content_bn: "সারা বছর প্রচুর সূর্যালোক থাকায়, গাড়ির গ্যারেজে সোলার প্যানেল ক্যানোপি স্থাপন বা গাড়ির ছাদে পিভি প্যানেল যুক্ত করা নিয়ে আগ্রহ বাড়ছে। ঢাকার একটি রৌদ্রোজ্জ্বল দুপুরে, ৩০০ ওয়াটের একটি সোলার ক্যানোপি থেকে ৫ ঘণ্টায় প্রায় ১.২ থেকে ১.৫ কিলোওয়াট বিদ্যুৎ উৎপাদন করা সম্ভব। এর ফলে দৈনিক প্রায় ৮-১০ কিমি বাড়তি রেঞ্জ পাওয়া যায়। এটি শুনতে সামান্য মনে হলেও, স্ট্যান্ডবাই পাওয়ার ড্রেন এবং সেন্ট্রি মোডের ব্যাটারি ক্ষয়কে এটি সম্পূর্ণ পুষিয়ে দেয়।",
    image: "https://images.unsplash.com/photo-1509391366360-2e959784a276?auto=format&fit=crop&q=80&w=600",
    category_en: "Maintenance",
    category_bn: "রক্ষণাবেক্ষণ",
    author_en: "Engr. Rafid Rahman",
    author_bn: "ইঞ্জি. রাফিদ রহমান",
    date_en: "June 10, 2026",
    date_bn: "১০ জুন, ২০২৬",
    readTime_en: "5 min read",
    readTime_bn: "৫ মিনিট পাঠ"
  },
  {
    id: "blog-6",
    title_en: "LFP vs NMC Battery Chemistry: Which Suits Dhaka Traffic Best?",
    title_bn: "এলএফপি বনাম এনএমসি ব্যাটারি প্রযুক্তি: ঢাকার ট্রাফিকের জন্য কোনটি সেরা?",
    summary_en: "Comparing Lithium Iron Phosphate (LFP) and Nickel Manganese Cobalt (NMC) battery chemistries on longevity, heat tolerance, and safety in BD.",
    summary_bn: "স্থায়িত্ব, তাপ সহনশীলতা এবং নিরাপত্তার নিরিখে লিথিয়াম আয়রন ফসফেট (LFP) এবং নিকেল ম্যাঙ্গানিজ কোবাল্ট (NMC) ব্যাটারির তুলনামূলক বিশ্লেষণ।",
    content_en: "EV buyers in Bangladesh are faced with choosing between LFP and NMC battery packs. LFP batteries (used in BYD Seal Dynamic and Atto 3) are extremely safe, have longer cycle lives (up to 3000+ charges), and tolerate high heat with minimal degradation, making them perfect for Dhaka's bumper-to-bumper 40°C summer commutes. NMC batteries (found in Teslas and Audis) offer higher energy density and longer initial range but degrade faster if charged to 100% daily and are more sensitive to high temperatures. LFP represents the most sensible long-term choice for typical urban city driving in BD.",
    content_bn: "বাংলাদেশে ইভি ক্রেতারা প্রায়শই LFP ও NMC ব্যাটারির মধ্যে দ্বিধায় পড়েন। LFP ব্যাটারি (যেমন বিওয়াইডি সিলের ব্লেড ব্যাটারি) অত্যন্ত নিরাপদ, দীর্ঘস্থায়ী (৩০০০+ চার্জ সাইকেল) এবং অতিরিক্ত গরম সহ্য করতে পারে, যা ঢাকার ৪০ ডিগ্রি গরমে জ্যামের জন্য আদর্শ। অন্যদিকে NMC ব্যাটারি (যেমন টেসলা বা অডি) বেশি রেঞ্জ দিলেও নিয়মিত ১০০% চার্জ করলে দ্রুত কার্যক্ষমতা হারায় এবং গরমের প্রতি বেশি সংবেদনশীল। দীর্ঘমেয়াদী স্থায়িত্বের জন্য LFP-ই ঢাকার রাস্তার জন্য সেরা পছন্দ।",
    image: "https://images.unsplash.com/photo-1558441719-ff34b0524a24?auto=format&fit=crop&q=80&w=600",
    category_en: "Maintenance",
    category_bn: "রক্ষণাবেক্ষণ",
    author_en: "Tasnim Chowdhury",
    author_bn: "তাসনিম চৌধুরী",
    date_en: "June 14, 2026",
    date_bn: "১৪ জুন, ২০২৬",
    readTime_en: "6 min read",
    readTime_bn: "৬ মিনিট পাঠ"
  },
  {
    id: "blog-7",
    title_en: "Navigating NBR Import Policies for Hybrid & Electric Vehicles (2026)",
    title_bn: "হাইব্রিড ও ইলেকট্রিক গাড়ি আমদানিতে রাজস্ব বোর্ডের শুল্ক নীতিমালা (২০২৬)",
    summary_en: "Understand NBR's latest duty slabs, green tax incentives, and registration rebates available for eco-friendly vehicle importers in Bangladesh.",
    summary_bn: "বাংলাদেশী কাস্টমস ও রাজস্ব বোর্ডের সর্বশেষ ডিউটি স্ল্যাব, সবুজ ট্যাক্স প্রণোদনা এবং পরিবেশবান্ধব গাড়ি আমদানিকারকদের জন্য রেজিস্ট্রেশন সুবিধা জানুন।",
    content_en: "The National Board of Revenue (NBR) continues to adjust customs duties to promote eco-friendly transport. Currently, battery electric vehicles (BEVs) enjoy a reduced customs duty slab compared to standard petrol engines of equivalent horsepower. For reconditioned hybrids, the duty calculation depends heavily on the engine capacity (CC), with a significant discount up to 1500cc. However, beware of annual Advanced Income Tax (AIT) fees, which are calculated on CC for hybrids but are heavily subsidized for EVs under 150 kW, making full EVs increasingly attractive financially over a 5-year ownership period.",
    content_bn: "পরিবেশবান্ধব যানবাহন উৎসাহিত করতে জাতীয় রাজস্ব বোর্ড (NBR) শুল্ক কাঠামো নিয়মিত সমন্বয় করছে। বর্তমানে, সমপরিমাণ ক্ষমতার অকটেন গাড়ির তুলনায় ইলেকট্রিক গাড়িতে (BEV) অনেক কম শুল্ক দিতে হয়। রিকন্ডিশন্ড হাইব্রিডের ক্ষেত্রে ১৫০০ সিসি পর্যন্ত শুল্ক ছাড় অনেক বেশি। তবে বার্ষিক ফিটনেস নবায়নের ক্ষেত্রে অগ্রিম আয়কর (AIT) সিসি অনুযায়ী বেশি হলেও, ১৫০ কিলোওয়াটের নিচের ইভিগুলোর জন্য এটি অনেক কম, যা ৫ বছর মেয়াদে ইভি ব্যবহারকে অর্থনৈতিকভাবে সাশ্রয়ী করে তোলে।",
    image: "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&q=80&w=600",
    category_en: "Policies",
    category_bn: "নীতিমালা",
    author_en: "Niaz Morshed",
    author_bn: "নিয়াজ মোর্শেদ",
    date_en: "June 19, 2026",
    date_bn: "১৯ জুন, ২০২৬",
    readTime_en: "5 min read",
    readTime_bn: "৫ মিনিট পাঠ"
  }
];

// 6. DYNAMIC STATE VARIABLES
let currentTaxType = "EV";
let currentBrtaType = "EV";
let currentAuctionLevel = 1;
let currentSimTraffic = "express";
let currentSimAc = "eco";

// Initialize App on DOM Load
document.addEventListener("DOMContentLoaded", () => {
  setupNavigation();
  setupSliders();
  setupShowroomFilters();
  setupBlogSearch();
  
  // Sync inputs with loaded/saved global rates
  document.getElementById("fuelPrice").value = GLOBAL_MARKET_RATES.octanePrice;
  document.getElementById("electricityTariff").value = GLOBAL_MARKET_RATES.dpdcRate.toFixed(2);
  
  calculateRunningSavings(); // Initial running cost calculation
  renderCommunityFeed();
  renderDirectory(DIRECTORY_PLACES);
  setupDirectorySearch();

  // Populate dynamic options inside simulator dropdown
  populateSimulatorCars();
  runRangeSimulation();
  
  // Set initial settings drawer inputs
  document.getElementById("marketUsdRate").value = GLOBAL_MARKET_RATES.usdRate;
  document.getElementById("marketOctaneRate").value = GLOBAL_MARKET_RATES.octanePrice;
  document.getElementById("marketDpdcRate").value = GLOBAL_MARKET_RATES.dpdcRate.toFixed(2);

  // Sync the homeRateBadge with current octane rate
  document.getElementById("homeRateBadge").textContent = `Dhaka: ৳${GLOBAL_MARKET_RATES.octanePrice}/L`;

  // Trigger initial costs with loaded rates
  const initialDist = parseInt(document.getElementById("widgetDistance").value) || 1500;
  updateWidgetCost(initialDist);

  // Initialize theme mode
  const savedMode = (function(k){try{return localStorage.getItem(k);}catch(e){return null;}})("themeMode") || "dark";
  const sel = document.getElementById("themeModeSel");
  if (sel) sel.value = savedMode;
  changeThemeMode(savedMode);

  // Initialize accent color
  const savedAccent = (function(k){try{return localStorage.getItem(k);}catch(e){return null;}})("accentColor") || "neon";
  setAccentColor(savedAccent);

  // Initialize Privacy and Changelog
  initPrivacyBanner();
  initChangelogModal();

  // Apply multilingual translations immediately on startup
  applyTranslations();
});

// ==========================================
// MULTILINGUAL BILINGUAL CONTROLLER ENGINE [NEW]
// ==========================================
function getTranslation(key) {
  if (TRANSLATIONS[currentLanguage] && TRANSLATIONS[currentLanguage][key]) {
    return TRANSLATIONS[currentLanguage][key];
  }
  if (TRANSLATIONS['en'] && TRANSLATIONS['en'][key]) {
    return TRANSLATIONS['en'][key];
  }
  return key;
}

function toggleLanguage() {
  currentLanguage = currentLanguage === "en" ? "bn" : "en";
  (function(k,v){try{localStorage.setItem(k,v);}catch(e){}})("language", currentLanguage);
  applyTranslations();
}

function applyTranslations() {
  // 1. Update Lang Switcher Pill button text
  const langToggle = document.getElementById("langToggle");
  if (langToggle) {
    langToggle.textContent = currentLanguage === "en" ? "বাং" : "EN";
    if (currentLanguage === "bn") {
      langToggle.classList.add("active-lang");
    } else {
      langToggle.classList.remove("active-lang");
    }
  }

  // 2. Translate static DOM nodes matching data-i18n
  const elements = document.querySelectorAll("[data-i18n]");
  elements.forEach(el => {
    const key = el.getAttribute("data-i18n");
    if (TRANSLATIONS[currentLanguage] && TRANSLATIONS[currentLanguage][key]) {
      const translation = TRANSLATIONS[currentLanguage][key];
      if (el.tagName === "INPUT" || el.tagName === "TEXTAREA") {
        el.placeholder = translation;
      } else {
        el.innerHTML = translation;
      }
    }
  });

  // Keep state translation of HUD button correct
  const btnStartHud = document.getElementById("btnStartHud");
  if (btnStartHud) {
    if (isHudRunning) {
      btnStartHud.innerText = getTranslation("hud_stop_btn");
    } else {
      btnStartHud.innerText = getTranslation("hud_start_btn");
    }
  }

  // Keep state translation of Engine Status correct
  const engineStatus = document.getElementById("engineStatus");
  if (engineStatus) {
    if (!isEngineRunning) {
      engineStatus.innerText = getTranslation("sound_status_off");
    } else if (throttleVal > 0.1) {
      engineStatus.innerText = getTranslation("sound_status_rev");
    } else {
      engineStatus.innerText = getTranslation("sound_status_idle");
    }
  }

  // 3. Re-render dynamic loops using translated properties
  renderShowroom(getActiveShowroomFilter());
  renderBlog();
  renderCommunityFeed();
  
  // Re-filter directory to maintain search states while swapping languages
  const activeDirChip = document.querySelector("#directoryFilterBadges .dir-badge.active");
  const dirType = activeDirChip ? (activeDirChip.getAttribute("data-args") || activeDirChip.getAttribute("data-type") || "all") : "all";
  filterDirectory(dirType, activeDirChip || document.querySelector("#directoryFilterBadges .dir-badge"));

  // Re-populate and run range calculations
  populateSimulatorCars();
  runRangeSimulation();
  
  // Update savings calculator widget
  const distWidget = parseInt(document.getElementById("widgetDistance").value) || 1500;
  window.updateWidgetCost(distWidget);

  // Translate dynamic calculators
  if (typeof calculateBrtaFees === "function") calculateBrtaFees();
  if (typeof decodeAuctionSheet === "function") decodeAuctionSheet();
  if (typeof initHighwaySim === "function") initHighwaySim();
  if (typeof initCompareDeck === "function") initCompareDeck();

  // Synchronize highway slider labels on language toggle
  const trafficSlider = document.getElementById("hwTrafficSlider");
  if (trafficSlider && typeof updateHwTrafficLabel === "function") updateHwTrafficLabel(parseInt(trafficSlider.value) || 0);
  const rainSlider = document.getElementById("hwRainSlider");
  if (rainSlider && typeof updateHwRainLabel === "function") updateHwRainLabel(parseInt(rainSlider.value) || 0);

  // Re-render comparison slots in correct language if populated
  ['A', 'B'].forEach(l => {
    const slot = document.getElementById(`compareSlot${l}`);
    if (slot && slot.classList.contains('filled') && slot.dataset.carId) {
      const v = SHOWROOM_VEHICLES.find(x => x.id === slot.dataset.carId);
      const sc = slot.querySelector('.slot-content');
      if (v && sc) {
        sc.innerHTML = `
          <img src="${v.image}" alt="${currentLanguage === 'en' ? v.name_en : v.name_bn}">
          <h4>${currentLanguage === 'en' ? v.name_en : v.name_bn}</h4>
          <p>৳ ${getLandedPriceValue(v.baseCnfUsd, v.type).toLocaleString()}</p>
        `;
      }
    }
  });

  if (typeof checkComparison === "function") checkComparison();

  // Re-render active modal if currently open during language toggle
  if (currentOpenCarId && document.getElementById("carModal")?.classList.contains("active-modal")) {
    openCarModal(currentOpenCarId);
  }
  if (currentOpenBlogId && document.getElementById("blogModal")?.classList.contains("active-modal")) {
    openBlogModal(currentOpenBlogId);
  }
}

function getActiveShowroomFilter() {
  const activeChip = document.querySelector(".filter-chip.active");
  return activeChip ? activeChip.getAttribute("data-filter") : "all";
}

// ==========================================
// NAVIGATION CONTROLLERS
// ==========================================
function setupNavigation() {
  const navItems = document.querySelectorAll(".nav-item");
  navItems.forEach(item => {
    item.addEventListener("click", () => {
      // Remove active states
      navItems.forEach(i => i.classList.remove("active-nav"));
      // Add active state to clicked item
      item.classList.add("active-nav");
    });
  });
}

function switchTab(tabId) {
  // Hide all tab sections
  const sections = document.querySelectorAll(".tab-content");
  sections.forEach(sec => sec.classList.remove("active-tab"));
  
  // Show target tab
  const targetSection = document.getElementById(tabId);
  if (targetSection) {
    targetSection.classList.add("active-tab");
  }
  
  // Update Bottom Nav active states if triggered programmatically
  const navItems = document.querySelectorAll(".nav-item");
  navItems.forEach(item => {
    if (item.getAttribute("data-tab") === tabId) {
      item.classList.add("active-nav");
    } else {
      item.classList.remove("active-nav");
    }
  });

  // Analytics: Tab Visit Tracking
  try {
    let visits = SafeStorage.getJSON("EVBUZ_TAB_VISITS", {});
    visits[tabId] = (visits[tabId] || 0) + 1;
    SafeStorage.setJSON("EVBUZ_TAB_VISITS", visits);
    console.log(`[Analytics] Tab visit logged: "${tabId}" (Total: ${visits[tabId]})`);
  } catch (e) {
    console.error("Error logging tab visits", e);
  }

  // Scroll to top of app
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function switchCalcTab(calcId) {
  // Toggle sub-calculator buttons
  const buttons = document.querySelectorAll(".calc-tab-btn");
  buttons.forEach(btn => btn.classList.remove("active"));
  
  // Activate selected button based on search
  const btn = document.querySelector(`.calc-tab-btn[data-args="${calcId}"]`);
  if (btn) btn.classList.add("active");
  
  // Toggle calculator contents
  const contents = document.querySelectorAll(".calc-tab-content");
  contents.forEach(content => content.classList.remove("active-calc"));
  
  document.getElementById(`calc-${calcId}`).classList.add("active-calc");

  // Hook dynamic actions when tab switches
  if (calcId === "brta") calculateBrtaFees();
  if (calcId === "auction") decodeAuctionSheet();
  if (calcId === "traffic") runRangeSimulation();
}

// ==========================================
// THEME & SETTINGS DRAWER CONTROLLERS (FLEXIBILITY CORNER)
// ==========================================
function toggleTheme() {
  const currentMode = (function(k){try{return localStorage.getItem(k);}catch(e){return null;}})("themeMode") || "dark";
  const newMode = currentMode === "dark" ? "light" : "dark";
  changeThemeMode(newMode);
  
  // Sync select dropdown if it exists
  const sel = document.getElementById("themeModeSel");
  if (sel) sel.value = newMode;
}

function changeThemeMode(mode) {
  const body = document.body;
  (function(k,v){try{localStorage.setItem(k,v);}catch(e){}})("themeMode", mode);
  
  let isLight = false;
  if (mode === "light") {
    isLight = true;
  } else if (mode === "auto") {
    isLight = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches;
  }
  
  if (isLight) {
    body.classList.add("light-theme");
  } else {
    body.classList.remove("light-theme");
  }
  
  updateThemeIcon(isLight);
}

// Watch for system theme changes if on auto mode
if (window.matchMedia) {
  window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', e => {
    const mode = (function(k){try{return localStorage.getItem(k);}catch(e){return null;}})("themeMode") || "auto";
    if (mode === "auto") {
      changeThemeMode("auto");
    }
  });
}

function setAccentColor(color) {
  // Remove existing accent classes
  document.body.classList.remove("theme-accent-neon", "theme-accent-sunset", "theme-accent-emerald", "theme-accent-violet");
  if (color !== 'none') {
    document.body.classList.add(`theme-accent-${color}`);
  }
  (function(k,v){try{localStorage.setItem(k,v);}catch(e){}})("accentColor", color);

  // Update active state on swatches
  document.querySelectorAll(".accent-swatch").forEach(btn => {
    btn.classList.remove("active");
    if (btn.getAttribute("data-args") === color) {
      btn.classList.add("active");
    }
  });
}

function updateThemeIcon(isLight) {
  const themeIcon = document.getElementById("themeIcon");
  if (!themeIcon) return;
  
  if (isLight) {
    // Switch to light mode: Show a glowing sun path inside SVG
    themeIcon.innerHTML = `
      <circle cx="12" cy="12" r="5"/>
      <line x1="12" y1="1" x2="12" y2="3"/>
      <line x1="12" y1="21" x2="12" y2="23"/>
      <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/>
      <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
      <line x1="1" y1="12" x2="3" y2="12"/>
      <line x1="21" y1="12" x2="23" y2="12"/>
      <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/>
      <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
    `;
  } else {
    // Switch back to dark mode: Show moon crescent path
    themeIcon.innerHTML = `<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>`;
  }
}

function toggleSettingsDrawer() {
  const drawer = document.getElementById("settingsDrawer");
  drawer.classList.toggle("active-drawer");
}

function applyMarketRates() {
  const usdRateInput = parseFloat(document.getElementById("marketUsdRate").value);
  const octaneInput = parseFloat(document.getElementById("marketOctaneRate").value);
  const dpdcInput = parseFloat(document.getElementById("marketDpdcRate").value);

  if (isNaN(usdRateInput) || isNaN(octaneInput) || isNaN(dpdcInput) || usdRateInput <= 0 || octaneInput <= 0 || dpdcInput <= 0) {
    alert("Please enter valid positive numbers for market rates!");
    return;
  }

  // Update Global configurations
  GLOBAL_MARKET_RATES.usdRate = usdRateInput;
  GLOBAL_MARKET_RATES.octanePrice = octaneInput;
  GLOBAL_MARKET_RATES.dpdcRate = dpdcInput;

  // Save to localStorage for dynamic real-time persistence
  SafeStorage.setJSON("GLOBAL_MARKET_RATES", GLOBAL_MARKET_RATES);

  // 1. Update Homepage widget labels
  document.getElementById("homeRateBadge").textContent = `Dhaka: ৳${octaneInput}/L`;
  
  // 2. Synchronize full calculator values
  document.getElementById("fuelPrice").value = octaneInput;
  document.getElementById("electricityTariff").value = dpdcInput.toFixed(2);

  // 3. Trigger recalculation cascades
  updateWidgetCost(parseInt(document.getElementById("widgetDistance").value));
  calculateRunningSavings();
  calculateImportTax();
  calculateBrtaFees();
  renderShowroom(getActiveShowroomFilter()); // Refresh showroom grid to reflect dynamic USD pricing!

  // Visual success feedback
  toggleSettingsDrawer();
}

// Helper to get raw numerical landed price for a vehicle
function getLandedPriceValue(baseCnfUsd, type) {
  const usdRate = GLOBAL_MARKET_RATES.usdRate;
  const rawBaseValueBdt = baseCnfUsd * usdRate;
  
  // Custom approximate NBR tax rates
  let dutyMultiplier = 0.20; // 20% flat EV duty average
  if (type === "Hybrid") {
    dutyMultiplier = 0.45; // 45% average 1500cc hybrid tax
  } else if (type === "ICE") {
    dutyMultiplier = 1.89; // 189% average ICE tax
  }

  const calculatedTax = rawBaseValueBdt * dutyMultiplier;
  const registrationFees = type === "EV" ? 80000 : 150000;
  
  return Math.round(rawBaseValueBdt + calculatedTax + registrationFees);
}

// Helper to compute a vehicle's dynamic landed BDT price based on global USD market rate
function calculateDynamicLandedPrice(baseCnfUsd, type) {
  const minLanded = getLandedPriceValue(baseCnfUsd, type);
  // Give a pricing range estimate span
  const maxLanded = Math.round(minLanded * 1.15); 

  // Format in Lakh (BD pricing format)
  const minLakh = (minLanded / 100000).toFixed(1);
  const maxLakh = (maxLanded / 100000).toFixed(1);

  const unit = currentLanguage === "en" ? "Lakh" : "লাখ";
  return `${minLakh} - ${maxLakh} ${unit}`;
}

// ==========================================
// HOMEPAGE & SLIDERS CONTROLLER
// ==========================================
function setupSliders() {
  const widgetSlider = document.getElementById("widgetDistance");
  const widgetReadout = document.getElementById("widgetDistanceVal");
  
  const calcSlider = document.getElementById("calcDistance");
  const calcReadout = document.getElementById("calcDistanceReadout");

  if (widgetSlider) {
    widgetSlider.addEventListener("input", (e) => {
      const distance = parseInt(e.target.value);
      widgetReadout.textContent = distance.toLocaleString();
      window.updateWidgetCost(distance);
    });
  }

  if (calcSlider) {
    calcSlider.addEventListener("input", (e) => {
      calcReadout.textContent = parseInt(e.target.value).toLocaleString();
      calculateRunningSavings();
    });
  }
}

function animateValue(id, start, end, duration) {
  const obj = document.getElementById(id);
  if (!obj) return;
  
  if (obj.dataset.animFrameId) {
    cancelAnimationFrame(parseInt(obj.dataset.animFrameId));
  }
  
  if (duration === 0) {
    obj.innerHTML = end.toLocaleString();
    return;
  }
  let startTimestamp = null;
  const step = (timestamp) => {
    if (!startTimestamp) startTimestamp = timestamp;
    const progress = Math.min((timestamp - startTimestamp) / duration, 1);
    obj.innerHTML = Math.floor(progress * (end - start) + start).toLocaleString();
    if (progress < 1) {
      obj.dataset.animFrameId = window.requestAnimationFrame(step);
    } else {
      delete obj.dataset.animFrameId;
    }
  };
  obj.dataset.animFrameId = window.requestAnimationFrame(step);
}

// Quick Savings calculation formula for widget (uses Global configs)
let updateWidgetCost = function(distance) {
  const validDistance = parseFloat(distance) || 1500;
  const octanePrice = GLOBAL_MARKET_RATES.octanePrice; // Dynamically reads global rates
  const petrolMileage = 9; // Average Dhaka efficiency km/L
  const electricTariff = GLOBAL_MARKET_RATES.dpdcRate; // Dynamically reads global rates
  const evEfficiency = 6.5; // km per kWh

  const monthlyOctane = Math.round((validDistance / petrolMileage) * octanePrice);
  const monthlyEV = Math.round((validDistance / evEfficiency) * electricTariff);
  const netSavings = monthlyOctane - monthlyEV;

  const octEl = document.getElementById("widgetOctaneCost");
  const evEl = document.getElementById("widgetEVCost");
  const savEl = document.getElementById("widgetSavings");
  
  if (octEl && evEl && savEl) {
    const startOct = parseLocalizedInt(octEl.textContent);
    const startEv = parseLocalizedInt(evEl.textContent);
    const startSav = parseLocalizedInt(savEl.textContent);

    animateValue("widgetOctaneCost", startOct, monthlyOctane, 400);
    animateValue("widgetEVCost", startEv, monthlyEV, 400);
    animateValue("widgetSavings", startSav, netSavings, 400);
  }
}

// ==========================================
// SHOWROOM ENGINE (RENDERING, FILTERS, DETAIL MODAL)
// ==========================================
function setupShowroomFilters() {
  const chips = document.querySelectorAll("#carFilters .filter-chip");
  chips.forEach(chip => {
    chip.addEventListener("click", (e) => {
      chips.forEach(c => c.classList.remove("active"));
      chip.classList.add("active");
      const filter = chip.getAttribute("data-filter");
      renderShowroom(filter);
    });
  });
}

let showroomRenderTimeout = null;

function renderShowroom(filter) {
  const showroomGrid = document.getElementById("showroomGrid");
  if (!showroomGrid) return;

  if (showroomRenderTimeout) {
    clearTimeout(showroomRenderTimeout);
    showroomRenderTimeout = null;
  }

  // 1. Render Skeletons
  showroomGrid.innerHTML = `
    <div class="showroom-card glass-panel skeleton" style="height: 420px;"></div>
    <div class="showroom-card glass-panel skeleton" style="height: 420px;"></div>
    <div class="showroom-card glass-panel skeleton" style="height: 420px;"></div>
    <div class="showroom-card glass-panel skeleton" style="height: 420px;"></div>
  `;

  const filteredCars = SHOWROOM_VEHICLES.filter(car => {
    if (filter === "all") return true;
    if (filter === "EV" && car.type === "EV") return true;
    if (filter === "Hybrid" && car.type === "Hybrid") return true;
    if (filter === "Sedan" && car.body === "Sedan") return true;
    if (filter === "SUV" && car.body === "SUV") return true;
    if (filter === "Hatchback" && car.body === "Hatchback") return true;
    return false;
  });

  showroomRenderTimeout = setTimeout(() => {
    showroomGrid.innerHTML = "";
    if (filteredCars.length === 0) {
      showroomGrid.innerHTML = `
        <div class="glass-panel" style="text-align:center; padding:30px; grid-column:1 / -1;">
          <p style="color:var(--text-secondary); margin:0;">${currentLanguage === 'en' ? 'No vehicles match this filter.' : 'এই ফিল্টারে কোনো গাড়ি পাওয়া যায়নি।'}</p>
        </div>
      `;
      showroomRenderTimeout = null;
      return;
    }
    filteredCars.forEach(car => {
    // Dynamic price calculation connected to global exchange rates!
    const dynamicPrice = calculateDynamicLandedPrice(car.baseCnfUsd, car.type);

    const name = currentLanguage === "en" ? car.name_en : car.name_bn;
    const tagline = currentLanguage === "en" ? car.tagline_en : car.tagline_bn;
    const battery = currentLanguage === "en" ? car.specs.battery_en : car.specs.battery_bn;
    const range = currentLanguage === "en" ? car.specs.range_en : car.specs.range_bn;
    const clearance = currentLanguage === "en" ? car.specs.clearance_en : car.specs.clearance_bn;

    const labelBattery = currentLanguage === "en" ? "Battery" : "ব্যাটারি";
    const labelPower = currentLanguage === "en" ? "Power System" : "পাওয়ার সিস্টেম";
    const labelRange = currentLanguage === "en" ? "Est. Range" : "আনু. রেঞ্জ";
    const labelClearance = currentLanguage === "en" ? "Clearance" : "ক্লিয়ারেন্স";
    const labelLanded = currentLanguage === "en" ? "Landed Approx BDT" : "আনুমানিক ল্যান্ডেড মূল্য";
    const labelReviewBtn = currentLanguage === "en" ? "Specs & Review" : "স্পেসিফিকেশন ও রিভিউ";
    const labelSuitability = currentLanguage === "en" ? "GC Suitability" : "গ্রাউন্ড ক্লিয়ারেন্স রেটিং";
    
    const labelLow = currentLanguage === "en" ? "Low" : "নিচু";
    const labelModerate = currentLanguage === "en" ? "Moderate" : "মাঝারি";
    const labelExcellent = currentLanguage === "en" ? "Excellent" : "দারুণ";

    let suitabilityLabelText = labelLow;
    if (car.specs.clearanceGrade === "moderate") suitabilityLabelText = labelModerate;
    if (car.specs.clearanceGrade === "excellent") suitabilityLabelText = labelExcellent;

    let wishlist = SafeStorage.getJSON('wishlist', []);
    const inWishlist = wishlist.includes(car.id) ? 'active' : '';

    const card = document.createElement("div");
    card.className = "showroom-card glass-panel fade-up-element";
    card.innerHTML = `
      <div class="car-image-box">
        <img src="${car.image}" alt="${name}" class="car-img">
        <span class="badge ${car.type === 'EV' ? 'badge-primary' : 'badge-accent'} car-overlay-badge">${car.type}</span>
        <div class="car-quick-specs">
          <p>${battery} <span>${car.type === 'EV' ? labelBattery : labelPower}</span></p>
          <p>${range} <span>${labelRange}</span></p>
          <p>${clearance} <span>${labelClearance}</span></p>
        </div>
        <button class="btn-wishlist ${inWishlist}" data-action="toggleWishlist" data-trigger="click" data-args="${car.id}" aria-label="Add ${name} to wishlist">❤️</button>
      </div>
      <div class="car-body">
        <div class="car-header">
          <span class="car-title">${name}</span>
          <div>
            <span class="car-price">৳ ${dynamicPrice}</span>
            <span class="car-price-approx">${labelLanded}</span>
          </div>
        </div>
        <p class="car-subtitle">${tagline}</p>
        
        <div class="car-specs">
          <div class="spec-item">
            <span class="spec-val">${battery}</span>
            <span class="spec-lbl">${car.type === 'EV' ? labelBattery : labelPower}</span>
          </div>
          <div class="spec-item">
            <span class="spec-val">${range}</span>
            <span class="spec-lbl">${labelRange}</span>
          </div>
          <div class="spec-item">
            <span class="spec-val">${clearance}</span>
            <span class="spec-lbl">${labelClearance}</span>
          </div>
        </div>

        <div class="suitability-row">
          <span class="text-secondary">${labelSuitability}:</span>
          <span class="ground-clearance-grade">
            <span class="grade-dot grade-${car.specs.clearanceGrade}"></span>
            ${suitabilityLabelText}
          </span>
        </div>

        <button class="btn btn-secondary btn-block" style="margin-top: 15px;" data-action="openCarModal" data-trigger="click" data-args="${car.id}">
          ${labelReviewBtn}
        </button>
      </div>
    `;
    showroomGrid.appendChild(card);
    });
    
    // Trigger fade animations
    if(window.EVBUZ && window.EVBUZ.observeFadeElements) {
      window.EVBUZ.observeFadeElements();
    }
    showroomRenderTimeout = null;
  }, 400);
}

function toggleWishlist(carId) {
  let wishlist = SafeStorage.getJSON('wishlist', []);
  
  if (wishlist.includes(carId)) {
    wishlist = wishlist.filter(id => id !== carId);
  } else {
    wishlist.push(carId);
  }
  SafeStorage.setJSON('wishlist', wishlist);
  
  const btn = document.querySelector(`.btn-wishlist[data-args="${carId}"]`);
  if (btn) {
    btn.classList.toggle('active');
  }
}

let activeModalCount = 0;
let currentOpenCarId = null;
let currentOpenBlogId = null;

function openModalLock() {
  activeModalCount++;
  document.body.style.overflow = "hidden";
}

function closeModalUnlock() {
  activeModalCount = Math.max(0, activeModalCount - 1);
  if (activeModalCount === 0) {
    document.body.style.overflow = "";
  }
}

function openCarModal(carId) {
  currentOpenCarId = carId;
  const car = SHOWROOM_VEHICLES.find(c => c.id === carId);
  if (!car) return;

  const modal = document.getElementById("carModal");
  const modalName = document.getElementById("modalCarName");
  const modalDetails = document.getElementById("modalCarDetails");

  const dynamicPrice = calculateDynamicLandedPrice(car.baseCnfUsd, car.type);

  const name = currentLanguage === "en" ? car.name_en : car.name_bn;
  const details = currentLanguage === "en" ? car.details_en : car.details_bn;
  const battery = currentLanguage === "en" ? car.specs.battery_en : car.specs.battery_bn;
  const range = currentLanguage === "en" ? car.specs.range_en : car.specs.range_bn;
  const power = currentLanguage === "en" ? car.specs.power_en : car.specs.power_bn;
  const charging = currentLanguage === "en" ? car.specs.charging_en : car.specs.charging_bn;
  const clearanceGradeLabel = currentLanguage === "en" ? car.specs.clearanceGradeLabel_en : car.specs.clearanceGradeLabel_bn;

  const labelOverview = currentLanguage === "en" ? "Overview" : "ওভারভিউ";
  const labelTechHub = currentLanguage === "en" ? "Technical Specification Hub" : "প্রযুক্তিগত স্পেসিফিকেশন হাব";
  const labelBatteryCap = currentLanguage === "en" ? "Battery Capacity" : "ব্যাটারি ক্যাপাসিটি";
  const labelEstRange = currentLanguage === "en" ? "Estimated Range" : "আনুমানিক রেঞ্জ";
  const labelPowerRating = currentLanguage === "en" ? "Power Rating" : "পাওয়ার রেটিং";
  const labelChargingSpeed = currentLanguage === "en" ? "Charging Speed" : "চার্জিং স্পিড";
  const labelSpeedbump = currentLanguage === "en" ? "Dhaka Speedbump Rating" : "ঢাকার স্পিডবাম্প রেটিং";
  const labelLandedMarket = currentLanguage === "en" ? "ESTIMATED LANDED MARKET PRICE (Connected to USD Rate)" : "আনুমানিক ল্যান্ডেড বাজার মূল্য (ইউএস ডলার রেটের সাথে সংযুক্ত)";

  modalName.textContent = name;
  modalDetails.innerHTML = `
    <img src="${car.image}" alt="${name}" class="modal-img">
    <span class="badge ${car.type === 'EV' ? 'badge-primary' : 'badge-accent'}">${car.type} | ${car.body}</span>
    <p><strong>${labelOverview}:</strong> ${details}</p>
    
    <h3 style="margin-top: 8px;">${labelTechHub}</h3>
    <div class="modal-spec-grid">
      <div class="modal-spec-item">
        <span class="modal-spec-label">${labelBatteryCap}</span>
        <span class="modal-spec-value">${battery}</span>
      </div>
      <div class="modal-spec-item">
        <span class="modal-spec-label">${labelEstRange}</span>
        <span class="modal-spec-value">${range}</span>
      </div>
      <div class="modal-spec-item">
        <span class="modal-spec-label">${labelPowerRating}</span>
        <span class="modal-spec-value">${power}</span>
      </div>
      <div class="modal-spec-item">
        <span class="modal-spec-label">${labelChargingSpeed}</span>
        <span class="modal-spec-value">${charging}</span>
      </div>
      <div class="modal-spec-item" style="grid-column: span 2;">
        <span class="modal-spec-label">${labelSpeedbump}</span>
        <span class="modal-spec-value" style="display:flex; align-items:center; gap:8px;">
          <span class="grade-dot grade-${car.specs.clearanceGrade}"></span>
          ${clearanceGradeLabel}
        </span>
      </div>
    </div>

    <div class="yearly-banner" style="margin-bottom:0; padding:12px; margin-top:10px;">
      <span class="yearly-saving-label" style="font-size:0.75rem;">${labelLandedMarket}:</span>
      <div class="yearly-saving-val" style="font-size:1.4rem; color:var(--primary); text-shadow:0 0 10px var(--primary-glow);">৳ ${dynamicPrice}</div>
    </div>
  `;

  modal.classList.add("active-modal");
  openModalLock();
}

function closeModal() {
  currentOpenCarId = null;
  const modal = document.getElementById("carModal");
  modal.classList.remove("active-modal");
  closeModalUnlock();
}

// ==========================================
// DETAILED ENERGY SAVINGS CALCULATOR
// ==========================================
function calculateRunningSavings() {
  const distEl = document.getElementById("calcDistance");
  const distance = Math.max(0, parseFloat(distEl ? distEl.value : 1500) || 1500);
  const fuelPrice = Math.max(0, parseFloat(document.getElementById("fuelPrice").value) || GLOBAL_MARKET_RATES.octanePrice);
  const iceMileage = Math.max(0.1, parseFloat(document.getElementById("iceMileage").value) || 9);
  const electricityTariff = Math.max(0, parseFloat(document.getElementById("electricityTariff").value) || GLOBAL_MARKET_RATES.dpdcRate);
  const evEfficiency = Math.max(0.1, parseFloat(document.getElementById("evEfficiency").value) || 6.5);

  const monthlyIceCost = Math.round((distance / iceMileage) * fuelPrice);
  const monthlyEvCost = Math.round((distance / evEfficiency) * electricityTariff);
  const monthlySavings = monthlyIceCost - monthlyEvCost;
  const annualSavings = monthlySavings * 12;

  const resIce = document.getElementById("resIceCost");
  const resEv = document.getElementById("resEvCost");
  const resAnn = document.getElementById("resAnnualSavings");

  if (resIce && resEv && resAnn) {
    const startIce = parseLocalizedInt(resIce.textContent);
    const startEv = parseLocalizedInt(resEv.textContent);
    const startAnn = parseLocalizedInt(resAnn.textContent);

    animateValue("resIceCost", startIce, monthlyIceCost, 500);
    animateValue("resEvCost", startEv, monthlyEvCost, 500);
    animateValue("resAnnualSavings", startAnn, annualSavings, 500);
  }

  // Update dynamic comparison bar visual widths
  const chartIce = document.getElementById("chartIceBar");
  const chartEv = document.getElementById("chartEvBar");
  if (chartIce && chartEv) {
    const maxVal = Math.max(monthlyIceCost, monthlyEvCost, 1);
    const icePct = Math.min(100, Math.max(5, (monthlyIceCost / maxVal) * 100));
    const evPct = Math.min(100, Math.max(5, (monthlyEvCost / maxVal) * 100));
    chartIce.style.width = `${icePct}%`;
    chartEv.style.width = `${evPct}%`;
  }
}

// ==========================================
// BANGLADESHI IMPORT TAX ESTIMATOR
// ==========================================
function setTaxVehicleType(type) {
  currentTaxType = type;
  
  const segments = document.querySelectorAll("#calc-tax .segment-btn");
  segments.forEach(seg => {
    if (seg.getAttribute("data-type") === type) {
      seg.classList.add("active");
    } else {
      seg.classList.remove("active");
    }
  });

  const ccSection = document.getElementById("ccSection");
  const evKwSection = document.getElementById("evKwSection");

  if (type === "EV") {
    evKwSection.style.display = "block";
    ccSection.style.display = "none";
  } else {
    evKwSection.style.display = "none";
    ccSection.style.display = "block";
  }
}

function calculateImportTax() {
  const usdRate = GLOBAL_MARKET_RATES.usdRate; // Connects to global setting!
  const cnfValueUsd = parseFloat(document.getElementById("carBasePrice").value) || 20000;
  const vehicleAge = document.getElementById("vehicleAge").value;

  let depreciation = 0;
  if (vehicleAge === "recon5") depreciation = 0.25; 
  else if (vehicleAge === "recon2") depreciation = 0.10; 
  
  const depreciatedUsd = cnfValueUsd * (1 - depreciation);
  const baseValueBdt = Math.round(depreciatedUsd * usdRate);

  let dutyRate = 0.20; 
  
  if (currentTaxType === "EV") {
    const kwInput = document.getElementById("carKw");
    const kw = parseFloat(kwInput ? kwInput.value : 150) || 150;
    if (kw <= 100) dutyRate = 0.20; 
    else if (kw <= 200) dutyRate = 0.37; 
    else if (kw <= 300) dutyRate = 0.58; 
    else dutyRate = 0.89; 
  } 
  else if (currentTaxType === "Hybrid") {
    const ccInput = document.getElementById("carCC");
    const cc = parseFloat(ccInput ? ccInput.value : 1500) || 1500;
    if (cc <= 1000) dutyRate = 0.31;
    else if (cc <= 1500) dutyRate = 0.45;
    else if (cc <= 2000) dutyRate = 0.89;
    else if (cc <= 2500) dutyRate = 1.52;
    else if (cc <= 3000) dutyRate = 2.12;
    else dutyRate = 3.50;
  } 
  else { 
    const ccInput = document.getElementById("carCC");
    const cc = parseFloat(ccInput ? ccInput.value : 1500) || 1500;
    if (cc <= 1000) dutyRate = 0.45;
    else if (cc <= 1500) dutyRate = 1.27; 
    else if (cc <= 2000) dutyRate = 2.50; 
    else if (cc <= 2500) dutyRate = 3.80;
    else dutyRate = 5.50;
  }

  const totalTaxDuties = Math.round(baseValueBdt * dutyRate);
  const customsDutyAndSd = Math.round(totalTaxDuties * 0.60);
  const aitAndVat = Math.round(totalTaxDuties * 0.40);

  let brtaCost = 120000;
  if (currentTaxType === "EV") {
    brtaCost = 80000; 
  } else {
    const ccInput = document.getElementById("carCC");
    const ccVal = parseFloat(ccInput ? ccInput.value : 1500) || 1500;
    if (ccVal > 2000) brtaCost = 220000; 
  }

  const totalLandedCost = baseValueBdt + totalTaxDuties + brtaCost;

  const elBdt = document.getElementById("taxBdtValue");
  const elCust = document.getElementById("taxCustomsDuty");
  const elVat = document.getElementById("taxVat");
  const elBrta = document.getElementById("taxBrta");
  const elTotal = document.getElementById("taxTotalLanded");

  if (elBdt && elCust && elVat && elBrta && elTotal) {
    animateValue("taxBdtValue", parseLocalizedInt(elBdt.textContent), baseValueBdt, 500);
    animateValue("taxCustomsDuty", parseLocalizedInt(elCust.textContent), customsDutyAndSd, 500);
    animateValue("taxVat", parseLocalizedInt(elVat.textContent), aitAndVat, 500);
    animateValue("taxBrta", parseLocalizedInt(elBrta.textContent), brtaCost, 500);
    animateValue("taxTotalLanded", parseLocalizedInt(elTotal.textContent), totalLandedCost, 500);
  }

  const resPanel = document.getElementById("taxResults");
  resPanel.style.display = "block";
}

function setTaxPreset(presetId) {
  let btnChips = document.querySelectorAll(".preset-chips .filter-chip");
  btnChips.forEach(b => b.classList.remove("active"));
  const btn = document.querySelector(`.preset-chips .filter-chip[data-args="${presetId}"]`);
  if (btn) btn.classList.add("active");

  const ageEl = document.getElementById("vehicleAge");
  const priceEl = document.getElementById("carBasePrice");

  if (presetId === "aqua") {
    setTaxVehicleType("Hybrid");
    document.getElementById("carCC").value = "1500";
    ageEl.value = "recon5";
    priceEl.value = "9500";
  } else if (presetId === "vezel") {
    setTaxVehicleType("Hybrid");
    document.getElementById("carCC").value = "1500";
    ageEl.value = "recon5";
    priceEl.value = "18500";
  } else if (presetId === "atto3") {
    setTaxVehicleType("EV");
    document.getElementById("carKw").value = "150";
    ageEl.value = "new";
    priceEl.value = "22000";
  }
  calculateImportTax();
}

// ==========================================
// BRTA REGISTRATION CALCULATOR [NEW]
// ==========================================
function setBrtaVehicleType(type) {
  currentBrtaType = type;
  
  const buttons = document.querySelectorAll("#calc-brta .segment-btn");
  buttons.forEach(btn => {
    if (btn.id === `brtaType${type}`) {
      btn.classList.add("active");
    } else {
      btn.classList.remove("active");
    }
  });

  const ccSection = document.getElementById("brtaCcSection");
  const kwSection = document.getElementById("brtaKwSection");

  if (type === "EV") {
    kwSection.style.display = "block";
    ccSection.style.display = "none";
  } else {
    kwSection.style.display = "none";
    ccSection.style.display = "block";
  }
  calculateBrtaFees();
}

function calculateBrtaFees() {
  const carValue = parseFloat(document.getElementById("brtaBasePrice").value) || 3000000;
  
  let regBase = 35000;
  let aitYearly = 25000;
  let roadTax = 16500;

  if (currentBrtaType === "EV") {
    // Electric cars enjoy massive road-tax rebates
    const kwInput = document.getElementById("brtaCarKw");
    const kwVal = parseFloat(kwInput ? kwInput.value : 150) || 150;
    if (kwVal <= 100) {
      regBase = 22000;
      aitYearly = 15000;
      roadTax = 9000;
    } else if (kwVal <= 200) {
      regBase = 32000;
      aitYearly = 20000;
      roadTax = 12000;
    } else {
      regBase = 52000;
      aitYearly = 35000;
      roadTax = 18000;
    }
  } else {
    // Engine CC based calculations (Typical heavier BD tax codes)
    const ccInput = document.getElementById("brtaCarCc");
    const ccVal = parseFloat(ccInput ? ccInput.value : 1500) || 1500;
    if (ccVal <= 1500) {
      regBase = 38000;
      aitYearly = 25000;
      roadTax = 16000;
    } else if (ccVal <= 2000) {
      regBase = 58000;
      aitYearly = 50000; // Big jump in AIT above 1500cc!
      roadTax = 22000;
    } else if (ccVal <= 2500) {
      regBase = 84000;
      aitYearly = 75000;
      roadTax = 28000;
    } else {
      regBase = 120000;
      aitYearly = 150000;
      roadTax = 42000;
    }
  }

  // First time digital plates and base service taxes
  const firstYearTotal = regBase + aitYearly + roadTax;

  const elRegBase = document.getElementById("brtaRegBase");
  const elRegAit = document.getElementById("brtaRegAit");
  const elRegTax = document.getElementById("brtaRegTax");
  const elRegTotal = document.getElementById("brtaRegTotal");
  const elAnnAit = document.getElementById("brtaAnnualAit");

  if (elRegBase && elRegAit && elRegTax && elRegTotal && elAnnAit) {
    animateValue("brtaRegBase", parseLocalizedInt(elRegBase.textContent), regBase, 400);
    animateValue("brtaRegAit", parseLocalizedInt(elRegAit.textContent), aitYearly, 400);
    animateValue("brtaRegTax", parseLocalizedInt(elRegTax.textContent), roadTax, 400);
    animateValue("brtaRegTotal", parseLocalizedInt(elRegTotal.textContent), firstYearTotal, 400);
    animateValue("brtaAnnualAit", parseLocalizedInt(elAnnAit.textContent), aitYearly, 400);
  }

  const projContainer = document.getElementById("brtaProjectionBars");
  if (projContainer) {
    let projHtml = '';
    let firstYearCost = firstYearTotal;
    let subsequentYearCost = aitYearly + 5000;
    let maxCost = firstYearTotal; 
    for (let i = 1; i <= 5; i++) {
      let currentCost = i === 1 ? firstYearCost : subsequentYearCost;
      let widthPct = (currentCost / maxCost) * 100;
      projHtml += `
        <div class="brta-projection-row">
          <span class="brta-proj-year">${currentLanguage === 'en' ? 'Year ' + i : 'বছর ' + i}</span>
          <div class="brta-proj-bar-container">
            <div class="brta-proj-bar" style="width: ${widthPct}%"></div>
          </div>
          <span class="brta-proj-val">৳ ${currentCost.toLocaleString()}</span>
        </div>
      `;
    }
    projContainer.innerHTML = projHtml;
  }

  document.getElementById("brtaResults").style.display = "block";
}

// ==========================================
// JAPANESE AUCTION SHEET DECODER [NEW]
// ==========================================
function setAuctionLevel(level) {
  currentAuctionLevel = parseInt(level);
  
  // Toggle segmented buttons active styles
  for (let i = 1; i <= 4; i++) {
    const btn = document.getElementById(`btnLvl${i}`);
    if (btn) {
      if (i === currentAuctionLevel) btn.classList.add("active");
      else btn.classList.remove("active");
    }
  }
  decodeAuctionSheet();
}

function decodeAuctionSheet() {
  const gradeKey = document.getElementById("auctionGrade").value;
  const symbolKey = document.getElementById("auctionSymbol").value;
  const isEn = currentLanguage === "en";

  // 1. Grade decoding
  const gradeData = AUCTION_SHEET_GRADES[gradeKey];
  document.getElementById("resAuctionGradeText").textContent = isEn ? gradeData.title_en : gradeData.title_bn;
  document.getElementById("resAuctionGradeDesc").textContent = isEn ? gradeData.desc_en : gradeData.desc_bn;

  // 2. Map symbol decoding
  const symbolBox = document.getElementById("resSymbolBox");
  const symbolLvlSection = document.getElementById("symbolLevelSection");

  if (symbolKey === "none") {
    symbolBox.style.display = "none";
    symbolLvlSection.style.display = "none";
  } else {
    symbolBox.style.display = "block";
    
    // X and XX replacements do not have levels in auction maps
    const symData = AUCTION_SHEET_SYMBOLS[symbolKey];
    const symName = isEn ? symData.name_en : symData.name_bn;
    const levelsMap = isEn ? symData.levels_en : symData.levels_bn;

    if (symbolKey === "X" || symbolKey === "XX") {
      symbolLvlSection.style.display = "none";
      document.getElementById("resSymbolCodeText").textContent = symbolKey;
      document.getElementById("resSymbolCodeDesc").textContent = levelsMap[1];
    } else {
      symbolLvlSection.style.display = "block";
      const levelDesc = levelsMap[currentAuctionLevel];
      
      document.getElementById("resSymbolCodeText").textContent = `${symbolKey}${currentAuctionLevel}`;
      document.getElementById("resSymbolCodeDesc").textContent = isEn 
        ? `${symName} - Level ${currentAuctionLevel}: ${levelDesc}`
        : `${symName} - লেভেল ${currentAuctionLevel}: ${levelDesc}`;
    }
  }
}

// ==========================================
// DHAKA TRAFFIC & AC RANGE SIMULATOR [NEW]
// ==========================================
function populateSimulatorCars() {
  const dropdown = document.getElementById("simulatorCar");
  if (!dropdown) return;
  const savedVal = dropdown.value;
  dropdown.innerHTML = "";

  // Filter only Electric vehicles for simulator clarity
  const evs = SHOWROOM_VEHICLES.filter(c => c.type === "EV");
  evs.forEach(ev => {
    const opt = document.createElement("option");
    opt.value = ev.id;
    const name = currentLanguage === "en" ? ev.name_en : ev.name_bn;
    const range = currentLanguage === "en" ? ev.specs.range_en : ev.specs.range_bn;
    const baseText = currentLanguage === "en" ? "Base Range" : "মূল রেঞ্জ";
    opt.textContent = `${name} (${baseText}: ${range})`;
    dropdown.appendChild(opt);
  });
  if (savedVal !== "") {
    dropdown.value = savedVal;
  }
}

function setSimTraffic(traffic) {
  currentSimTraffic = traffic;
  
  const tags = ["express", "normal", "gridlock"];
  tags.forEach(t => {
    const btn = document.getElementById(`btnTraffic${t.charAt(0).toUpperCase() + t.slice(1)}`);
    if (t === traffic) btn.classList.add("active");
    else btn.classList.remove("active");
  });
  runRangeSimulation();
}

function setSimAc(acVal) {
  currentSimAc = acVal;
  
  const tags = ["off", "eco", "summer"];
  tags.forEach(t => {
    const btn = document.getElementById(`btnAc${t.charAt(0).toUpperCase() + t.slice(1)}`);
    if (t === acVal) btn.classList.add("active");
    else btn.classList.remove("active");
  });
  runRangeSimulation();
}

function runRangeSimulation() {
  const carId = document.getElementById("simulatorCar").value;
  const car = SHOWROOM_VEHICLES.find(c => c.id === carId);
  if (!car) return;

  // Extract base numerical range from string (e.g. "570 km (WLTP)" -> 570)
  const baseRange = parseInt(car.specs.range_en);

  // 1. Calculate Traffic Range drops
  let trafficModifier = 0.05; // Expressway has low idle draw (5% loss due to speed friction)
  if (currentSimTraffic === "normal") {
    trafficModifier = 0.20;  // 20% drop in normal traffic
  } else if (currentSimTraffic === "gridlock") {
    trafficModifier = 0.42;  // 42% drop in crawling Dhaka gridlocks!
  }

  // 2. Calculate AC system drawing loss
  let acModifier = 0.00;
  if (currentSimAc === "eco") {
    acModifier = 0.08; // 8% compressor drop
  } else if (currentSimAc === "summer") {
    acModifier = 0.22; // 22% heavy continuous AC cooling draw (extreme heat)
  }

  const totalLossMultiplier = trafficModifier + acModifier;
  const actualDhakaRange = Math.round(baseRange * (1 - totalLossMultiplier));
  const lossPercent = Math.round(totalLossMultiplier * 100);

  // DOM Updates
  document.getElementById("simBaseRange").textContent = baseRange;
  document.getElementById("simDhakaRange").textContent = actualDhakaRange;
  document.getElementById("simLossPercent").textContent = `${lossPercent}%`;

  // Generate dynamic custom descriptions & advice based on simulated drops
  const adviceBox = document.getElementById("simAdvice");
  if (lossPercent <= 15) {
    adviceBox.innerHTML = currentLanguage === "en" 
      ? `💡 <strong>Highway Cruiser:</strong> Smooth driving on Purbachal Expressway or Dhaka-Mawa tollway. EV range is optimized near manufacturer rating. AC cooling drag is minimal!`
      : `💡 <strong>হাইওয়ে ক্রুজার:</strong> পূর্বাচল এক্সপ্রেসওয়ে বা ঢাকা-মাওয়া এক্সপ্রেসওয়েতে মসৃণ ড্রাইভিং। ইভির রেঞ্জ প্রস্তুতকারকের রেটিংয়ের কাছাকাছি অপ্টিমাইজড থাকে। এসি কুলিং ড্র্যাগ খুবই নগণ্য!`;
  } else if (lossPercent <= 30) {
    adviceBox.innerHTML = currentLanguage === "en"
      ? `🚦 <strong>Dhaka Commuter:</strong> Typical morning stop-and-go crawls. Intermittent idling and mild AC draws consume moderate battery energy. Fully viable for daily runs.`
      : `🚦 <strong>ঢাকা কমিউটার:</strong> সকালের সাধারণ স্টপ-অ্যান্ড-গো জ্যাম। মাঝে মাঝে অলস বসে থাকা এবং হালকা এসি খরচ মাঝারি পরিমাণে ব্যাটারি শক্তি ব্যয় করে। প্রতিদিনের যাতায়াতের জন্য সম্পূর্ণ উপযোগী।`;
  } else {
    adviceBox.innerHTML = currentLanguage === "en"
      ? `⚠️ <strong>Gridlock Hazard (Extreme Loss):</strong> Stuck on Mohakhali Flyover or Airport road for hours in 40°C peak summer heat! Continuous cooling drafts and heavy idling drains the cell fast. Monitor your state of charge (SOC)!`
      : `⚠️ <strong>গ্রিডলক বিপদ (চরম রেঞ্জ ক্ষয়):</strong> ৪০ ডিগ্রি তীব্র গরমে মহাখালী ফ্লাইওভার বা এয়ারপোর্ট রোডে ঘণ্টার পর ঘণ্টা আটকে থাকা! একটানা কুলিং এবং অলস ড্রাইভট্রেন ব্যাটারি দ্রুত শেষ করে দেয়। আপনার চার্জের স্টেট (SOC) পর্যবেক্ষণ করুন!`;
  }
}

// ==========================================
// DYNAMIC CAR BLOG ENGINE [NEW]
// ==========================================
let currentBlogFilter = "all";

function renderBlog() {
  const blogGrid = document.getElementById("blogGrid");
  if (!blogGrid) return;
  blogGrid.innerHTML = "";

  const searchInput = document.getElementById("blogSearchInput");
  const searchTerm = searchInput ? searchInput.value.toLowerCase() : "";

  const filteredBlogPosts = BLOG_POSTS.filter(post => {
    // Search filter
    const title = currentLanguage === "en" ? post.title_en : post.title_bn;
    const summary = currentLanguage === "en" ? post.summary_en : post.summary_bn;
    const content = currentLanguage === "en" ? post.content_en : post.content_bn;
    const category = currentLanguage === "en" ? post.category_en : post.category_bn;
    
    const matchesSearch = title.toLowerCase().includes(searchTerm) ||
                          summary.toLowerCase().includes(searchTerm) ||
                          content.toLowerCase().includes(searchTerm) ||
                          category.toLowerCase().includes(searchTerm);

    // Category filter
    const matchesCategory = currentBlogFilter === "all" || post.category_en === currentBlogFilter;

    return matchesSearch && matchesCategory;
  });

  if (filteredBlogPosts.length === 0) {
    blogGrid.innerHTML = `
      <div class="glass-panel" style="text-align: center; padding: 30px; grid-column: span 2;">
        <p>${currentLanguage === 'en' ? 'No articles found matching your search.' : 'আপনার অনুসন্ধানের সাথে মেলে এমন কোনো নিবন্ধ পাওয়া যায়নি।'}</p>
      </div>
    `;
    return;
  }

  filteredBlogPosts.forEach(post => {
    const title = currentLanguage === "en" ? post.title_en : post.title_bn;
    const summary = currentLanguage === "en" ? post.summary_en : post.summary_bn;
    const category = currentLanguage === "en" ? post.category_en : post.category_bn;
    const author = currentLanguage === "en" ? post.author_en : post.author_bn;
    const date = currentLanguage === "en" ? post.date_en : post.date_bn;
    const readTime = currentLanguage === "en" ? post.readTime_en : post.readTime_bn;

    const card = document.createElement("div");
    card.className = "blog-card glass-panel";
    card.innerHTML = `
      <div class="blog-image-box">
        <img src="${post.image}" alt="${title}" class="blog-img">
        <span class="blog-category-badge badge badge-primary">${category}</span>
      </div>
      <div class="blog-body">
        <div class="blog-meta-row">
          <span class="blog-date">${date}</span>
          <span class="blog-readtime">${readTime}</span>
        </div>
        <h3 class="blog-title-text">${title}</h3>
        <p class="blog-summary-text">${summary}</p>
        <div class="blog-footer-row">
          <span class="blog-author">${currentLanguage === 'en' ? 'By ' : ''}${author}</span>
          <button class="btn btn-secondary btn-sm" data-action="openBlogModal" data-trigger="click" data-args="${post.id}">
            ${currentLanguage === 'en' ? 'Read More' : 'আরও পড়ুন'}
          </button>
        </div>
      </div>
    `;
    blogGrid.appendChild(card);
  });
}

function openBlogModal(postId) {
  currentOpenBlogId = postId;
  const post = BLOG_POSTS.find(p => p.id === postId);
  if (!post) return;

  const modal = document.getElementById("blogModal");
  const modalTitle = document.getElementById("modalBlogTitle");
  const modalContent = document.getElementById("modalBlogContent");
  const progressBar = document.getElementById("blogReadingProgress");
  if (!modal || !modalTitle || !modalContent || !progressBar) return;

  const title = currentLanguage === "en" ? post.title_en : post.title_bn;
  const content = currentLanguage === "en" ? post.content_en : post.content_bn;
  const category = currentLanguage === "en" ? post.category_en : post.category_bn;
  const author = currentLanguage === "en" ? post.author_en : post.author_bn;
  const date = currentLanguage === "en" ? post.date_en : post.date_bn;
  const readTime = currentLanguage === "en" ? post.readTime_en : post.readTime_bn;

  modalTitle.textContent = title;
  modalContent.innerHTML = `
    <img src="${post.image}" alt="${title}" class="modal-img" style="width: 100%; border-radius: 12px; margin-bottom: 15px; max-height: 300px; object-fit: cover;">
    <span class="badge badge-primary" style="margin-bottom: 10px;">${category} | ${readTime}</span>
    <p style="font-size:0.75rem; color:var(--text-muted); margin-top:-6px; margin-bottom: 15px;">
      ${currentLanguage === 'en' ? 'Published: ' : 'প্রকাশিত: '}${date} ${currentLanguage === 'en' ? 'by ' : 'দ্বারা '}${author}
    </p>
    <div style="font-size:0.95rem; line-height:1.7; color:var(--text-primary);">
      ${content.split('\n\n').map(para => `<p style="margin-bottom:14px;">${para}</p>`).join('')}
    </div>
    
    <div class="yearly-banner" style="margin-bottom:0; padding:12px; margin-top:20px; background:rgba(0, 242, 254, 0.03); border-color:var(--border-glass-active);">
      <span class="yearly-saving-label" style="font-size:0.75rem; color: var(--text-secondary); text-align: center; display: block;">${currentLanguage === 'en' ? 'SHARE THIS ARTICLE' : 'নিবন্ধটি শেয়ার করুন'}</span>
      <div style="display:flex; justify-content:center; gap:12px; margin-top:10px;">
        <button class="btn btn-secondary btn-sm" onclick="alert('${currentLanguage === 'en' ? 'Copied link to clipboard!' : 'লিঙ্ক ক্লিপবোর্ডে কপি করা হয়েছে!'}')">🔗 ${currentLanguage === 'en' ? 'Copy Link' : 'লিঙ্ক কপি'}</button>
        <button class="btn btn-secondary btn-sm" onclick="alert('${currentLanguage === 'en' ? 'Sharing to Facebook...' : 'ফেসবুকে শেয়ার করা হচ্ছে...'}')">👥 Facebook</button>
      </div>
    </div>
  `;

  progressBar.style.width = "0%";
  modal.classList.add("active-modal");
  openModalLock();

  modalContent.scrollTop = 0;
  modalContent.onscroll = () => {
    const totalHeight = modalContent.scrollHeight - modalContent.clientHeight;
    if (totalHeight > 0) {
      const progress = (modalContent.scrollTop / totalHeight) * 100;
      progressBar.style.width = `${progress}%`;
    }
  };
}

function closeBlogModal() {
  currentOpenBlogId = null;
  const modal = document.getElementById("blogModal");
  if (modal) {
    modal.classList.remove("active-modal");
    closeModalUnlock();
  }
}

function setupBlogSearch() {
  const searchInput = document.getElementById("blogSearchInput");
  if (searchInput) {
    searchInput.addEventListener("input", debounce(() => {
      renderBlog();
    }, 200));
  }

  // Blog Category Chips Filter Setup
  const blogFilters = document.getElementById("blogFilters");
  if (blogFilters) {
    blogFilters.addEventListener("click", (e) => {
      const btn = e.target.closest(".filter-chip");
      if (!btn) return;
      
      blogFilters.querySelectorAll(".filter-chip").forEach(c => c.classList.remove("active"));
      btn.classList.add("active");
      
      currentBlogFilter = btn.getAttribute("data-filter");
      renderBlog();
    });
  }
}

// ==========================================
// COMMUNITY FEED ENGINE
// ==========================================
let currentFeedFilter = "all";
let currentFeedSort = "latest";
let openedCommentsPosts = {};

function togglePostImageField() {
  const imgField = document.getElementById("postInputImage");
  if (imgField) {
    const isHidden = imgField.style.display === "none";
    imgField.style.display = isHidden ? "block" : "none";
  }
}

function filterFeed(filter) {
  currentFeedFilter = filter;
  const badges = document.getElementById("feedCategoryFilters");
  if (badges) {
    badges.querySelectorAll(".feed-badge").forEach(btn => {
      if (btn.getAttribute("data-filter") === filter) {
        btn.classList.add("active");
      } else {
        btn.classList.remove("active");
      }
    });
  }
  renderCommunityFeed();
}

function sortFeed(sortBy) {
  currentFeedSort = sortBy;
  renderCommunityFeed();
}

function toggleComments(postId) {
  openedCommentsPosts[postId] = !openedCommentsPosts[postId];
  const element = document.getElementById(`comments-${postId}`);
  if (element) {
    element.style.display = openedCommentsPosts[postId] ? "flex" : "none";
  }
}

function addComment(postId) {
  const input = document.getElementById(`comment-input-${postId}`);
  if (!input || !input.value.trim()) return;

  const post = MOCK_COMMUNITY_POSTS.find(p => p.id === postId);
  if (!post) return;

  if (!post.comments) post.comments = [];
  
  post.comments.push({
    authorName: currentLanguage === "en" ? "Enthusiast User" : "গাড়ি প্রেমী",
    content: input.value.trim(),
    timeAgo: currentLanguage === "en" ? "Just now" : "এইমাত্র"
  });
  post.commentsCount = post.comments.length;

  SafeStorage.setJSON("MOCK_COMMUNITY_POSTS", MOCK_COMMUNITY_POSTS);
  renderCommunityFeed();
}

function renderCommunityFeed() {
  const feed = document.getElementById("communityFeed");
  if (!feed) return;
  feed.innerHTML = "";

  const labelLikes = currentLanguage === "en" ? "Likes" : "লাইক";
  const labelComments = currentLanguage === "en" ? "Comments" : "মন্তব্য";

  // Filter posts
  let posts = MOCK_COMMUNITY_POSTS.filter(post => {
    return currentFeedFilter === "all" || post.category === currentFeedFilter;
  });

  // Sort posts
  if (currentFeedSort === "latest") {
    posts.sort((a, b) => {
      const timeA = a.createdAt || (Date.now() - (parseInt(a.id.replace('post-', '')) || 0) * 3600000);
      const timeB = b.createdAt || (Date.now() - (parseInt(b.id.replace('post-', '')) || 0) * 3600000);
      return timeB - timeA;
    });
  } else if (currentFeedSort === "likes") {
    posts.sort((a, b) => b.likes - a.likes);
  }

  if (posts.length === 0) {
    feed.innerHTML = `
      <div class="glass-panel" style="text-align:center; padding:30px; grid-column:span 2;">
        <p style="color:var(--text-secondary); margin:0;">${currentLanguage === 'en' ? 'No posts in this category yet. Be the first to buzz!' : 'এই ক্যাটাগরিতে এখনো কোনো পোস্ট নেই। প্রথম পোস্টটি আপনিই করুন!'}</p>
      </div>
    `;
    return;
  }

  posts.forEach(post => {
    const postCard = document.createElement("div");
    postCard.className = "forum-card glass-panel";
    
    // Check if post has image URL
    const imageHtml = post.image 
      ? `<img src="${post.image}" alt="Post Image" class="forum-card-image" style="width: 100%; border-radius: 8px; margin-top: 10px; max-height: 220px; object-fit: cover;">`
      : "";

    // Generate Comments HTML
    const commentsListHtml = (post.comments || []).map(c => `
      <div class="comment-item">
        <div class="comment-meta">
          <span class="comment-author">${c.authorName}</span>
          <span>${c.timeAgo}</span>
        </div>
        <div>${c.content}</div>
      </div>
    `).join("");

    const isCommentsVisible = openedCommentsPosts[post.id] ? "flex" : "none";

    postCard.innerHTML = `
      <div class="forum-card-header">
        <div class="user-info-row">
          <img src="${post.avatar}" alt="Avatar" class="forum-avatar">
          <div class="user-meta">
            <span class="user-name">${post.authorName}</span>
            <span class="post-time">${post.timeAgo}</span>
          </div>
        </div>
        <span class="tag-bubble">${post.category}</span>
      </div>
      <div class="forum-card-body">
        <h3>${post.title}</h3>
        <p>${post.content}</p>
        ${imageHtml}
      </div>
      <div class="forum-card-footer">
        <button class="footer-action-btn ${post.liked ? 'active' : ''}" data-action="toggleLike" data-trigger="click" data-args="${post.id}">
          <svg viewBox="0 0 24 24"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
          <span>${post.likes} ${labelLikes}</span>
        </button>
        <button class="footer-action-btn" data-action="toggleComments" data-trigger="click" data-args="${post.id}">
          <svg viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
          <span>${post.commentsCount} ${labelComments}</span>
        </button>
      </div>
      
      <!-- Threaded Comments -->
      <div class="post-comments-container" id="comments-${post.id}" style="display: ${isCommentsVisible};">
        <div class="comments-list">
          ${commentsListHtml || `<p style="font-size: 0.75rem; color: var(--text-muted); text-align: center; margin: 5px 0;">${currentLanguage === 'en' ? 'No comments yet. Start the conversation!' : 'এখনো কোনো মন্তব্য নেই। আলোচনা শুরু করুন!'}</p>`}
        </div>
        <div class="comment-input-row">
          <input type="text" id="comment-input-${post.id}" placeholder="${currentLanguage === 'en' ? 'Add a comment...' : 'একটি মন্তব্য যোগ করুন...'}" onkeydown="if(event.key === 'Enter') addComment('${post.id}')">
          <button class="btn btn-primary btn-sm" data-action="addComment" data-trigger="click" data-args="${post.id}">➔</button>
        </div>
      </div>
    `;
    feed.appendChild(postCard);
  });
}

function toggleLike(postId) {
  const post = MOCK_COMMUNITY_POSTS.find(p => p.id === postId);
  if (!post) return;

  if (post.liked) {
    post.likes--;
    post.liked = false;
  } else {
    post.likes++;
    post.liked = true;
  }
  
  SafeStorage.setJSON("MOCK_COMMUNITY_POSTS", MOCK_COMMUNITY_POSTS);
  renderCommunityFeed();

  // Add micro-animation bounce effect on the specific clicked button
  setTimeout(() => {
    const btn = document.querySelector(`button[data-action="toggleLike"][data-args="${postId}"]`);
    if (btn) {
      btn.classList.add("animate-like");
      setTimeout(() => btn.classList.remove("animate-like"), 360);
    }
  }, 50);
}

function createNewPost() {
  const inputText = document.getElementById("postInputText");
  const inputImage = document.getElementById("postInputImage");
  const category = document.getElementById("postCategory").value;

  if (!inputText || !inputText.value.trim()) {
    const alertMsg = currentLanguage === "en" ? "Please write something to buzz, Dhaka!" : "দয়া করে ঢাকার গাড়ি নিয়ে কিছু লিখুন!";
    alert(alertMsg);
    return;
  }

  const words = inputText.value.trim().split(" ");
  const title = words.slice(0, 5).join(" ") + (words.length > 5 ? "..." : "");

  const newPost = {
    id: `post-${Date.now()}`,
    createdAt: Date.now(),
    authorName: currentLanguage === "en" ? "Enthusiast User" : "গাড়ি প্রেমী",
    avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=100", 
    timeAgo: currentLanguage === "en" ? "Just now" : "এইমাত্র",
    category: category,
    title: title,
    content: inputText.value.trim(),
    image: inputImage && inputImage.value.trim() ? inputImage.value.trim() : null,
    likes: 1,
    liked: true,
    commentsCount: 0,
    comments: []
  };

  MOCK_COMMUNITY_POSTS.unshift(newPost);
  
  SafeStorage.setJSON("MOCK_COMMUNITY_POSTS", MOCK_COMMUNITY_POSTS);
  
  inputText.value = "";
  if (inputImage) {
    inputImage.value = "";
    inputImage.style.display = "none";
  }
  renderCommunityFeed();
}

// ==========================================
// DIRECTORY ENGINE
// ==========================================
function renderDirectory(places) {
  const dirGrid = document.getElementById("directoryGrid");
  if (!dirGrid) return;
  dirGrid.innerHTML = "";

  if (places.length === 0) {
    const noResultText = currentLanguage === "en" 
      ? "No listings found matching your search in Dhaka."
      : "ঢাকায় আপনার অনুসন্ধানের সাথে মিলে এমন কোনো স্থান পাওয়া যায়নি।";
    dirGrid.innerHTML = `
      <div class="glass-panel" style="text-align: center; padding: 30px; grid-column: span 2;">
        <p>${noResultText}</p>
      </div>
    `;
    return;
  }

  const labelCall = currentLanguage === "en" ? "Call Hub" : "কল করুন";
  const labelCharger = currentLanguage === "en" ? "⚡ Charger" : "⚡ চার্জার";
  const labelWorkshop = currentLanguage === "en" ? "🔧 Workshop" : "🔧 ওয়ার্কশপ";
  const labelDetailing = currentLanguage === "en" ? "✨ Detailing" : "✨ ডিটেইলিং";
  const labelPort = currentLanguage === "en" ? "Charging Port" : "চার্জিং পোর্ট";
  const labelRepair = currentLanguage === "en" ? "Repair Hub" : "মেরামত কেন্দ্র";

  places.forEach(place => {
    const card = document.createElement("div");
    card.className = "directory-card glass-panel";
    
    let badgeLabel = "";
    let badgeClass = "";
    if (place.type === 'charger') {
      badgeLabel = labelCharger;
      badgeClass = "badge-primary";
    } else if (place.type === 'workshop') {
      badgeLabel = labelWorkshop;
      badgeClass = "badge-accent";
    } else if (place.type === 'detailing') {
      badgeLabel = labelDetailing;
      badgeClass = "badge-accent";
    }

    card.innerHTML = `
      <div class="dir-header">
        <h3 class="dir-title">${place.name}</h3>
        <span class="badge ${badgeClass}">${badgeLabel}</span>
      </div>
      
      <div class="dir-meta" style="flex-wrap: wrap; gap: 8px;">
        <span class="dir-area">${place.area}</span>
        <span class="dir-tag">${place.type === 'charger' ? labelPort : (place.type === 'detailing' ? (currentLanguage === 'en' ? 'Detailing & Wraps' : 'র‍্যাপ ও ডিটেইলিং') : labelRepair)}</span>
        <span class="dir-hours" style="font-size: 0.7rem; color: var(--text-secondary); background: rgba(255,255,255,0.05); padding: 2px 6px; border-radius: 4px;">🕒 ${place.hours || '9:00 AM - 8:00 PM'}</span>
      </div>

      <p class="dir-amenities">${place.amenities}</p>

      <div class="dir-footer" style="flex-wrap: wrap; gap: 10px;">
        <div class="status-indicator">
          <span class="status-pulse status-${place.status === 'active' ? 'active' : 'inactive'}"></span>
          <span>${place.statusLabel}</span>
        </div>
        <div style="display: flex; gap: 8px;">
          <a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place.name + ' ' + place.area)}" target="_blank" rel="noopener" class="btn-contact" style="background: rgba(255,255,255,0.05); border-color: var(--border-glass);">
            🗺️ ${currentLanguage === 'en' ? 'Directions' : 'দিকনির্দেশ'}
          </a>
          <a href="tel:${place.contact}" class="btn-contact">
            <svg class="icon" viewBox="0 0 24 24" style="width: 14px; height: 14px;"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
            ${labelCall}
          </a>
        </div>
      </div>
    `;
    dirGrid.appendChild(card);
  });
}

function setupDirectorySearch() {
  const searchInput = document.getElementById("directorySearchInput");
  if (searchInput) {
    searchInput.addEventListener("input", debounce((e) => {
      const term = e.target.value.toLowerCase();
      // Filter based on active badge type
      const activeBadge = document.querySelector("#directoryFilterBadges .dir-badge.active");
      const activeType = activeBadge ? (activeBadge.getAttribute("data-args") || activeBadge.getAttribute("data-type") || "all") : "all";
      
      const filtered = DIRECTORY_PLACES.filter(place => {
        const matchesSearch = place.name.toLowerCase().includes(term) || 
                              place.area.toLowerCase().includes(term) || 
                              place.amenities.toLowerCase().includes(term);
        const matchesType = activeType === "all" ? true : place.type === activeType;
        return matchesSearch && matchesType;
      });
      renderDirectory(filtered);
    }, 200));
  }
}

function filterDirectory(type, element) {
  const badges = document.querySelectorAll("#directoryFilterBadges .dir-badge");
  badges.forEach(b => b.classList.remove("active"));
  
  const targetElement = element || (window.event && window.event.target && window.event.target.classList.contains("dir-badge") ? window.event.target : null);
  if (targetElement) {
    targetElement.classList.add("active");
  } else {
    const activeBadge = document.querySelector(`#directoryFilterBadges .dir-badge[data-args="${type}"]`) || document.querySelector(`#directoryFilterBadges .dir-badge[data-type="${type}"]`);
    if (activeBadge) activeBadge.classList.add("active");
  }

  const searchInput = document.getElementById("directorySearchInput");
  const searchVal = searchInput ? searchInput.value.toLowerCase() : "";
  
  const filtered = DIRECTORY_PLACES.filter(place => {
    const matchesSearch = place.name.toLowerCase().includes(searchVal) || 
                          place.area.toLowerCase().includes(searchVal) || 
                          place.amenities.toLowerCase().includes(searchVal);
    const matchesType = type === "all" ? true : place.type === type;
    return matchesSearch && matchesType;
  });

  renderDirectory(filtered);
}

/* ==========================================
   FUTURISTIC FEATURES LOGIC
   ========================================== */

// 1. HUD Simulator
let hudAnimId = null;
let isHudRunning = false;
let currentSpeed = 0;
let targetSpeed = 0;
let currentSoc = 100;
let hudDecelInterval = null;

function setHudPaint(color) {
  document.getElementById('hudCarBodyPath').style.fill = color;
  document.querySelectorAll('.hud-paint-picker .paint-swatch').forEach(b => {
    if (b.getAttribute('data-args') === color) {
      b.classList.add('active');
    } else {
      b.classList.remove('active');
    }
  });
}

function toggleHudSimulation() {
  const btn = document.getElementById('btnStartHud');
  const radar = document.getElementById('hudRadarSweep');
  
  if (hudDecelInterval) {
    clearInterval(hudDecelInterval);
    hudDecelInterval = null;
  }
  
  if (!isHudRunning) {
    isHudRunning = true;
    cancelAnimationFrame(hudAnimId);
    btn.innerText = getTranslation("hud_stop_btn");
    btn.classList.add('btn-secondary');
    btn.classList.remove('btn-primary');
    radar.classList.add('radar-animating');
    targetSpeed = 120;
    hudAnimLoop();
  } else {
    isHudRunning = false;
    btn.innerText = getTranslation("hud_start_btn");
    btn.classList.add('btn-primary');
    btn.classList.remove('btn-secondary');
    radar.classList.remove('radar-animating');
    targetSpeed = 0;
    cancelAnimationFrame(hudAnimId);
    
    hudDecelInterval = setInterval(() => {
      currentSpeed -= 5;
      if (currentSpeed <= 0) { 
        currentSpeed = 0; 
        clearInterval(hudDecelInterval); 
        hudDecelInterval = null;
      }
      document.getElementById('hudSpeedVal').innerText = Math.round(currentSpeed);
    }, 50);
  }
}

function hudAnimLoop() {
  if (!isHudRunning) return;
  currentSpeed += (targetSpeed - currentSpeed) * 0.05;
  if (Math.abs(targetSpeed - currentSpeed) < 1) {
    targetSpeed = 80 + Math.random() * 40; 
  }
  document.getElementById('hudSpeedVal').innerText = Math.round(currentSpeed);
  
  currentSoc -= 0.01;
  if (currentSoc < 20) currentSoc = 20;
  const socVal = document.getElementById('hudSocVal');
  socVal.innerText = Math.round(currentSoc) + "%";
  if (currentSoc < 30) {
    socVal.style.color = "var(--danger)";
    socVal.style.textShadow = "0 0 10px var(--danger-glow)";
  } else if (currentSoc < 60) {
    socVal.style.color = "var(--accent)";
    socVal.style.textShadow = "0 0 10px var(--accent-glow)";
  } else {
    socVal.style.color = "var(--primary)";
    socVal.style.textShadow = "0 0 10px var(--primary-glow)";
  }

  hudAnimId = requestAnimationFrame(hudAnimLoop);
}

// 2. Highway Range Predictor
const HIGHWAY_ROUTES = [
  { id: 'ctg', name_en: 'Dhaka → Chattogram', name_bn: 'ঢাকা → চট্টগ্রাম', dist: 264 },
  { id: 'syl', name_en: 'Dhaka → Sylhet', name_bn: 'ঢাকা → সিলেট', dist: 240 },
  { id: 'raj', name_en: 'Dhaka → Rajshahi', name_bn: 'ঢাকা → রাজশাহী', dist: 260 },
  { id: 'cox', name_en: 'Dhaka → Cox\'s Bazar', name_bn: 'ঢাকা → কক্সবাজার', dist: 393 }
];

function initHighwaySim() {
  const routeSel = document.getElementById('highwayRouteSel');
  if (!routeSel) return;
  const savedRouteVal = routeSel.value;
  routeSel.innerHTML = HIGHWAY_ROUTES.map((r, i) => `<option value="${i}">${currentLanguage === 'en' ? r.name_en : r.name_bn}</option>`).join('');
  if (savedRouteVal !== "") routeSel.value = savedRouteVal;
  
  const evs = SHOWROOM_VEHICLES.filter(v => v.type === 'EV');
  const vehSel = document.getElementById('highwayVehicleSel');
  const savedVehVal = vehSel.value;
  vehSel.innerHTML = evs.map((v, i) => `<option value="${v.id}">${currentLanguage === 'en' ? v.name_en : v.name_bn}</option>`).join('');
  if (savedVehVal !== "") vehSel.value = savedVehVal;
  
  runHighwaySim();
}

function updateHwTrafficLabel(val) {
  const labels = ['highway_traffic_low', 'highway_traffic_med', 'highway_traffic_high'];
  const labelEl = document.getElementById('hwTrafficVal');
  if (labelEl) labelEl.innerText = getTranslation(labels[val]);
  if (typeof runHighwaySim === 'function') runHighwaySim();
}

function updateHwRainLabel(val) {
  const labels = ['highway_rain_none', 'highway_rain_light', 'highway_rain_heavy'];
  const labelEl = document.getElementById('hwRainVal');
  if (labelEl) labelEl.innerText = getTranslation(labels[val]);
  if (typeof runHighwaySim === 'function') runHighwaySim();
}

let runHighwaySim = function() {
  const routeIdx = document.getElementById('highwayRouteSel').value;
  const route = HIGHWAY_ROUTES[routeIdx];
  const vehId = document.getElementById('highwayVehicleSel').value;
  const ev = SHOWROOM_VEHICLES.find(v => v.id === vehId);
  if (!route || !ev) return;
  const temp = parseInt(document.getElementById('hwTempSlider').value);
  const traffic = parseInt(document.getElementById('hwTrafficSlider').value);
  const rain = parseInt(document.getElementById('hwRainSlider').value);

  const routeName = currentLanguage === 'en' ? route.name_en : route.name_bn;
  document.getElementById('mapDestLabel').innerText = routeName.includes('→') ? routeName.split('→')[1].trim() : routeName;

  let baseRange = parseInt(ev.specs.range_en.split(' ')[0]);
  
  let tempPenalty = 0;
  if (temp > 30) tempPenalty = (temp - 30) * 0.008;
  else if (temp < 25) tempPenalty = (25 - temp) * 0.005;
  
  const trafficPenalty = [0, 0.15, 0.28][traffic] ?? 0.15;
  const rainPenalty = [0, 0.05, 0.12][rain] ?? 0;

  const elevationEl = document.getElementById('hwElevationSel');
  let elevationPenalty = 0;
  if (elevationEl && elevationEl.value === 'hilly') elevationPenalty = 0.15;
  if (elevationEl && elevationEl.value === 'steep') elevationPenalty = 0.30;

  let totalPenalty = tempPenalty + trafficPenalty + rainPenalty + elevationPenalty;
  let actualRange = Math.max(10, Math.round(baseRange * (1 - totalPenalty)));

  document.getElementById('hwResRange').innerText = actualRange;

  let stops = Math.ceil(route.dist / actualRange) - 1;
  if (stops < 0) stops = 0;
  document.getElementById('hwResStops').innerText = stops;

  const stopsContainer = document.getElementById('mapChargingStops');
  stopsContainer.innerHTML = '';
  if (stops > 0) {
    let interval = 100 / (stops + 1);
    for (let i = 1; i <= stops; i++) {
      let icon = document.createElement('div');
      icon.className = 'charging-marker';
      icon.innerText = '⚡';
      icon.style.left = (interval * i) + '%';
      stopsContainer.appendChild(icon);
    }
  }
}

// 3. Synthetic Sci-Fi Engine Soundscape
let audioCtx = null;
let engineOsc1 = null;
let engineOsc2 = null;
let engineGain = null;
let engineLfo = null;
let isEngineRunning = false;
let currentTone = 'hypercar';
let throttleVal = 0;
let engineRestartTimeout = null;
let engineStopTimeout = null;

function toggleSoundscapePanel() {
  const panel = document.getElementById('soundscapePanel');
  panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
}

function initAudio() {
  if (!audioCtx) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioContext();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

function setEngineTone(tone) {
  currentTone = tone;
  document.querySelectorAll('.tone-preset-chips .filter-chip').forEach(b => b.classList.remove('active'));
  let btnId = '';
  if (tone==='hypercar') btnId = 'tonePresetHypercar';
  else if (tone==='deep') btnId = 'tonePresetDeep';
  else btnId = 'tonePresetCyber';
  document.getElementById(btnId).classList.add('active');
  
  if (engineRestartTimeout) {
    clearTimeout(engineRestartTimeout);
    engineRestartTimeout = null;
  }
  
  if (isEngineRunning) {
    stopEngineSound();
    engineRestartTimeout = setTimeout(startEngineSound, 600);
  }
}

function startEngineSound() {
  if (engineRestartTimeout) {
    clearTimeout(engineRestartTimeout);
    engineRestartTimeout = null;
  }
  if (engineStopTimeout) {
    clearTimeout(engineStopTimeout);
    engineStopTimeout = null;
  }
  initAudio();
  if (engineOsc1) { try { engineOsc1.stop(); engineOsc1.disconnect(); } catch(e){} }
  if (engineOsc2) { try { engineOsc2.stop(); engineOsc2.disconnect(); } catch(e){} }
  if (engineLfo) { try { engineLfo.stop(); engineLfo.disconnect(); } catch(e){} }

  isEngineRunning = true;
  engineGain = audioCtx.createGain();
  engineGain.connect(audioCtx.destination);
  engineGain.gain.setValueAtTime(0, audioCtx.currentTime);
  engineGain.gain.linearRampToValueAtTime(0.3, audioCtx.currentTime + 1);

  engineOsc1 = audioCtx.createOscillator();
  engineOsc2 = audioCtx.createOscillator();
  engineLfo = audioCtx.createOscillator();
  let lfoGain = audioCtx.createGain();

  engineLfo.connect(lfoGain);
  lfoGain.connect(engineOsc1.frequency);

  if (currentTone === 'hypercar') {
    engineOsc1.type = 'sawtooth';
    engineOsc1.frequency.value = 180;
    engineOsc2.type = 'sine';
    engineOsc2.frequency.value = 360;
    engineLfo.frequency.value = 5;
    lfoGain.gain.value = 10;
  } else if (currentTone === 'deep') {
    engineOsc1.type = 'sine';
    engineOsc1.frequency.value = 60;
    engineOsc2.type = 'triangle';
    engineOsc2.frequency.value = 120;
    engineLfo.frequency.value = 2;
    lfoGain.gain.value = 5;
  } else { 
    engineOsc1.type = 'triangle';
    engineOsc1.frequency.value = 40;
    engineOsc2.type = 'square';
    engineOsc2.frequency.value = 80;
    engineLfo.frequency.value = 10;
    lfoGain.gain.value = 20;
  }

  engineOsc1.connect(engineGain);
  engineOsc2.connect(engineGain);
  
  engineOsc1.start();
  engineOsc2.start();
  engineLfo.start();

  document.getElementById('startEngineBtn').classList.add('active');
  const status = document.getElementById('engineStatus');
  status.innerText = getTranslation("sound_status_idle");
  status.className = "engine-status active";
  document.getElementById('acceleratorPedal').disabled = false;
  
  const btn = document.getElementById('startEngineBtn');
  let ripple = document.createElement('div');
  ripple.className = 'engine-ripple';
  btn.appendChild(ripple);
  setTimeout(()=> { if (ripple.parentNode) ripple.parentNode.removeChild(ripple); }, 1000);
}

function stopEngineSound() {
  if (engineRestartTimeout) {
    clearTimeout(engineRestartTimeout);
    engineRestartTimeout = null;
  }
  if (engineStopTimeout) {
    clearTimeout(engineStopTimeout);
    engineStopTimeout = null;
  }
  if (!isEngineRunning) {
    if (engineOsc1) { try { engineOsc1.stop(); engineOsc1.disconnect(); } catch(e){} engineOsc1 = null; }
    if (engineOsc2) { try { engineOsc2.stop(); engineOsc2.disconnect(); } catch(e){} engineOsc2 = null; }
    if (engineLfo) { try { engineLfo.stop(); engineLfo.disconnect(); } catch(e){} engineLfo = null; }
    return;
  }
  isEngineRunning = false;
  
  if (engineGain && audioCtx) {
    try {
      engineGain.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.5);
    } catch (e) {}
  }
  engineStopTimeout = setTimeout(() => {
    if (engineOsc1) { try { engineOsc1.stop(); engineOsc1.disconnect(); } catch(e){} engineOsc1 = null; }
    if (engineOsc2) { try { engineOsc2.stop(); engineOsc2.disconnect(); } catch(e){} engineOsc2 = null; }
    if (engineLfo) { try { engineLfo.stop(); engineLfo.disconnect(); } catch(e){} engineLfo = null; }
    engineStopTimeout = null;
  }, 500);

  document.getElementById('startEngineBtn')?.classList.remove('active');
  const status = document.getElementById('engineStatus');
  if (status) {
    status.innerText = getTranslation("sound_status_off");
    status.className = "engine-status";
  }
  const pedal = document.getElementById('acceleratorPedal');
  if (pedal) {
    pedal.value = 0;
    pedal.disabled = true;
  }
  throttleVal = 0;
}

function toggleEngineSound() {
  if (isEngineRunning) stopEngineSound();
  else startEngineSound();
}

function updateThrottle(val) {
  if (!isEngineRunning) return;
  throttleVal = val / 100;
  
  let baseFreq1 = 180;
  if (currentTone === 'deep') baseFreq1 = 60;
  else if (currentTone === 'cyber') baseFreq1 = 40;
  
  const newFreq = baseFreq1 + (baseFreq1 * 2 * throttleVal);
  engineOsc1.frequency.setTargetAtTime(newFreq, audioCtx.currentTime, 0.1);
  engineOsc2.frequency.setTargetAtTime(newFreq * 2, audioCtx.currentTime, 0.1);
  
  engineGain.gain.setTargetAtTime(0.3 + (throttleVal * 0.3), audioCtx.currentTime, 0.1);

  const status = document.getElementById('engineStatus');
  if (throttleVal > 0.1) {
    status.innerText = getTranslation("sound_status_rev");
    status.className = "engine-status revving";
  } else {
    status.innerText = getTranslation("sound_status_idle");
    status.className = "engine-status active";
  }
}

// 4. Ambient Solar Canopy Tracker
let solarTrackerInterval = null;

function initSolarTracker() {
  if (solarTrackerInterval) {
    clearInterval(solarTrackerInterval);
    solarTrackerInterval = null;
  }
  solarTrackerInterval = setInterval(updateSolarTracker, 1000);
  updateSolarTracker();
}

function updateSolarTracker() {
  const now = new Date();
  const hours = now.getHours();
  const minutes = now.getMinutes();
  
  const ampm = hours >= 12 ? 'PM' : 'AM';
  const h12 = hours % 12 || 12;
  const minStr = minutes < 10 ? '0' + minutes : minutes;
  const clockEl = document.getElementById('solarLiveClock');
  if(clockEl) clockEl.innerText = `${h12}:${minStr} ${ampm}`;

  const timeInHours = hours + (minutes/60);
  let sunAngle = 0; 
  let intensity = 0; 
  
  if (timeInHours > 6 && timeInHours < 18) {
    const percentDay = (timeInHours - 6) / 12;
    sunAngle = (percentDay * 180) - 90;
    intensity = Math.sin(percentDay * Math.PI) * 1000;
  } else {
    sunAngle = 90;
    intensity = 0;
  }

  const arc = document.getElementById('solarSunArc');
  if (arc) arc.style.transform = `rotate(${sunAngle}deg)`;
  
  const intensityEl = document.getElementById('solarIntensityVal');
  if (intensityEl) intensityEl.innerText = Math.round(intensity);

  const wave = document.querySelector('.solar-energy-wave');
  if (wave) {
    if (intensity > 0) {
      wave.classList.add('solar-wave-animating');
      wave.style.animationDuration = `${Math.max(0.5, 3 - (intensity/500))}s`;
      wave.style.opacity = 0.3 + (intensity/1500);
    } else {
      wave.classList.remove('solar-wave-animating');
      wave.style.opacity = 0.1;
    }
  }

  const yieldEl = document.getElementById('solarYieldVal');
  if (yieldEl) {
    let yieldKwh = 0;
    if (timeInHours > 6) {
      const activeHours = Math.min(timeInHours, 18) - 6;
      yieldKwh = activeHours * 1.0 * 0.22 * 0.6;
    }
    yieldEl.innerText = yieldKwh.toFixed(2);
  }
}

// 5. Interactive Swipe-to-Compare Deck
let draggedCarId = null;

function initCompareDeck() {
  const deck = document.getElementById('compareDeck');
  if (!deck) return;
  deck.innerHTML = SHOWROOM_VEHICLES.map(v => `
    <div class="compare-mini-card" role="button" tabindex="0" draggable="true" ondragstart="drag(event, '${v.id}')" data-action="selectCarForCompare" data-trigger="click" data-args="${v.id}" aria-label="Select ${currentLanguage === 'en' ? v.name_en : v.name_bn} for comparison">
      <img src="${v.image}" alt="${v.name_en}">
      <div class="compare-mini-name">${currentLanguage === 'en' ? v.name_en : v.name_bn}</div>
      <div class="compare-mini-spec">${v.type} - ${v.body}</div>
    </div>
  `).join('');
}

function selectCarForCompare(carId) {
  const slotA = document.getElementById('compareSlotA');
  const slotB = document.getElementById('compareSlotB');
  if (!slotA || !slotB) return;
  
  if (!slotA.classList.contains('filled')) {
    populateCompareSlot('A', carId);
  } else if (!slotB.classList.contains('filled')) {
    populateCompareSlot('B', carId);
  } else {
    populateCompareSlot('B', carId);
  }
}
window.selectCarForCompare = selectCarForCompare;

function populateCompareSlot(slotLetter, carId) {
  const slot = document.getElementById(`compareSlot${slotLetter}`);
  if (!slot) return;
  const v = SHOWROOM_VEHICLES.find(x => x.id === carId);
  if (!v) return;

  slot.dataset.carId = carId;
  slot.classList.add('filled');
  
  const ph = slot.querySelector('.slot-placeholder');
  const sc = slot.querySelector('.slot-content');
  if (ph) ph.style.display = 'none';
  if (sc) {
    sc.style.display = 'flex';
    sc.innerHTML = `
      <img src="${v.image}" alt="${v.name_en}">
      <h4>${currentLanguage === 'en' ? v.name_en : v.name_bn}</h4>
      <p>৳ ${getLandedPriceValue(v.baseCnfUsd, v.type).toLocaleString()}</p>
    `;
  }
  checkComparison();
}

function drag(ev, carId) {
  draggedCarId = carId;
  if (ev.dataTransfer) {
    ev.dataTransfer.setData("text", carId);
  }
}

function allowDrop(ev) {
  ev.preventDefault();
  ev.currentTarget.classList.add('drag-over');
}

function handleDrop(slotLetter, ev) {
  ev.preventDefault();
  const slot = document.getElementById(`compareSlot${slotLetter}`);
  if (!slot) return;
  slot.classList.remove('drag-over');
  let carId = ev.dataTransfer ? ev.dataTransfer.getData("text") : null;
  if (!carId) carId = draggedCarId;
  if (!carId) return;

  populateCompareSlot(slotLetter, carId);
}

function clearComparison() {
  draggedCarId = null;
  const slots = ['A', 'B'];
  slots.forEach(l => {
    const slot = document.getElementById(`compareSlot${l}`);
    if(!slot) return;
    slot.classList.remove('filled');
    slot.removeAttribute('data-car-id');
    const ph = slot.querySelector('.slot-placeholder');
    const sc = slot.querySelector('.slot-content');
    if(ph) ph.style.display = 'block';
    if(sc) sc.style.display = 'none';
  });
  const resPanel = document.getElementById('compareResults');
  if(resPanel) resPanel.style.display = 'none';
}

function checkComparison() {
  const slotA = document.getElementById('compareSlotA');
  const slotB = document.getElementById('compareSlotB');
  if (slotA && slotB && slotA.dataset.carId && slotB.dataset.carId) {
    renderComparison(slotA.dataset.carId, slotB.dataset.carId);
  }
}

function extractNumber(str) {
  if(!str) return 0;
  const match = String(str).match(/(\d+(?:\.\d+)?)/);
  return match ? parseFloat(match[1]) : 0;
}

function renderComparison(idA, idB) {
  const vA = SHOWROOM_VEHICLES.find(x => x.id === idA);
  const vB = SHOWROOM_VEHICLES.find(x => x.id === idB);
  const resPanel = document.getElementById('compareResults');
  if(!resPanel) return;
  
  const pA = getLandedPriceValue(vA.baseCnfUsd, vA.type);
  const pB = getLandedPriceValue(vB.baseCnfUsd, vB.type);
  
  const bA = extractNumber(vA.specs.battery_en) || 0;
  const bB = extractNumber(vB.specs.battery_en) || 0;
  
  const rA = extractNumber(vA.specs.range_en) || 0;
  const rB = extractNumber(vB.specs.range_en) || 0;
  
  const powA = extractNumber(vA.specs.power_en) || 0;
  const powB = extractNumber(vB.specs.power_en) || 0;
  
  const clA = extractNumber(vA.specs.clearance_en) || 0;
  const clB = extractNumber(vB.specs.clearance_en) || 0;

  const makeRow = (labelKey, valA, valB, numA, numB, reverseWinner=false) => {
    let winA = reverseWinner ? numA < numB : numA > numB;
    let winB = reverseWinner ? numB < numA : numB > numA;
    if (numA === numB) { winA = false; winB = false; }
    let max = Math.max(numA, numB);
    let pctA = max > 0 ? (numA / max) * 100 : 50;
    let pctB = max > 0 ? (numB / max) * 100 : 50;
    
    let winLabel = getTranslation('winner');
    
    return `
      <div class="compare-row">
        <div class="compare-val val-a">${valA} ${winA ? `<span class="winner-badge">${winLabel}</span>` : ''}</div>
        <div class="compare-bar-container">
          <div class="compare-bar-a" style="width:${pctA}%;"></div>
          <div class="compare-bar-b" style="width:${pctB}%;"></div>
        </div>
        <div class="compare-label" data-i18n="${labelKey}">${getTranslation(labelKey)}</div>
        <div class="compare-val val-b">${winB ? `<span class="winner-badge">${winLabel}</span>` : ''} ${valB}</div>
      </div>
    `;
  };

  resPanel.innerHTML = `
    ${makeRow('compare_price', '৳'+(pA/100000).toFixed(1)+'L', '৳'+(pB/100000).toFixed(1)+'L', pA, pB, true)}
    ${makeRow('compare_battery', bA+' kWh', bB+' kWh', bA, bB)}
    ${makeRow('compare_range', rA+' km', rB+' km', rA, rB)}
    ${makeRow('compare_power', powA+' HP', powB+' HP', powA, powB)}
    ${makeRow('compare_clearance', clA+' mm', clB+' mm', clA, clB)}
  `;
  resPanel.style.display = 'block';
}

// Hook into existing init
document.addEventListener("DOMContentLoaded", () => {
  setTimeout(() => {
    if (typeof initHighwaySim === 'function') initHighwaySim();
    if (typeof initSolarTracker === 'function') initSolarTracker();
    if (typeof initCompareDeck === 'function') initCompareDeck();
  }, 500);

  // Input Validation Logic
  document.body.addEventListener('input', (e) => {
    const el = e.target;
    if (el.tagName === 'INPUT' && (el.type === 'number' || el.type === 'text')) {
      if (!el.checkValidity() || (el.type === 'number' && Number(el.value) < 0)) {
        el.style.borderColor = 'var(--danger)';
        el.style.boxShadow = '0 0 5px var(--danger-glow)';
      } else {
        el.style.borderColor = '';
        el.style.boxShadow = '';
      }
    }
  });

  // Apply debounce to sliders
  runHighwaySim = debounce(runHighwaySim, 150);
  window.runHighwaySim = runHighwaySim;
  updateWidgetCost = debounce(updateWidgetCost, 100);
  window.updateWidgetCost = updateWidgetCost;

  // Sticky Header, FAB Scroll Logic & Parallax Hero
  const header = document.querySelector('.app-header');
  const fab = document.getElementById('scrollTopFab');
  const heroOverlay = document.querySelector('.hero-overlay');
  
  window.addEventListener('scroll', debounce(() => {
    const scrollY = window.scrollY;
    
    if (scrollY > 50) {
      if (header) header.classList.add('scrolled');
    } else {
      if (header) header.classList.remove('scrolled');
    }

    if (scrollY > 300) {
      if (fab) fab.classList.add('visible');
    } else {
      if (fab) fab.classList.remove('visible');
    }
    
    // Parallax
    if (heroOverlay && scrollY < 500) {
      heroOverlay.style.transform = `translateY(${scrollY * 0.4}px)`;
    }
  }, 10)); // very light debounce for scroll

  // Intersection Observer for staggered fade-up animations
  const fadeUpObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });

  // Expose observer globally so dynamic renders can use it
  window.EVBUZ.observeFadeElements = function() {
    document.querySelectorAll('.fade-up-element:not(.is-visible)').forEach(el => {
      fadeUpObserver.observe(el);
    });
  };

  // Initial observation
  setTimeout(window.EVBUZ.observeFadeElements, 500);
});

window.scrollToTop = function() {
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

// ==========================================
// PRIVACY & COOKIE CONSENT BANNER LOGIC [NEW]
// ==========================================
window.initPrivacyBanner = function() {
  const banner = document.getElementById("privacyBanner");
  if (!banner) return;
  const consent = SafeStorage.get("EVBUZ_PRIVACY_CONSENT");
  if (!consent) {
    setTimeout(() => {
      banner.style.display = "block";
    }, 1000);
  }
};

window.dismissPrivacyBanner = function(choice) {
  const banner = document.getElementById("privacyBanner");
  if (banner) {
    banner.style.display = "none";
    SafeStorage.set("EVBUZ_PRIVACY_CONSENT", choice);
    console.log(`[Privacy] User choice: ${choice}`);
  }
};

window.initChangelogModal = function() {
  const modal = document.getElementById("changelogModal");
  if (!modal) return;
  const shownVersion = SafeStorage.get("EVBUZ_SHOWN_VERSION");
  if (shownVersion !== "2.0") {
    setTimeout(() => {
      modal.classList.add("active-modal");
      openModalLock();
    }, 2000);
  }
};

window.closeChangelogModal = function() {
  const modal = document.getElementById("changelogModal");
  if (modal) {
    modal.classList.remove("active-modal");
    closeModalUnlock();
    SafeStorage.set("EVBUZ_SHOWN_VERSION", "2.0");
  }
};



// Fixed-price therapy packages shown on /pricing: the same Solo and Couple
// cards the old site (saltworld.in/pricing) sold, with the same names, "was"
// prices, Popular tags and what's included.
//
// Prices are NOT stored here. packagePrice() works them out from the therapy
// catalog and lib/combo-pricing.js, exactly as the booking engine
// (lib/pricing.js computeQuote) charges them, so a card can never show a
// price the customer isn't charged. tests/automated/pricing-packages.live
// checks every card against computeQuote.
//
// "Experience Now" opens /book?package=<slug>, which starts the booking on
// the Date & time step with these therapies, Solo/Couple and the float
// length already chosen.

import { resolveComboPrice } from '@/lib/combo-pricing';

export const PACKAGE_THERAPIES = {
  salt:  'salt-therapy',
  float: 'float-therapy',
  sauna: 'infrared-sauna',
  cold:  'cold-plunge',
  light: 'red-light-therapy',
};

const RAW = [
  { slug: "solo-salt-cave", mode: "solo", name: "Salt Cave", t: ["salt"], includes: ["Salt Cave Experience – 60 mins","Freshly made soothing hot drink"] },
  { slug: "solo-float-60", mode: "solo", name: "Float 60", t: ["float"], float: 60, popular: true, includes: ["Float Experience – 60 mins","Freshly made refreshing cold drink"] },
  { slug: "solo-ice-cold-plunge", mode: "solo", name: "Ice Cold Plunge", t: ["cold"], popular: true, includes: ["Ice Cold Plunge – 30 mins","Freshly made soothing warm drink"] },
  { slug: "solo-float-90", mode: "solo", name: "Float 90", t: ["float"], float: 90, includes: ["Float Experience – 90 mins","Freshly made refreshing cold drink"] },
  { slug: "solo-infrared-sauna", mode: "solo", name: "Infrared Sauna", t: ["sauna"], popular: true, includes: ["Infrared Sauna – 30 mins","Freshly made refreshing cold drink"] },
  { slug: "solo-salt-day-out-1", mode: "solo", name: "Salt Day Out 1", t: ["salt","float"], float: 60, was: 5140, popular: true, includes: ["Freshly made soothing hot drink","Salt Cave Experience – 60 mins","Float Experience – 60 mins","Freshly made refreshing cold drink"] },
  { slug: "solo-salt-day-out-2", mode: "solo", name: "Salt Day Out 2", t: ["salt","float"], float: 90, was: 5340, includes: ["Freshly made soothing hot drink","Salt Cave Experience – 60 mins","Float Experience – 90 mins","Freshly made refreshing cold drink"] },
  { slug: "solo-hot-and-cold-contrast", mode: "solo", name: "Hot & Cold Contrast", t: ["sauna","cold"], was: 3560, popular: true, includes: ["Anti-oxidant Alkaline water","Infrared Sauna – 30 mins","Freshly made refreshing cold drink","Ice Cold Plunge – 30 mins","Freshly made soothing warm drink"] },
  { slug: "solo-salt-and-ice-duo", mode: "solo", name: "Salt & Ice Duo", t: ["salt","cold"], was: 2740, includes: ["Freshly made soothing hot drink","Salt Cave Experience – 60 mins","Ice Cold Plunge – 30 mins","Freshly made soothing warm drink"] },
  { slug: "solo-salt-and-sauna-duo", mode: "solo", name: "Salt & Sauna Duo", t: ["salt","sauna"], was: 4380, includes: ["Freshly made soothing hot drink","Salt Cave Experience – 60 mins","Anti-oxidant Alkaline water","Infrared Sauna – 30 mins","Freshly made refreshing cold drink"] },
  { slug: "solo-float-and-ice-fusion-1", mode: "solo", name: "Float & Ice Fusion 1", t: ["float","cold"], float: 60, was: 4320, includes: ["Float Experience – 60 mins","Freshly made refreshing cold drink","Ice Cold Plunge – 30 mins","Freshly made soothing warm drink"] },
  { slug: "solo-float-and-ice-fusion-2", mode: "solo", name: "Float & Ice Fusion 2", t: ["float","cold"], float: 90, was: 4520, includes: ["Float Experience – 90 mins","Freshly made refreshing cold drink","Ice Cold Plunge – 30 mins","Freshly made soothing warm drink"] },
  { slug: "solo-salt-sauna-and-ice-blend", mode: "solo", name: "Salt, Sauna & Ice Blend", t: ["salt","sauna","cold"], was: 5340, includes: ["Salt Cave Experience – 60 mins","Freshly made soothing hot drink","Infrared Sauna – 30 mins","Freshly made refreshing cold drink","Ice Cold Plunge – 30 mins","Freshly made soothing warm drink"] },
  { slug: "solo-float-sauna-ice-bundle-1", mode: "solo", name: "Float, Sauna, Ice Bundle 1", t: ["float","sauna","cold"], float: 60, was: 6920, includes: ["Float Experience – 60 mins","Freshly made refreshing cold drink","Infrared Sauna – 30 mins","Freshly made refreshing cold drink","Ice Cold Plunge – 30 mins","Freshly made soothing warm drink"] },
  { slug: "solo-float-sauna-ice-bundle-2", mode: "solo", name: "Float, Sauna, Ice Bundle 2", t: ["float","sauna","cold"], float: 90, was: 7120, includes: ["Float Experience – 90 mins","Freshly made refreshing cold drink","Infrared Sauna – 30 mins","Freshly made refreshing cold drink","Ice Cold Plunge – 30 mins","Freshly made soothing warm drink"] },
  { slug: "solo-salt-float-ice-delight-1", mode: "solo", name: "Salt, Float, Ice Delight 1", t: ["salt","float","cold"], float: 60, was: 6100, includes: ["Freshly made soothing hot drink","Salt Cave Experience – 60 mins","Float Experience – 60 mins","Freshly made refreshing cold drink","Ice Cold Plunge – 30 mins","Freshly made soothing warm drink"] },
  { slug: "solo-salt-float-ice-delight-2", mode: "solo", name: "Salt, Float, Ice Delight 2", t: ["salt","float","cold"], float: 90, was: 6300, includes: ["Freshly made soothing hot drink","Salt Cave Experience – 60 mins","Float Experience – 90 mins","Freshly made refreshing cold drink","Ice Cold Plunge – 30 mins","Freshly made soothing warm drink"] },
  { slug: "solo-float-and-sauna-fusion-1", mode: "solo", name: "Float & Sauna Fusion 1", t: ["float","sauna"], float: 60, was: 5960, includes: ["Float Experience – 60 mins","Freshly made refreshing cold drink","Infrared Sauna – 30 mins","Freshly made refreshing cold drink"] },
  { slug: "solo-float-and-sauna-fusion-2", mode: "solo", name: "Float & Sauna Fusion 2", t: ["float","sauna"], float: 90, was: 6160, includes: ["Float Experience – 90 mins","Freshly made refreshing cold drink","Infrared Sauna – 30 mins","Freshly made refreshing cold drink"] },
  { slug: "solo-salt-float-and-sauna-trio-1", mode: "solo", name: "Salt, Float & Sauna Trio 1", t: ["salt","float","sauna"], float: 60, was: 7740, includes: ["Freshly made soothing hot drink","Salt Cave Experience – 60 mins","Float Experience – 60 mins","Freshly made refreshing cold drink","Infrared Sauna – 30 mins","Freshly made refreshing cold drink"] },
  { slug: "solo-salt-float-and-sauna-trio-2", mode: "solo", name: "Salt, Float & Sauna Trio 2", t: ["salt","float","sauna"], float: 90, was: 7940, includes: ["Freshly made soothing hot drink","Salt Cave Experience – 60 mins","Float Experience – 90 mins","Freshly made refreshing cold drink","Infrared Sauna – 30 mins","Freshly made refreshing cold drink"] },
  { slug: "solo-wellness-day-out-1", mode: "solo", name: "Wellness Day Out 1", t: ["salt","float","sauna","cold"], float: 60, was: 8700, popular: true, includes: ["Freshly made soothing hot drink","Salt Cave Experience – 60 mins","Float Experience – 60 mins","Freshly made refreshing cold drink","Infrared Sauna – 30 mins","Freshly made refreshing cold drink","Ice Cold Plunge – 30 mins","Freshly made soothing warm drink"] },
  { slug: "solo-wellness-day-out-2", mode: "solo", name: "Wellness Day Out 2", t: ["salt","float","sauna","cold"], float: 90, was: 8900, includes: ["Freshly made soothing hot drink","Salt Cave Experience – 60 mins","Float Experience – 90 mins","Freshly made refreshing cold drink","Infrared Sauna – 30 mins","Freshly made refreshing cold drink","Ice Cold Plunge – 30 mins","Freshly made soothing warm drink"] },
  { slug: "solo-red-light-therapy", mode: "solo", name: "Red Light Therapy", t: ["light"], includes: ["Full body Red Light Therapy – 30 mins","Freshly made refreshing cold drink"] },
  { slug: "solo-salt-and-light-core", mode: "solo", name: "Salt & Light Core", t: ["salt","light"], was: 3980, includes: ["Salt Cave Experience – 60 mins","Freshly made soothing hot drink","Full body Red Light Therapy – 30 mins","Freshly made refreshing cold drink"] },
  { slug: "solo-float-and-light-refresh-1", mode: "solo", name: "Float & Light Refresh 1", t: ["float","light"], float: 60, was: 5560, includes: ["Float Experience – 60 mins","Freshly made refreshing cold drink","Full body Red Light Therapy – 30 mins","Anti-oxidant Alkaline water"] },
  { slug: "solo-float-and-light-refresh-2", mode: "solo", name: "Float & Light Refresh 2", t: ["float","light"], float: 90, was: 5760, includes: ["Float Experience – 90 mins","Freshly made refreshing cold drink","Full body Red Light Therapy – 30 mins","Anti-oxidant Alkaline water"] },
  { slug: "solo-ir-sauna-and-red-light-optima", mode: "solo", name: "IR Sauna & Red Light Optima", t: ["sauna","light"], was: 4800, includes: ["Anti-oxidant Alkaline water","Infrared Sauna – 30 mins","Full body Red Light Therapy – 30 mins","Freshly made refreshing cold drink"] },
  { slug: "solo-light-and-ice-reflect", mode: "solo", name: "Light & Ice Reflect", t: ["cold","light"], was: 3160, includes: ["Freshly made refreshing cold drink","Full body Red Light Therapy – 30 mins","Ice Cold Plunge – 30 mins","Freshly made soothing warm drink"] },
  { slug: "solo-salt-float-and-light-ultimate-1", mode: "solo", name: "Salt, Float & Light Ultimate 1", t: ["salt","float","light"], float: 60, was: 7340, includes: ["Freshly made soothing hot drink","Salt Cave Experience – 60 mins","Float Experience – 60 mins","Full body Red Light Therapy – 30 mins","Freshly made refreshing cold drink"] },
  { slug: "solo-salt-float-and-light-ultimate-2", mode: "solo", name: "Salt, Float & Light Ultimate 2", t: ["salt","float","light"], float: 90, was: 7540, popular: true, includes: ["Freshly made soothing hot drink","Salt Cave Experience – 60 mins","Float Experience – 90 mins","Full body Red Light Therapy – 30 mins","Freshly made refreshing cold drink"] },
  { slug: "solo-light-sauna-and-ice-treat", mode: "solo", name: "Light, Sauna & Ice Treat", t: ["sauna","cold","light"], was: 5760, includes: ["Freshly made refreshing cold drink","Full body Red Light Therapy – 30 mins","Anti-oxidant Alkaline water","Infrared Sauna – 30 mins","Ice Cold Plunge – 30 mins","Freshly made soothing warm drink"] },
  { slug: "solo-salt-light-sauna-detox", mode: "solo", name: "Salt, Light, Sauna Detox", t: ["salt","sauna","light"], was: 6580, includes: ["Salt Cave Experience – 60 mins","Freshly made soothing hot drink","Full body Red Light Therapy – 30 mins","Anti-oxidant Alkaline water","Infrared Sauna – 30 mins","Freshly made refreshing cold drink"] },
  { slug: "solo-salt-light-ice-chill", mode: "solo", name: "Salt, Light, Ice Chill", t: ["salt","cold","light"], was: 4940, includes: ["Salt Cave Experience – 60 mins","Freshly made soothing hot drink","Full body Red Light Therapy – 30 mins","Ice Cold Plunge – 30 mins","Anti-oxidant Alkaline water"] },
  { slug: "solo-float-light-sauna-radiant-1", mode: "solo", name: "Float, Light, Sauna Radiant 1", t: ["float","sauna","light"], float: 60, was: 8160, includes: ["Float Experience – 60 mins","Freshly made refreshing cold drink","Full body Red Light Therapy – 30 mins","Anti-oxidant Alkaline water","Infrared Sauna – 30 mins","Freshly made refreshing cold drink"] },
  { slug: "solo-float-light-sauna-radiant-2", mode: "solo", name: "Float, Light, Sauna Radiant 2", t: ["float","sauna","light"], float: 90, was: 8360, includes: ["Float Experience – 90 mins","Freshly made refreshing cold drink","Full body Red Light Therapy – 30 mins","Anti-oxidant Alkaline water","Infrared Sauna – 30 mins","Freshly made refreshing cold drink"] },
  { slug: "solo-float-light-and-ice-restore-1", mode: "solo", name: "Float, Light & Ice Restore 1", t: ["float","cold","light"], float: 60, was: 6520, includes: ["Float Experience – 60 mins","Freshly made refreshing cold drink","Full body Red Light Therapy – 30 mins","Ice Cold Plunge – 30 mins","Freshly made soothing warm drink"] },
  { slug: "solo-float-light-and-ice-restore-2", mode: "solo", name: "Float, Light & Ice Restore 2", t: ["float","cold","light"], float: 90, was: 6720, includes: ["Float Experience – 90 mins","Freshly made refreshing cold drink","Full body Red Light Therapy – 30 mins","Ice Cold Plunge – 30 mins","Freshly made soothing warm drink"] },
  { slug: "solo-salt-light-sauna-and-ice-reset", mode: "solo", name: "Salt, Light, Sauna & Ice Reset", t: ["salt","sauna","cold","light"], was: 7540, includes: ["Salt Cave Experience – 60 mins","Freshly made soothing hot drink","Full body Red Light Therapy – 30 mins","Freshly made refreshing cold drink","Infrared Sauna – 30 mins","Ice Cold Plunge – 30 mins","Anti-oxidant Alkaline water"] },
  { slug: "solo-salt-float-sauna-light-combo-1", mode: "solo", name: "Salt, Float, Sauna, Light Combo 1", t: ["salt","float","sauna","light"], float: 60, was: 9940, includes: ["Freshly made soothing hot drink","Salt Cave Experience – 60 mins","Float Experience – 60 mins","Anti-oxidant Alkaline water","Infrared Sauna – 30 mins","Full body Red Light Therapy – 30 mins","Freshly made refreshing cold drink"] },
  { slug: "solo-salt-float-sauna-and-light-combo-2", mode: "solo", name: "Salt, Float, Sauna & Light Combo 2", t: ["salt","float","sauna","light"], float: 90, was: 10140, includes: ["Freshly made soothing hot drink","Salt Cave Experience – 60 mins","Float Experience – 90 mins","Freshly made refreshing cold drink","Infrared Sauna – 30 mins","Full body Red Light Therapy – 30 mins","Freshly made refreshing cold drink"] },
  { slug: "solo-float-light-sauna-ice-glow-1", mode: "solo", name: "Float, Light, Sauna, Ice Glow 1", t: ["float","sauna","cold","light"], float: 60, was: 9120, includes: ["Float Experience – 60 mins","Freshly made refreshing cold drink","Full body Red Light Therapy – 30 mins","Anti-oxidant Alkaline water","Infrared Sauna – 30 mins","Ice Cold Plunge – 30 mins","Freshly made soothing warm drink"] },
  { slug: "solo-float-light-sauna-ice-glow-2", mode: "solo", name: "Float, Light, Sauna, Ice Glow 2", t: ["float","sauna","cold","light"], float: 90, was: 9320, includes: ["Float Experience – 90 mins","Freshly made refreshing cold drink","Full body Red Light Therapy – 30 mins","Anti-oxidant Alkaline water","Infrared Sauna – 30 mins","Ice Cold Plunge – 30 mins","Freshly made soothing warm drink"] },
  { slug: "solo-salt-float-light-ice-excite-1", mode: "solo", name: "Salt, Float, Light, Ice Excite 1", t: ["salt","float","cold","light"], float: 60, was: 8300, includes: ["Freshly made soothing hot drink","Salt Cave Experience – 60 mins","Float Experience – 60 mins","Freshly made refreshing cold drink","Full body Red Light Therapy – 30 mins","Ice Cold Plunge – 30 mins","Freshly made soothing warm drink"] },
  { slug: "solo-salt-float-light-ice-excite-2", mode: "solo", name: "Salt, Float, Light, Ice Excite 2", t: ["salt","float","cold","light"], float: 90, was: 8500, includes: ["Freshly made soothing hot drink","Salt Cave Experience – 60 mins","Float Experience – 90 mins","Freshly made refreshing cold drink","Full body Red Light Therapy – 30 mins","Ice Cold Plunge – 30 mins","Freshly made soothing warm drink"] },
  { slug: "solo-ultra-wellness-day-out-1", mode: "solo", name: "Ultra Wellness Day Out 1", t: ["salt","float","sauna","cold","light"], float: 60, was: 10900, includes: ["Freshly made soothing hot drink","Salt Cave Experience – 60 mins","Float Experience – 60 mins","Freshly made refreshing cold drink","Full body Red Light Therapy – 30 mins","Anti-oxidant Alkaline water","Infrared Sauna – 30 mins","Ice Cold Plunge – 30 mins","Freshly made soothing warm drink"] },
  { slug: "solo-ultra-wellness-day-out-2", mode: "solo", name: "Ultra Wellness Day Out 2", t: ["salt","float","sauna","cold","light"], float: 90, was: 11100, includes: ["Freshly made soothing hot drink","Salt Cave Experience – 60 mins","Float Experience – 90 mins","Freshly made refreshing cold drink","Full body Red Light Therapy – 30 mins","Anti-oxidant Alkaline water","Infrared Sauna – 30 mins","Ice Cold Plunge – 30 mins","Freshly made soothing warm drink"] },
  { slug: "couple-salt-cave", mode: "couple", name: "Salt Cave", t: ["salt"], was: 3560, includes: ["Salt Cave Experience – 60 mins","Freshly made soothing hot drink"] },
  { slug: "couple-float-60", mode: "couple", name: "Float 60", t: ["float"], float: 60, was: 6720, includes: ["Float Experience – 60 mins","Freshly made refreshing cold drink"] },
  { slug: "couple-ice-cold-plunge", mode: "couple", name: "Ice Cold Plunge", t: ["cold"], was: 1920, popular: true, includes: ["Ice Cold Plunge – 30 mins","Freshly made soothing hot drink"] },
  { slug: "couple-float-90", mode: "couple", name: "Float 90", t: ["float"], float: 90, was: 7120, popular: true, includes: ["Float Experience – 90 mins","Freshly made refreshing cold drink"] },
  { slug: "couple-infrared-sauna", mode: "couple", name: "Infrared Sauna", t: ["sauna"], was: 5200, popular: true, includes: ["Infrared Sauna – 30 mins","Freshly made refreshing cold drink"] },
  { slug: "couple-salt-day-out-1", mode: "couple", name: "Salt Day Out 1", t: ["salt","float"], float: 90, was: 8090, popular: true, includes: ["Freshly made soothing hot drink","Salt Cave Experience – 60 mins","Float Experience – 90 mins","Freshly made refreshing cold drink"] },
  { slug: "couple-salt-day-out-2", mode: "couple", name: "Salt Day Out 2", t: ["salt","float"], float: 60, was: 7890, includes: ["Freshly made soothing hot drink","Salt Cave Experience – 60 mins","Float Experience – 60 mins","Freshly made refreshing cold drink"] },
  { slug: "couple-hot-and-cold-contrast", mode: "couple", name: "Hot & Cold Contrast", t: ["sauna","cold"], was: 5340, popular: true, includes: ["Anti-oxidant Alkaline water","Infrared Sauna – 30 mins","Freshly made refreshing cold drink","Ice Cold Plunge – 30 mins","Freshly made soothing warm drink"] },
  { slug: "couple-salt-and-ice-duo", mode: "couple", name: "Salt & Ice Duo", t: ["salt","cold"], was: 4110, includes: ["Freshly made soothing hot drink","Salt Cave Experience – 60 mins","Ice cold plunge – 30 mins","Freshly made soothing warm drink"] },
  { slug: "couple-salt-and-sauna-duo", mode: "couple", name: "Salt & Sauna Duo", t: ["salt","sauna"], was: 6570, popular: true, includes: ["Freshly made soothing hot drink","Salt Cave Experience – 60 mins","Anti-oxidant Alkaline water","Infrared Sauna – 30 mins","Freshly made refreshing cold drink"] },
  { slug: "couple-float-and-ice-fusion-1", mode: "couple", name: "Float & Ice Fusion 1", t: ["float","cold"], float: 90, was: 6860, includes: ["Float Experience – 90 mins","Freshly made refreshing cold drink","Ice Cold Plunge – 30 mins","Freshly made soothing warm drink"] },
  { slug: "couple-float-and-ice-fusion-2", mode: "couple", name: "Float & Ice Fusion 2", t: ["float","cold"], float: 60, was: 6660, includes: ["Float Experience – 60 mins","Freshly made refreshing cold drink","Ice Cold Plunge – 30 mins","Freshly made soothing warm drink"] },
  { slug: "couple-salt-sauna-and-ice-blend", mode: "couple", name: "Salt, Sauna & Ice Blend", t: ["salt","sauna","cold"], was: 8010, includes: ["Salt Cave Experience – 60 mins","Freshly made soothing hot drink","Infrared Sauna – 30 mins","Freshly made refreshing cold drink","Ice Cold Plunge – 30 mins","Freshly made soothing warm drink"] },
  { slug: "couple-float-sauna-ice-bundle-1", mode: "couple", name: "Float, Sauna, Ice Bundle 1", t: ["float","sauna","cold"], float: 90, was: 10760, includes: ["Float Experience – 90 mins","Freshly made refreshing cold drink","Infrared Sauna – 30 mins","Freshly made refreshing cold drink","Ice Cold Plunge – 30 mins","Freshly made soothing warm drink"] },
  { slug: "couple-float-sauna-ice-bundle-2", mode: "couple", name: "Float, Sauna, Ice Bundle 2", t: ["float","sauna","cold"], float: 60, was: 10560, includes: ["Float Experience – 60 mins","Freshly made refreshing cold drink","Infrared Sauna – 30 mins","Freshly made refreshing cold drink","Ice Cold Plunge – 30 mins","Freshly made soothing warm drink"] },
  { slug: "couple-salt-float-ice-delight-1", mode: "couple", name: "Salt, Float, Ice Delight 1", t: ["salt","float","cold"], float: 90, was: 9530, includes: ["Freshly made soothing hot drink","Salt Cave Experience – 60 mins","Float Experience – 90 mins","Freshly made refreshing cold drink","Ice Cold Plunge – 30 mins","Freshly made soothing warm drink"] },
  { slug: "couple-salt-float-ice-delight-2", mode: "couple", name: "Salt, Float, Ice Delight 2", t: ["salt","float","cold"], float: 60, was: 9330, includes: ["Freshly made soothing hot drink","Salt Cave Experience – 60 mins","Float Experience – 60 mins","Freshly made refreshing cold drink","Ice Cold Plunge – 30 mins","Freshly made soothing warm drink"] },
  { slug: "couple-float-and-sauna-fusion-1", mode: "couple", name: "Float & Sauna Fusion 1", t: ["float","sauna"], float: 90, was: 9320, includes: ["Float Experience – 90 mins","Freshly made refreshing cold drink","Infrared Sauna – 30 mins","Freshly made refreshing cold drink"] },
  { slug: "couple-float-and-sauna-fusion-2", mode: "couple", name: "Float & Sauna Fusion 2", t: ["float","sauna"], float: 60, was: 9120, includes: ["Float Experience – 60 mins","Freshly made refreshing cold drink","Infrared Sauna – 30 mins","Freshly made refreshing cold drink"] },
  { slug: "couple-salt-float-and-sauna-trio-1", mode: "couple", name: "Salt, Float & Sauna Trio 1", t: ["salt","float","sauna"], float: 90, was: 11990, includes: ["Freshly made soothing hot drink","Salt Cave Experience – 60 mins","Float Experience – 90 mins","Freshly made refreshing cold drink","Infrared Sauna – 30 mins","Freshly made refreshing cold drink"] },
  { slug: "couple-salt-float-and-sauna-trio-2", mode: "couple", name: "Salt, Float & Sauna Trio 2", t: ["salt","float","sauna"], float: 60, was: 11790, includes: ["Freshly made soothing hot drink","Salt Cave Experience – 60 mins","Float Experience – 60 mins","Freshly made refreshing cold drink","Infrared Sauna – 30 mins","Freshly made refreshing cold drink"] },
  { slug: "couple-wellness-day-out-1", mode: "couple", name: "Wellness Day Out 1", t: ["salt","float","sauna","cold"], float: 90, was: 13430, popular: true, includes: ["Freshly made soothing hot drink","Salt Cave Experience – 60 mins","Float Experience – 90 mins","Freshly made refreshing cold drink","Infrared Sauna – 30 mins","Freshly made refreshing cold drink","Ice Cold Plunge – 30 mins","Freshly made soothing warm drink"] },
  { slug: "couple-wellness-day-out-2", mode: "couple", name: "Wellness Day Out 2", t: ["salt","float","sauna","cold"], float: 60, was: 13230, includes: ["Freshly made soothing hot drink","Salt Cave Experience – 60 mins","Float Experience – 60 mins","Freshly made refreshing cold drink","Infrared Sauna – 30 mins","Freshly made refreshing cold drink","Ice Cold Plunge – 30 mins","Freshly made soothing warm drink"] },
  { slug: "couple-red-light-therapy", mode: "couple", name: "Red Light Therapy", t: ["light"], was: 4400, includes: ["Full body Red Light Therapy – 30 mins","Freshly made refreshing cold drink"] },
  { slug: "couple-salt-and-light-core", mode: "couple", name: "Salt & Light Core", t: ["salt","light"], was: 5970, includes: ["Salt Cave Experience – 60 mins","Freshly made soothing hot drink","Full body Red Light Therapy – 30 mins","Freshly made refreshing cold drink"] },
  { slug: "couple-float-and-light-refresh-1", mode: "couple", name: "Float & Light Refresh 1", t: ["float","light"], float: 90, was: 8720, includes: ["Float Experience – 90 mins","Freshly made refreshing cold drink","Full body Red Light Therapy – 30 mins","Anti-oxidant Alkaline water"] },
  { slug: "couple-float-and-light-refresh-2", mode: "couple", name: "Float & Light Refresh 2", t: ["float","light"], float: 60, was: 8520, includes: ["Float Experience – 60 mins","Freshly made refreshing cold drink","Full body Red Light Therapy – 30 mins","Anti-oxidant Alkaline water"] },
  { slug: "couple-ir-sauna-and-red-light-optima", mode: "couple", name: "IR Sauna & Red Light Optima", t: ["sauna","light"], was: 7200, includes: ["Anti-oxidant Alkaline water","Infrared Sauna – 30 mins","Full body Red Light Therapy – 30 mins","Freshly made refreshing cold drink"] },
  { slug: "couple-light-and-ice-reflect", mode: "couple", name: "Light & Ice Reflect", t: ["cold","light"], was: 4740, includes: ["Freshly made refreshing cold drink","Full body Red Light Therapy – 30 mins","Ice Cold Plunge – 30 mins","Freshly made soothing warm drink"] },
  { slug: "couple-salt-float-and-light-ultimate-1", mode: "couple", name: "Salt, Float & Light Ultimate 1", t: ["salt","float","light"], float: 90, was: 11390, includes: ["Freshly made soothing hot drink","Salt Cave Experience – 60 mins","Float Experience – 90 mins","Full body Red Light Therapy – 30 mins","Freshly made refreshing cold drink"] },
  { slug: "couple-salt-float-and-light-ultimate-2", mode: "couple", name: "Salt, Float & Light Ultimate 2", t: ["salt","float","light"], float: 60, was: 11190, includes: ["Freshly made soothing hot drink","Salt Cave Experience – 60 mins","Float Experience – 60 mins","Full body Red Light Therapy – 30 mins","Freshly made refreshing cold drink"] },
  { slug: "couple-light-sauna-and-ice-treat", mode: "couple", name: "Light, Sauna & Ice Treat", t: ["sauna","cold","light"], was: 8640, includes: ["Freshly made refreshing cold drink","Full body Red Light Therapy – 30 mins","Anti-oxidant Alkaline water","Infrared Sauna – 30 mins","Ice Cold Plunge – 30 mins","Freshly made soothing warm drink"] },
  { slug: "couple-salt-light-sauna-detox", mode: "couple", name: "Salt, Light, Sauna Detox", t: ["salt","sauna","light"], was: 9870, includes: ["Salt Cave Experience – 60 mins","Freshly made soothing hot drink","Full body Red Light Therapy – 30 mins","Anti-oxidant Alkaline water","Infrared Sauna – 30 mins","Freshly made refreshing cold drink"] },
  { slug: "couple-salt-light-ice-chill", mode: "couple", name: "Salt, Light, Ice Chill", t: ["salt","cold","light"], was: 7410, includes: ["Salt Cave Experience – 60 mins","Freshly made soothing hot drink","Full body Red Light Therapy – 30 mins","Ice Cold Plunge – 30 mins","Anti-oxidant Alkaline water"] },
  { slug: "couple-float-light-sauna-radiant-1", mode: "couple", name: "Float, Light, Sauna Radiant 1", t: ["float","sauna","light"], float: 90, was: 12620, includes: ["Float Experience – 90 mins","Freshly made refreshing cold drink","Full body Red Light Therapy – 30 mins","Anti-oxidant Alkaline water","Infrared Sauna – 30 mins","Freshly made refreshing cold drink"] },
  { slug: "couple-float-light-sauna-radiant-2", mode: "couple", name: "Float, Light, Sauna Radiant 2", t: ["float","sauna","light"], float: 60, was: 12420, includes: ["Float Experience – 60 mins","Freshly made refreshing cold drink","Full body Red Light Therapy – 30 mins","Anti-oxidant Alkaline water","Infrared Sauna – 30 mins","Freshly made refreshing cold drink"] },
  { slug: "couple-float-light-and-ice-restore-1", mode: "couple", name: "Float, Light & Ice Restore 1", t: ["float","cold","light"], float: 90, was: 10160, includes: ["Float Experience – 90 mins","Freshly made refreshing cold drink","Full body Red Light Therapy – 30 mins","Ice Cold Plunge – 30 mins","Freshly made soothing warm drink"] },
  { slug: "couple-float-light-and-ice-restore-2", mode: "couple", name: "Float, Light & Ice Restore 2", t: ["float","cold","light"], float: 60, was: 9960, includes: ["Float Experience – 60 mins","Freshly made refreshing cold drink","Full body Red Light Therapy – 30 mins","Ice Cold Plunge – 30 mins","Freshly made soothing warm drink"] },
  { slug: "couple-salt-light-sauna-and-ice-reset", mode: "couple", name: "Salt, Light, Sauna & Ice Reset", t: ["salt","sauna","cold","light"], was: 11310, includes: ["Salt Cave Experience – 60 mins","Freshly made soothing hot drink","Full body Red Light Therapy – 30 mins","Freshly made refreshing cold drink","Infrared Sauna – 30 mins","Ice Cold Plunge – 30 mins","Anti-oxidant Alkaline water"] },
  { slug: "couple-salt-float-sauna-light-combo-1", mode: "couple", name: "Salt, Float, Sauna, Light Combo 1", t: ["salt","float","sauna","light"], float: 90, was: 15290, includes: ["Freshly made soothing hot drink","Salt Cave Experience – 60 mins","Float Experience – 90 mins","Anti-oxidant Alkaline water","Infrared Sauna – 30 mins","Full body Red Light Therapy – 30 mins","Freshly made refreshing cold drink"] },
  { slug: "couple-salt-float-sauna-and-light-combo-2", mode: "couple", name: "Salt, Float, Sauna & Light Combo 2", t: ["salt","float","sauna","light"], float: 60, was: 15090, includes: ["Freshly made soothing hot drink","Salt Cave Experience – 60 mins","Float Experience – 60 mins","Freshly made refreshing cold drink","Infrared Sauna – 30 mins","Full body Red Light Therapy – 30 mins","Freshly made refreshing cold drink"] },
  { slug: "couple-float-light-sauna-ice-glow-1", mode: "couple", name: "Float, Light, Sauna, Ice Glow 1", t: ["float","sauna","cold","light"], float: 90, was: 14060, includes: ["Float Experience – 90 mins","Freshly made refreshing cold drink","Full body Red Light Therapy – 30 mins","Anti-oxidant Alkaline water","Infrared Sauna – 30 mins","Ice Cold Plunge – 30 mins","Freshly made soothing warm drink"] },
  { slug: "couple-float-light-sauna-ice-glow-2", mode: "couple", name: "Float, Light, Sauna, Ice Glow 2", t: ["float","sauna","cold","light"], float: 60, was: 13860, includes: ["Float Experience – 60 mins","Freshly made refreshing cold drink","Full body Red Light Therapy – 30 mins","Anti-oxidant Alkaline water","Infrared Sauna – 30 mins","Ice Cold Plunge – 30 mins","Freshly made soothing warm drink"] },
  { slug: "couple-salt-float-light-ice-excite-1", mode: "couple", name: "Salt, Float, Light, Ice Excite 1", t: ["salt","float","cold","light"], float: 90, was: 12830, includes: ["Freshly made soothing hot drink","Salt Cave Experience – 60 mins","Float Experience – 90 mins","Freshly made refreshing cold drink","Full body Red Light Therapy – 30 mins Ice Cold Plunge – 30 mins","Freshly made soothing warm drink"] },
  { slug: "couple-salt-float-light-ice-excite-2", mode: "couple", name: "Salt, Float, Light, Ice Excite 2", t: ["salt","float","cold","light"], float: 60, was: 12630, includes: ["Freshly made soothing hot drink","Salt Cave Experience – 60 mins","Float Experience – 60 mins","Freshly made refreshing cold drink","Full body Red Light Therapy – 30 mins","Ice Cold Plunge – 30 mins","Freshly made soothing warm drink"] },
  { slug: "couple-ultra-wellness-day-out-1", mode: "couple", name: "Ultra Wellness Day Out 1", t: ["salt","float","sauna","cold","light"], float: 90, was: 16730, includes: ["Freshly made soothing hot drink","Salt Cave Experience – 60 mins","Float Experience – 90 mins","Freshly made refreshing cold drink","Full body Red Light Therapy – 30 mins","Anti-oxidant Alkaline water","Infrared Sauna – 30 mins","Ice Cold Plunge – 30 mins","Freshly made soothing warm drink"] },
  { slug: "couple-ultra-wellness-day-out-2", mode: "couple", name: "Ultra Wellness Day Out 2", t: ["salt","float","sauna","cold","light"], float: 60, was: 16530, includes: ["Freshly made soothing hot drink","Salt Cave Experience – 60 mins","Float Experience – 60 mins","Freshly made refreshing cold drink","Full body Red Light Therapy – 30 mins","Anti-oxidant Alkaline water","Infrared Sauna – 30 mins","Ice Cold Plunge – 30 mins","Freshly made soothing warm drink"] },
];

export const PRICING_PACKAGES = RAW.map((p) => ({
  ...p,
  therapies: p.t.map((k) => PACKAGE_THERAPIES[k]),
  floatMin: p.float || null,
}));

export function getPricingPackage(slug) {
  if (!slug) return null;
  return PRICING_PACKAGES.find((p) => p.slug === slug) || null;
}

/** How the booking engine is asked to price a package (also used by /book). */
export function packageQuoteInput(pkg, therapyMeta = {}) {
  const couple = pkg.mode === 'couple';
  const therapies = pkg.therapies.map((slug) => ({
    slug,
    sessionMode: therapyMeta[slug]?.durationOptions?.length ? (couple ? 'couple' : 'single') : undefined,
    durationMin: slug === 'float-therapy' ? pkg.floatMin : undefined,
  }));
  // Couple means 2 guests in the shared Salt Cave.
  const guests = couple && pkg.therapies.includes('salt-therapy') ? 2 : 1;
  return { therapies, guests };
}

function linePrice(t, { durationMin, sessionMode } = {}, guests = 1) {
  if (!t) return null;
  const opts = Array.isArray(t.durationOptions) ? t.durationOptions : [];
  if (opts.length) {
    const want = Number(durationMin) || Number(t.durationMin) || opts[0].durationMin;
    const opt = opts.find((o) => Number(o.durationMin) === want) || opts[0];
    const price = sessionMode === 'couple' ? opt.priceCouple : opt.priceSingle;
    if (price != null) return Number(price) || 0;
  }
  const base = Number(t.defaultPrice) || 0;
  if (guests > 1 && (Number(t.maxCapacity) || 1) > 1) {
    return (t.additionalGuestPriceInr != null ? Number(t.additionalGuestPriceInr) : base) * guests;
  }
  return base;
}

/**
 * The price the booking engine charges for this package, from the therapy
 * catalog (slug → toTherapy() doc). Null when a therapy isn't in the catalog.
 */
export function packagePrice(pkg, therapyMeta = {}) {
  const { therapies, guests } = packageQuoteInput(pkg, therapyMeta);
  const lines = therapies.map((l) => linePrice(therapyMeta[l.slug], l, guests));
  if (lines.some((x) => x == null)) return null;
  const sum = lines.reduce((s, x) => s + x, 0);
  if (therapies.length >= 2) {
    const combo = resolveComboPrice({ slugs: pkg.therapies, sessionMode: pkg.mode === 'couple' ? 'couple' : 'single', floatDurationMin: pkg.floatMin });
    if (combo != null && combo < sum) return combo;
  }
  return sum;
}

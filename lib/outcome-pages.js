// Page copy for the /outcomes pages. lib/outcomes.js stays the source for the
// outcome list, icons and therapy mapping (booking uses it); this file only
// adds what the redesigned pages show. No invented stats or quotes: FAQs are
// taken from the therapy landing pages, prices come live from the catalog.

// Each experience as it appears on an outcome page.
export const EXPERIENCE = {
  'float-therapy':     { name: 'Float',           landing: 'sensory-deprivation-tank', img: '/experiences/float.webp',     pos: 'center 40%' },
  'salt-therapy':      { name: 'Salt Cave',       landing: 'salt-therapy',             img: '/experiences/salt-cave.webp', pos: '70% center' },
  'infrared-sauna':    { name: 'Infrared Sauna',  landing: 'far-infrared-sauna',       img: '/experiences/sauna.webp',     pos: 'center 45%' },
  'cold-plunge':       { name: 'Ice Cold Plunge', landing: 'ice-cold-plunge',          img: '/experiences/ice.webp',       pos: 'center 70%' },
  'red-light-therapy': { name: 'Red Light',       landing: 'red-light-therapy',        img: '/experiences/red-light.webp', pos: 'center 30%' },
};

// Landing-page FAQ picks: [landing page slug, index in its faqs list].
const F = {
  floatBP: ['sensory-deprivation-tank', 0], floatClaustro: ['sensory-deprivation-tank', 1], floatMeal: ['sensory-deprivation-tank', 2],
  floatHelps: ['sensory-deprivation-tank', 3], floatPregnant: ['sensory-deprivation-tank', 4], floatLength: ['sensory-deprivation-tank', 5],
  floatMusic: ['sensory-deprivation-tank', 7], floatBring: ['sensory-deprivation-tank', 8], floatPartner: ['sensory-deprivation-tank', 10],
  floatWater: ['sensory-deprivation-tank', 12],
  saltWhat: ['salt-therapy', 0], saltWho: ['salt-therapy', 2], saltSide: ['salt-therapy', 3], saltKids: ['salt-therapy', 4],
  saltMicrobes: ['salt-therapy', 6], saltMeds: ['salt-therapy', 7], saltGroup: ['salt-therapy', 8],
  saunaLong: ['far-infrared-sauna', 0], saunaOften: ['far-infrared-sauna', 1], saunaMeds: ['far-infrared-sauna', 3], saunaPrep: ['far-infrared-sauna', 4],
  iceLong: ['ice-cold-plunge', 0], iceOften: ['ice-cold-plunge', 1], icePregnant: ['ice-cold-plunge', 3],
  lightWork: ['red-light-therapy', 0], lightSafe: ['red-light-therapy', 1], lightOften: ['red-light-therapy', 2], lightAcne: ['red-light-therapy', 3], lightAfter: ['red-light-therapy', 4],
  contrastIce: ['contrast-therapy', 1], contrastRecovery: ['contrast-therapy', 3], contrastStart: ['contrast-therapy', 4], contrastSafety: ['contrast-therapy', 6],
};

export const OUTCOME_PAGES = {
  'stress-relief': {
    img: '/home/salt-lounge.webp',
    headline: 'A quieter mind,', headlineEm: 'in an hour.',
    intro: 'When your head won’t switch off, start with your body. Breathe in the salt cave, warm up in the sauna or float in total stillness. Our team will help you choose the right one for the day.',
    why: {
      'salt-therapy': 'Sit back, breathe slowly and let your shoulders drop. A calm, quiet hour.',
      'infrared-sauna': 'Gentle heat that loosens tension held in your muscles.',
      'float-therapy': 'No light, no sound, no gravity. The deepest rest most guests have had in years.',
    },
    rhythm: 'Once or twice a week for a month, then whenever life gets loud.',
    faqs: [F.floatHelps, F.floatClaustro, F.floatBP, F.saltMeds, F.floatBring],
  },
  'sleep-mental-clarity': {
    img: '/home/membership.webp', pos: '78% center',
    headline: 'Sleep, restored.', headlineEm: 'Mind, clear.',
    intro: 'An evening float quiets the noise in your head before bed, and the salt cave keeps your breathing easy through the night. Many guests tell us they sleep better that same night.',
    why: {
      'float-therapy': 'Book it in the evening. Your body lets go completely, and your mind follows.',
      'salt-therapy': 'Clearer airways for easier breathing, and less snoring, at night.',
    },
    rhythm: 'Once or twice a week, ideally in the evening, for a month.',
    faqs: [F.floatHelps, F.floatLength, F.floatMusic, F.floatClaustro, F.floatMeal],
  },
  'muscle-recovery': {
    img: '/home/ice.webp', pos: 'center 85%',
    headline: 'Train hard.', headlineEm: 'Recover faster.',
    intro: 'For runners, lifters and weekend players. Heat to loosen up, ice to cut the soreness, red light to help muscles repair and a float to take the load off.',
    why: {
      'infrared-sauna': 'Deep heat that brings blood flow to tired muscles.',
      'cold-plunge': 'A few minutes at 10–15°C to calm soreness and inflammation.',
      'red-light-therapy': 'Red and near-infrared light that supports muscle repair.',
      'salt-therapy': 'Salt air that supports easier breathing and lung function.',
      'float-therapy': 'Weightless water that takes all the pressure off your joints and back.',
    },
    rhythm: 'Once or twice a week, ideally within a day of a hard session.',
    faqs: [F.contrastRecovery, F.contrastIce, F.iceLong, F.saunaPrep, F.contrastSafety],
  },
  'pain-relief': {
    img: '/experiences/sauna.webp', pos: 'center 45%',
    headline: 'Gentle relief,', headlineEm: 'without medication.',
    intro: 'For aching backs, stiff joints and slow-healing injuries. Gentle heat, a short cold plunge and a weightless float, all drug-free and guided by our team.',
    why: {
      'infrared-sauna': 'Warmth that reaches into stiff muscles and joints.',
      'cold-plunge': 'Cold that calms inflammation and dulls pain.',
      'float-therapy': 'Weightless support that takes all the strain off your spine and joints.',
    },
    rhythm: 'Twice a week for six weeks, then as you need it.',
    faqs: [F.floatPregnant, F.contrastStart, F.saunaMeds, F.contrastSafety, F.floatBP],
  },
  'couple-activities': {
    img: '/home/couple-float.webp',
    headline: 'A date,', headlineEm: 'without the noise.',
    intro: 'Float side by side in Asia’s largest float tank, or breathe easy together in the salt cave. No phones, no crowds, just the two of you. Add a bath salt gift or drinks for an occasion.',
    why: {
      'salt-therapy': 'Sit back side by side in the salt cave. Calm, quiet and easy to talk.',
      'float-therapy': 'A private float room for two. Weightless together, the date people remember.',
    },
    rhythm: 'Anytime. For weekends and special dates, book a few days ahead.',
    faqs: [F.floatPartner, F.floatBring, F.floatClaustro, F.floatWater, F.saltGroup],
    cta: { href: '/couple-float', label: 'Plan a couple float' },
  },
  'longevity': {
    img: '/home/sore.webp', pos: '15% center',
    headline: 'Small habits,', headlineEm: 'kept for years.',
    intro: 'Heat, cold, light and stillness, made a weekly ritual. A steady rhythm that keeps your skin, circulation and energy at their best as the years go by.',
    why: {
      'infrared-sauna': 'Regular heat that gives your heart and circulation a gentle workout.',
      'cold-plunge': 'Short cold exposure that builds resilience and lifts your mood.',
      'red-light-therapy': 'Light that helps skin cells make more energy and repair.',
      'salt-therapy': 'A calm hour for your lungs and your mind.',
      'float-therapy': 'Total rest that lets your body recover from the week.',
    },
    rhythm: 'Once or twice a week, rotating between experiences. For good.',
    faqs: [F.saunaOften, F.iceLong, F.lightSafe, F.contrastStart, F.contrastSafety],
  },
  'respiratory-wellness': {
    img: '/home/kids-salt-cave.webp',
    headline: 'Breathe', headlineEm: 'easier.',
    intro: 'Dry, pharmaceutical-grade salt particles help clear your airways. Natural, drug-free and safe for children from 6 months, so it’s ideal for city air, allergy season and childhood asthma.',
    why: {
      'salt-therapy': 'The core of it. Salt air loosens mucus and calms irritated airways.',
      'infrared-sauna': 'Warmth that supports circulation and your immune system.',
    },
    rhythm: 'Twice a week for a month, then once a week to maintain.',
    faqs: [F.saltWho, F.saltKids, F.saltMeds, F.saltSide, F.saltMicrobes],
  },
  'skin-rejuvenation': {
    img: '/experiences/red-light.webp', pos: 'center 30%',
    headline: 'The glow,', headlineEm: 'from the inside.',
    intro: 'Red light for clearer, firmer skin, salt air to calm irritation and a magnesium-rich float to help you look rested. A favourite before weddings, birthdays and big trips.',
    why: {
      'red-light-therapy': 'The core of it. Clearer skin, fewer fine lines and less scarring over time.',
      'salt-therapy': 'Salt helps calm itchy, dry or flaky skin.',
      'float-therapy': 'Deep rest in Epsom salt water, so you look as rested as you feel.',
    },
    rhythm: 'Two or three times a week for six weeks.',
    faqs: [F.lightWork, F.lightAcne, F.lightOften, F.lightAfter, F.lightSafe],
  },
  'detox-circulation': {
    img: '/home/sauna.webp',
    headline: 'Sweat it out.', headlineEm: 'Feel it flow.',
    intro: 'A deep sweat in the infrared sauna, a cold plunge to get your blood moving, and salt air to breathe clean. A full-body reset in one visit.',
    why: {
      'infrared-sauna': 'A deep, cleansing sweat at a comfortable heat.',
      'cold-plunge': 'Cold right after heat works like a pump for your circulation.',
      'salt-therapy': 'Salt air that helps clear your airways of pollutants.',
    },
    rhythm: 'Once or twice a week.',
    faqs: [F.contrastIce, F.saunaPrep, F.iceLong, F.contrastStart, F.contrastSafety],
  },
  'unique-experience': {
    img: '/home/float.webp',
    headline: 'One visit.', headlineEm: 'Every sense, reset.',
    intro: 'Never tried any of this? Start with one, or do the full circuit: salt cave, sauna, ice plunge, float and red light. A good first visit, and a great gift.',
    why: {
      'salt-therapy': 'Start slow: breathe easy in a cave made of salt.',
      'infrared-sauna': 'Warm up properly with gentle, deep heat.',
      'cold-plunge': 'The rush. A few minutes in ice-cold water.',
      'float-therapy': 'Then weightless, in total silence.',
      'red-light-therapy': 'Finish with a full-body red light glow.',
    },
    rhythm: 'Once, or whenever you’re curious again.',
    faqs: [F.floatClaustro, F.floatBring, F.saltWhat, F.iceLong, F.lightSafe],
    cta: { href: '/gifts', label: 'Gift this experience' },
  },
  'corporate-wellness': {
    img: '/home/salt-cave.webp',
    headline: 'Wellness your team', headlineEm: 'will actually use.',
    intro: 'Team days in the salt cave, float and sauna, or individual visits your people book themselves. We plan it around your team size and calendar, here in HSR Layout.',
    why: {
      'salt-therapy': 'Group sessions in the salt cave. A calm hour the whole team can share.',
      'float-therapy': 'One-on-one deep rest for people who need to switch off.',
      'infrared-sauna': 'A quick, restoring session that fits into a working day.',
    },
    rhythm: 'Weekly team days, individual visits, or a mix of both.',
    faqs: [F.saltGroup, F.saltMicrobes, F.floatBring],
    corporate: true,
  },
};

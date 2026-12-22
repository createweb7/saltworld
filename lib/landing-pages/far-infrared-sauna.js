import { Flame, Droplets, Activity, HeartPulse, Sparkles, Scale, Smile, ThermometerSun, Clock, Snowflake } from 'lucide-react';

// saltworld.in/far-infrared-sauna, rebuilt. Copy from the old page, tidied.
export default {
  slug: 'far-infrared-sauna',
  name: 'Infrared Sauna',
  therapy: 'infrared-sauna',
  seo: {
    title: 'Far Infrared Sauna Therapy | Infrared Sauna in Bangalore | Saltworld',
    description: 'Far infrared sauna at Salt World, HSR Layout, Bengaluru: gentle heat that warms your body directly for deep detox, pain relief, better circulation, skin health and stress relief. Solo or couple. Book online.',
  },
  headings: {
    h1: "FAR Infrared Sauna",
    intro: "What is FAR Infrared Sauna?",
    benefits: "Benefits of FAR Infrared Sauna",
    science: "Scientific Proof FAR Infrared Sauna",
    experts: "What Experts Say!",
    avoid: "Who Should Avoid FAR Infrared Sauna?",
    faq: "Frequently Asked Questions",
  },
  hero: {
    eyebrow: 'Far Infrared Sauna · HSR Layout',
    place: 'HSR Layout',
    title: 'Rejuvenate',
    titleEm: 'from within.',
    body: 'Infrared light warms your body directly, not the air around you — a gentler, more comfortable heat for a deep, cleansing sweat.',
    img: '/landing/far-infrared-sauna/hero.webp',
    imgMobile: '/landing/far-infrared-sauna/hero-mobile.webp',
    alt: 'Couple relaxing in the infrared sauna',
    badges: ['Gentle heat', 'Solo or couple'],
  },
  intro: {
    eyebrow: 'What is a far infrared sauna?',
    h: 'A gentler kind of heat.',
    paras: [
      'A far infrared sauna uses infrared heaters to emit light that your skin absorbs as heat. Unlike a traditional sauna that heats the air, it warms your body directly — so it feels more comfortable and detoxifies more efficiently.',
      'Our infrared sauna at Salt World is a calm, soothing space to relax and recharge.',
    ],
    tiles: [
      { icon: ThermometerSun, title: 'Warms you, not the air', body: 'Comfortable to breathe, easier to stay in.' },
      { icon: Droplets, title: 'Deep sweat', body: 'Helps flush out toxins and heavy metals.' },
      { icon: Clock, title: '30-minute session', body: 'With alkaline water and a refreshing drink.' },
      { icon: Snowflake, title: 'Pairs with ice', body: 'Follow with a cold plunge for contrast therapy.' },
    ],
    photos: [
      { src: '/landing/far-infrared-sauna/photo-1.webp', alt: 'Guest in the far infrared sauna' },
      { src: '/landing/far-infrared-sauna/photo-2.webp', alt: 'Infrared sauna cabin and cold plunge tub' },
    ],
  },
  booking: {
    title: 'Book the infrared sauna',
    note: 'A 30-minute session with a freshly made refreshing drink.',
    link: { href: '/contrast-therapy', label: 'Want hot & cold? See Contrast Therapy' },
  },
  benefits: {
    h: 'Unlock the healing benefits.',
    items: [
      { icon: Droplets, title: 'Detoxification', body: 'A deep sweat helps eliminate toxins and heavy metals.' },
      { icon: Activity, title: 'Pain relief', body: 'Heat reaches tissues, joints and muscles to ease pain and inflammation — helpful for arthritis and soreness.' },
      { icon: HeartPulse, title: 'Better circulation', body: 'Raises heart rate and improves circulation for cardiovascular health.' },
      { icon: Sparkles, title: 'Skin health', body: 'Clears pores, improves skin tone and reduces signs of ageing.' },
      { icon: Scale, title: 'Weight loss', body: 'Raises heart rate and metabolism, much like moderate exercise.' },
      { icon: Smile, title: 'Stress relief', body: 'The relaxing heat lowers stress and can improve sleep.' },
    ],
  },
  how: {
    eyebrow: 'Your session',
    h: 'How do you get the most from it?',
    paras: [
      'Beginners should start with 10–15 minutes and build up to 20–30 as the body adjusts. For general wellbeing, 2–3 sessions a week is ideal.',
      'Wear light, breathable clothing or a towel. If you take medication, check with your doctor first, as some affect how your body handles heat.',
    ],
    stepsTitle: 'Step by step',
    steps: [
      'Hydrate well, and skip heavy meals and alcohol beforehand.',
      'Take a warm shower to open your pores.',
      'Relax in the sauna and let the heat do the work.',
      'Cool down gradually afterwards.',
      'Rehydrate with water or an electrolyte drink, and rinse off with a warm shower.',
    ],
  },
  science: {
    h: 'Scientifically proven benefits.',
    items: [
      { title: 'Detoxification', body: 'Research in the Journal of Environmental and Public Health suggests infrared saunas can eliminate heavy metals and environmental toxins through sweat.' },
      { title: 'Pain relief', body: 'A study in the Journal of Pain Research found infrared saunas can reduce chronic pain and improve quality of life.' },
      { title: 'Cardiovascular health', body: 'A study in the Journal of Cardiology showed regular infrared sauna use improved blood vessel function.' },
      { title: 'Skin health', body: 'Research in the Journal of Cosmetic and Laser Therapy indicated infrared saunas can improve skin texture, elasticity and appearance.' },
    ],
  },
  experts: [
    { quote: 'Sauna therapy can enhance detoxification through sweating, improve skin health, and promote mental wellbeing by reducing anxiety and depression symptoms.', name: 'Dr Marc Cohen', role: 'Integrative medicine specialist' },
    { quote: 'Sauna therapy can help detoxify the body, enhance circulation and improve immune function. Regular use can support overall wellbeing and longevity.', name: 'Dr Brian Clement', role: 'Director, Hippocrates Health Institute' },
    { quote: 'Regular sauna use is associated with a reduced risk of cardiovascular disease. The raised heart rate and circulation can have effects similar to moderate exercise.', name: 'Dr Jari Laukkanen', role: 'Cardiologist' },
    { quote: 'Heat stress from sauna use increases heat shock proteins, which help prevent damage to the body’s cells — potentially increasing longevity and protecting against neurodegenerative disease.', name: 'Dr Rhonda Patrick', role: 'Biomedical scientist' },
    { quote: 'Frequent sauna bathing can improve cardiovascular function, enhance the immune system and increase resilience to stress by lowering cortisol.', name: 'Dr Susanna Søberg', role: 'Physiologist' },
  ],
  avoid: {
    h: 'Who should avoid the infrared sauna?',
    intro: 'Infrared sauna isn’t suitable for everyone. Please avoid it if you have:',
    items: [
      { title: 'Cardiovascular issues', body: 'Unstable heart conditions or severe hypertension.' },
      { title: 'Fever or illness', body: 'Wait until you’ve fully recovered.' },
      { title: 'Pregnancy', body: 'Because of potential risks to mother and baby.' },
      { title: 'Heat sensitivity', body: 'Or conditions like multiple sclerosis — check with your doctor first.' },
    ],
  },
  faqs: [
    { q: 'How long should I stay in the FAR Infrared Sauna?', a: "For infrared sauna sessions for beginners, start with 10-15 minute sessions and gradually increase to 20-30 minutes as your body adjusts to the heat." },
    { q: 'How often should I use the FAR Infrared Sauna?', a: "For general health and well-being, 2-3 sauna sessions per week are recommended. For specific health issues, more frequent ir sauna sessions may be beneficial." },
    { q: 'What should I wear in the FAR Infrared Sauna?', a: "Light, breathable clothing or a towel is recommended. During ir sauna, avoid heavy or tight clothing that can restrict sweat evaporation." },
    { q: 'Can I use the FAR Infrared Sauna if I’m on medication?', a: "Some medications can affect your body’s response to heat. Consult your doctor before using an infrared sauna if you are taking any medications." },
    { q: 'How should I prepare for a FAR Infrared Sauna session?', a: "Hydrate well before and after your infrared sauna session. Avoid heavy meals and alcohol before entering the sauna. Take a warm shower to open your pores before your session." },
    { q: 'What should I do after a FAR Infrared Sauna session?', a: "After your far infrared sauna session, cool down gradually. Rehydrate by drinking water or an electrolyte drink. A warm shower can help rinse off toxins released during sweating. Experience the soothing and therapeutic effects of the FAR Infrared Sauna at Salt World. If you are looking for infrared sauna near me, contact us and book your session today and embark on a journey to enhanced health and vitality!" },
  ],
  seoSections: [
    { h: 'Infrared sauna in Bangalore', p: 'Looking for an infrared sauna near you? Salt World in HSR Layout, Bengaluru offers far infrared sauna sessions on their own, as hot & cold contrast therapy with our ice plunge, or in packages with float, salt cave and red light. Book your session online today.' },
  ],
  whatsapp: "Hi! I'd like to know more about the Infrared Sauna.",
};

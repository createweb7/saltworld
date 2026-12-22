import { Snowflake, Timer, ShieldCheck, Zap, Flame, HeartPulse, Activity, Smile, Shield, Sun } from 'lucide-react';

// saltworld.in/ice-cold-plunge, rebuilt. Copy from the old page, tidied.
export default {
  slug: 'ice-cold-plunge',
  name: 'Ice Cold Plunge',
  therapy: 'cold-plunge',
  seo: {
    title: 'Cold Plunge Therapy | Cold Plunge Benefits | Saltworld',
    description: 'Ice cold plunge (cold water immersion) at Salt World, HSR Layout, Bengaluru: 10–15°C water for faster recovery, less inflammation, better circulation, mood and energy. Solo or couple. Book online.',
  },
  headings: {
    h1: "Ice Cold Plunge",
    intro: "What is Ice Cold Plunge?",
    benefits: "Benefits of Ice Cold Plunge",
    science: "Scientific Proof of Cold Therapy",
    experts: "What Experts Say!",
    avoid: "Who Should Avoid Ice Cold Plunge?",
    faq: "Frequently Asked Questions",
  },
  hero: {
    eyebrow: 'Ice Cold Plunge · HSR Layout',
    place: 'HSR Layout',
    title: 'Ultra-fast',
    titleEm: 'recovery.',
    body: 'A few minutes in 10–15°C water. Less soreness, sharper focus and a rush of energy that lasts all day — in a safe, guided setting.',
    img: '/landing/ice-cold-plunge/hero.webp',
    imgMobile: '/landing/ice-cold-plunge/hero-mobile.webp',
    alt: 'Man immersed in ice cold water',
    badges: ['Guided & safe', 'Solo or couple'],
  },
  intro: {
    eyebrow: 'What is an ice cold plunge?',
    h: 'The power of cold therapy.',
    paras: [
      'An ice cold plunge — also called cold water immersion or cryotherapy — means immersing your body in water at 10–15°C (50–59°F) for 1–3 minutes. It improves circulation, reduces inflammation and speeds up recovery, while boosting your physical and mental wellbeing.',
      'At Salt World we give you a controlled, safe environment to enjoy it, with our team on hand.',
    ],
    tiles: [
      { icon: Snowflake, title: '10–15°C water', body: 'Cold enough for real benefits, controlled for safety.' },
      { icon: Timer, title: '1–3 minutes', body: 'Short plunges, building up as your body adapts.' },
      { icon: ShieldCheck, title: 'Guided', body: 'Our team shows you how to enter, breathe and warm up after.' },
      { icon: Flame, title: 'Pairs with sauna', body: 'Combine with our infrared sauna for contrast therapy.' },
    ],
    photos: [
      { src: '/landing/ice-cold-plunge/photo-1.webp', alt: 'Guest in the Salt World cold plunge tub' },
      { src: '/landing/ice-cold-plunge/photo-2.webp', alt: 'Cold plunge tub next to the infrared sauna' },
    ],
  },
  booking: {
    title: 'Book an ice cold plunge',
    note: 'A 30-minute session with a freshly made soothing warm drink.',
    link: { href: '/contrast-therapy', label: 'Want hot & cold? See Contrast Therapy' },
  },
  benefits: {
    h: 'Revitalise your body and mind.',
    items: [
      { icon: Activity, title: 'Less inflammation & soreness', body: 'Cold constricts blood vessels, reducing muscle inflammation and soreness.' },
      { icon: HeartPulse, title: 'Better circulation', body: 'Stimulates blood flow and oxygenation of your tissues.' },
      { icon: Zap, title: 'Faster recovery', body: 'Athletes use it after intense training to cut fatigue and perform better.' },
      { icon: Smile, title: 'Better mood', body: 'The cold releases endorphins and adrenaline, lifting mood and easing anxiety.' },
      { icon: Shield, title: 'Stronger immunity', body: 'Regular cold exposure can raise white blood cell count.' },
      { icon: Sun, title: 'Alertness & energy', body: 'Wakes up your nervous system for clarity and energy.' },
    ],
  },
  how: {
    eyebrow: 'Your session',
    h: 'How do you plunge?',
    paras: [
      'Most people benefit from 2–3 plunges a week; athletes may go more often. Beginners should start short and build up gradually.',
      'Wear a swimsuit or light, quick-drying clothes — avoid heavy fabrics that hold water.',
    ],
    stepsTitle: 'Step by step',
    steps: [
      'Hydrate well and warm up a little first.',
      'Enter the water gradually so your body can adjust.',
      'Stay 1–3 minutes, breathing slowly and steadily.',
      'Step out, dry off and warm up with light movement or a warm drink.',
      'Avoid jumping straight into a hot shower — let your body rewarm gently.',
    ],
  },
  science: {
    h: 'Evidence-based benefits.',
    items: [
      { title: 'Inflammation & muscle recovery', body: 'Research in the Journal of Sports Science & Medicine shows cold water immersion reduces inflammation and muscle soreness after strenuous exercise.' },
      { title: 'Mental health', body: 'A study in Medical Hypotheses suggested cold water exposure triggers mood-enhancing neurotransmitters, with possible antidepressant effects.' },
      { title: 'Immune system', body: 'A study in PLOS ONE indicated regular cold exposure could improve antioxidant capacity and resistance to oxidative stress.' },
    ],
  },
  experts: [
    { quote: 'Cold plunges can boost the immune system, improve mental clarity, and increase overall resilience.', name: 'Wim Hof', role: 'Extreme athlete, “The Iceman”' },
    { quote: 'Cold plunges can increase brown fat activity, which helps in burning calories and improving metabolism — plus mental health benefits such as improved mood and reduced anxiety.', name: 'Dr Susanna Søberg', role: 'PhD in Metabolism' },
    { quote: 'Cold plunges are greatly beneficial for improving physical performance, accelerating recovery and enhancing mental toughness.', name: 'Ben Greenfield', role: 'Fitness expert & biohacker' },
    { quote: 'Cold exposure brings increased focus, improved mood and enhanced stress resilience, and can stimulate the release of dopamine and norepinephrine.', name: 'Dr Andrew Huberman', role: 'Neuroscientist, Stanford University' },
    { quote: 'The benefits of cold exposure include improving metabolism, reducing inflammation and enhancing mental health. It also raises norepinephrine, which helps reduce inflammation and pain.', name: 'Dr Rhonda Patrick', role: 'Biomedical scientist' },
  ],
  avoid: {
    h: 'Who should avoid a cold plunge?',
    intro: 'Cold plunges aren’t for everyone. Please avoid cold water immersion if you have:',
    items: [
      { title: 'Heart conditions', body: 'Heart disease, arrhythmias or a history of heart attack — cold shock raises heart rate and blood pressure.' },
      { title: 'High blood pressure', body: 'Cold constricts blood vessels and can raise blood pressure.' },
      { title: 'Respiratory issues', body: 'Cold can trigger asthma and breathing difficulty.' },
      { title: 'Raynaud’s disease', body: 'Cold worsens reduced blood flow to fingers and toes.' },
      { title: 'Peripheral artery disease', body: 'Further restricting blood flow can cause complications.' },
      { title: 'Open wounds or skin conditions', body: 'Cold can slow healing and worsen eczema or psoriasis.' },
      { title: 'Pregnancy', body: 'Not well studied, so best avoided.' },
      { title: 'Young children & the elderly', body: 'They regulate body temperature less easily.' },
      { title: 'Severe hypothyroidism', body: 'Lower tolerance to cold.' },
      { title: 'Alcohol or drugs', body: 'Impaired judgement and temperature control increase risk.' },
    ],
  },
  faqs: [
    { q: 'How long should I stay in the Ice Cold Plunge?', a: "The recommended duration for cold plunge is 1-3 minutes. Beginners should start with shorter durations and gradually increase as they become more accustomed to the cold." },
    { q: 'How often should I do an Ice Cold Plunge?', a: "For most people, 2-3 times a week is sufficient to enjoy the benefits. Athletes or those using it for recovery may increase the frequency of cold water immersions based on their needs." },
    { q: 'What should I wear during the Ice Cold Plunge?', a: "Wear a swimsuit or comfortable, quick-drying clothing. In the cold plunge tub, avoid heavy fabrics that retain water and become cumbersome." },
    { q: 'Is it safe to do an Ice Cold Plunge while pregnant?', a: "Cold Plunge for pregnant women is crucial. Pregnant women should avoid cold water immersion due to potential risks to both the mother and the unborn child. Always consult with a healthcare professional." },
    { q: 'How should I prepare for an Ice Cold Plunge?', a: "Before doing a cold plunge session or cryotherapy, hydrate well and start with a warm-up to increase blood flow. Gradually enter the cold water to allow your body to adjust to the temperature." },
    { q: 'What should I do after an Ice Cold Plunge?', a: "After exiting the cold plunge tub, dry off and slowly warm up your body with light movement or a warm drink. Avoid immediately jumping into hot showers or saunas, as it can cause rapid changes in blood pressure. Experience the revitalizing power of the Ice Cold Plunge at Salt World and take a refreshing step towards better health and well-being! If you are looking for the best cryotherapy in Bangalore, contact us and book your session today and feel the difference." },
  ],
  seoSections: [
    { h: 'Cryotherapy in Bangalore', p: 'Looking for the best cold plunge or cryotherapy in Bangalore? Salt World in HSR Layout offers guided ice cold plunges on their own or combined with infrared sauna, float, salt cave and red light therapy. Book online and feel the difference.' },
  ],
  whatsapp: "Hi! I'd like to know more about the Ice Cold Plunge.",
};

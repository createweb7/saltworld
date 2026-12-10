import { Flame, Snowflake, Repeat, Activity, HeartPulse, Brain, Shield, Zap, Timer } from 'lucide-react';

// saltworld.in/contrast-therapy, rebuilt. Copy from the old page, tidied.
export default {
  slug: 'contrast-therapy',
  name: 'Contrast Therapy',
  therapy: 'hot-cold-contrast',
  seo: {
    title: 'Contrast Therapy in Bengaluru | Hot and Cold Therapy Benefits | SaltWorld',
    description: 'Hot and cold contrast therapy at Salt World, HSR Layout, Bengaluru: alternate our far infrared sauna and ice cold plunge for faster recovery, less pain and inflammation, better circulation and mood. Solo or couple.',
  },
  hero: {
    eyebrow: 'Contrast Therapy · HSR Layout',
    title: 'Restore, rejuvenate',
    titleEm: '& rebalance.',
    body: 'Alternate the deep heat of our far infrared sauna with the shock of an ice cold plunge. A natural pump for your circulation — and the fastest reset we know.',
    img: '/landing/contrast-therapy/hero.webp',
    imgMobile: '/landing/contrast-therapy/hero-mobile.webp',
    alt: 'Infrared sauna and ice cold plunge at Salt World',
    badges: ['Sauna + ice plunge', 'Solo or couple'],
  },
  intro: {
    eyebrow: 'What is contrast therapy?',
    h: 'Heat, then cold. Repeat.',
    paras: [
      'Contrast therapy — also called contrast bath or hot and cold therapy — alternates heat in our far infrared sauna with cold in our ice plunge. You get the healing and detox benefits of heat together with the energising, rejuvenating benefits of cold.',
      'The combination speeds up the body’s natural healing and lifts your physical and mental wellbeing. Our space in Bangalore is designed for it: recovery, clarity and focus, less inflammation.',
    ],
    tiles: [
      { icon: Flame, title: 'Infrared sauna', body: 'Deep heat opens blood vessels and relaxes muscles.' },
      { icon: Snowflake, title: 'Ice cold plunge', body: 'Cold closes them again and calms inflammation.' },
      { icon: Repeat, title: 'The pump effect', body: 'Switching between the two drives circulation into your tissues.' },
      { icon: Timer, title: 'One session', body: 'Infrared sauna and ice plunge with drinks, in one booking.' },
    ],
    photos: [
      { src: '/landing/contrast-therapy/photo-1.webp', alt: 'Infrared sauna cabin beside the cold plunge tub' },
      { src: '/landing/contrast-therapy/photo-2.webp', alt: 'Guest in the cold plunge' },
    ],
  },
  booking: {
    title: 'Book contrast therapy',
    note: 'Infrared sauna (30 min) + ice cold plunge (30 min), with alkaline water and freshly made drinks.',
  },
  benefits: {
    h: 'Benefits of contrast therapy.',
    items: [
      { icon: Activity, title: 'Pain relief & muscle recovery', body: 'Infrared heat relaxes muscles and eases soreness; cold reduces swelling and aids recovery.' },
      { icon: HeartPulse, title: 'Heart health', body: 'Blood vessels expand and contract, boosting blood flow and cardiovascular function.' },
      { icon: Brain, title: 'Clarity & mood', body: 'Endorphins and dopamine lift your mood and sharpen focus, helping manage stress.' },
      { icon: Shield, title: 'Stronger immunity', body: 'Encourages lymphatic drainage and white blood cell production.' },
      { icon: Zap, title: 'Faster post-workout recovery', body: 'Flushes out toxins and reduces swelling, inflammation and fatigue — ideal for athletes.' },
    ],
  },
  how: {
    h: 'How hot and cold therapy works.',
    paras: [
      'You alternate between the infrared sauna and the cold plunge for set periods. Warmth dilates your blood vessels; cold constricts them.',
      'Repeating that switch creates a pump effect believed to increase circulation into your tissues and relieve injury symptoms. Whether you’re an athlete chasing faster recovery or just want to feel better overall, contrast therapy is a powerful addition to your routine.',
    ],
    stepsTitle: 'Starting out',
    steps: [
      'Begin with a temperature your body is comfortable with.',
      'Increase your cold exposure gradually over sessions.',
      'Listen to your body’s response and build tolerance slowly.',
      'Ask our team — they’ll guide you through your first session.',
    ],
  },
  science: {
    eyebrow: 'The research',
    h: 'Evidence-based benefits.',
    items: [
      { title: 'Infrared + cryotherapy vs contrast baths', body: 'A study on young healthy adults compared contrast therapy using infrared and cryotherapy with contrast baths, measuring blood flow, muscle tone and pain threshold.', href: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7425122/' },
      { title: 'Medical Science Monitor', body: 'Further research into the effects of contrast therapy on recovery.', href: 'https://medscimonit.com/abstract/full/idArt/922544' },
    ],
  },
  avoid: {
    h: 'Who should avoid contrast therapy?',
    items: [
      { title: 'Heart conditions', body: 'Extreme heat and cold add strain to the heart.' },
      { title: 'Circulation issues', body: 'Poor circulation, Raynaud’s disease or diabetes affecting nerve sensation.' },
      { title: 'Uncontrolled hypertension', body: 'Rapid temperature changes can spike blood pressure.' },
      { title: 'Pregnancy', body: 'Extreme temperatures should be avoided during pregnancy.' },
      { title: 'Open wounds & acute injuries', body: 'Temperature changes can worsen fresh swelling, e.g. a sprained ankle.' },
      { title: 'Neuropathy', body: 'Reduced sensation raises the risk of burns.' },
    ],
  },
  faqs: [
    { q: 'What are the benefits of contrast therapy?', a: 'Better physical and mental state, less inflammation and muscle soreness, pain relief, faster muscle recovery, better cardiovascular health and circulation, and a stronger immune system. Athletes recover faster after heavy training.' },
    { q: 'How does an ice bath after the sauna help?', a: 'The sauna expands your blood vessels, improving circulation and flushing out toxins. The ice bath then constricts them, reducing inflammation. Going from one to the other is very rejuvenating.' },
    { q: 'Is hot and cold contrast therapy good for recovery?', a: 'Yes. Studies suggest it can speed up recovery after intense workouts, helping athletes make the most of training and perform better.' },
    { q: 'How do I start safely?', a: 'Start with a comfortable temperature and increase cold exposure gradually. Listen to your body in the first sessions and build tolerance slowly. Our team will guide you.' },
    { q: 'Can I do only the sauna or only the cold plunge?', a: 'Yes — both are available on their own. Each has its own benefits, but combining them amplifies the effect.' },
    { q: 'What safety measures should I take?', a: 'If you have an underlying condition such as a heart issue or open wounds, check with your doctor first. Be mindful of your temperature sensitivity and avoid prolonged exposure.' },
    { q: 'How often should I do contrast therapy?', a: 'Many people do 2–3 sessions a week, but it depends on your tolerance. Listen to your body and adjust.' },
  ],
  seoSections: [
    { h: 'Contrast therapy in Bangalore', p: 'Salt World in HSR Layout, Bengaluru offers hot and cold contrast therapy in a professional, controlled setting for beginners and experienced users alike. Book online, or try a package that adds float, salt cave or red light.' },
  ],
  whatsapp: "Hi! I'd like to know more about Contrast Therapy.",
};

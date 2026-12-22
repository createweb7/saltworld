import {
  Wind, Sparkles, ShieldCheck, Clock, BookOpen, Baby, Puzzle, Heart, Coffee, Brain, Moon, Smile,
  Wrench, GraduationCap, Truck, Headphones,
} from 'lucide-react';

// The old site's salt-therapy guide pages and company pages, rebuilt at
// their old addresses. Each page is a hero plus a list of blocks, drawn by
// components/site/salt-guide-page.jsx.

export const GUIDES = [
  {
    slug: 'how-salt-therapy-work',
    group: 'guide',
    name: 'How it works',
    seo: {
      title: 'How Does Salt Therapy Work? | Halotherapy Explained | Salt World Bangalore',
      description: 'What happens in a salt room: how dry salt particles reach your airways and skin, what they do, and who salt therapy suits. Salt World, HSR Layout, Bengaluru.',
    },
    hero: {
      eyebrow: 'Salt therapy guide',
      title: 'How salt therapy',
      em: 'works.',
      body: 'A machine called a halogenerator grinds pure salt into a fine, dry mist. You sit back and breathe normally; the salt does the rest.',
      img: '/salt-guide/salt-room-chair.webp',
      alt: 'A reclining chair in the salt-covered salt room',
    },
    blocks: [
      {
        type: 'steps', eyebrow: 'In the room', h: 'From salt crystal to your lungs.',
        items: [
          { title: 'Salt is ground into a dry mist', body: 'The halogenerator grinds 100% pharmaceutical-grade salt into particles of 0–5 microns and blows them into the room.' },
          { title: 'You breathe normally', body: 'Larger particles settle in the nose and throat. The smallest travel deep into the airways and lungs.' },
          { title: 'The airways respond', body: 'Salt draws moisture into the airways, thinning mucus. Tiny hairs called cilia sweep it out, along with dust, pollen and pollutants.' },
          { title: 'The skin benefits too', body: 'Salt also settles on your skin, which many guests with dry, itchy skin find soothing.' },
        ],
      },
      {
        type: 'prose', eyebrow: 'For breathing', h: 'A gentle brush for your airways.',
        paras: [
          'Your airways are lined with millions of tiny hairs called cilia. They move constantly, carrying mucus, and whatever is trapped in it, up and out. Inhaled salt helps this natural clearing work: it thins sticky mucus so the cilia can move it.',
          'That is why many guests cough a little during or after a session, and why people with a stubborn cough, blocked sinuses or allergies come back.',
        ],
        img: '/salt-guide/adult-session.webp', alt: 'A guest resting in the salt room',
      },
      {
        type: 'prose', eyebrow: 'For skin', h: 'Salt on the skin.',
        paras: [
          'Salt particles that land on the skin are naturally cleansing. Guests with eczema, psoriasis, acne or dry skin often tell us their skin feels calmer and less itchy after a course of sessions.',
          'Some research suggests regular salt therapy may also help the body react less strongly to allergens, which is linked to both skin and breathing problems.',
        ],
        img: '/salt-guide/skin-glow.webp', alt: 'A smiling guest in the salt room', flip: true,
      },
      {
        type: 'cards', eyebrow: 'Why salt', h: 'What does salt bring?',
        items: [
          { icon: Wind, title: 'Loosens mucus', body: 'Draws moisture into the airways so mucus is thinner and easier to clear.' },
          { icon: Sparkles, title: 'Naturally anti-inflammatory', body: 'Helps calm irritated airways and skin.' },
          { icon: ShieldCheck, title: 'Naturally cleansing', body: 'Bacteria, mould and allergens do not thrive in dry, salty air.' },
          { icon: Moon, title: 'Deeply relaxing', body: 'Quiet, soft light and slow breathing. Many guests fall asleep.' },
        ],
      },
    ],
    faqs: [
      { q: 'What kind of salt do you use?', a: '100% pharmaceutical-grade sodium chloride made for halogenerators. The salt on the walls and floor is natural salt.' },
      { q: 'Is it the same as a Himalayan salt lamp or salt wall?', a: 'No. Salt lamps and salt walls look lovely but release almost no salt into the air. In salt therapy, a halogenerator puts a measured amount of fine, dry salt into the air you breathe.' },
      { q: 'How many sessions will I need?', a: 'One session is relaxing in itself. For a specific concern, most guests do a course of 10–20 sessions, two or three a week. See the page for your condition for details.' },
    ],
  },
  {
    slug: 'session',
    group: 'guide',
    name: 'Your session',
    seo: {
      title: 'Your Salt Therapy Session | What to Expect | Salt World Bangalore',
      description: 'What happens at a salt therapy session at Salt World: arrival, what to wear, the 60 minutes in the salt cave, kids’ sessions, and dos and don’ts. HSR Layout, Bengaluru.',
    },
    hero: {
      eyebrow: 'Salt therapy guide',
      title: 'Your session,',
      em: 'step by step.',
      body: 'Sixty quiet minutes in the salt cave. Read, listen to music, chat quietly or nap. All you need to do is breathe.',
      img: '/salt-guide/front-desk.webp',
      alt: 'A guest checking in at the Salt World front desk',
    },
    blocks: [
      {
        type: 'steps', eyebrow: 'What happens', h: 'From arrival to home.',
        items: [
          { title: 'Check in', body: 'Arrive a little early. Our team gives you a short introduction to salt therapy and asks about your health.' },
          { title: 'Cover up', body: 'We give you hair and shoe covers, so you take no salt home with you.' },
          { title: 'Relax for 60 minutes', body: 'Settle into a reclining chair. The halogenerator fills the room with fine, dry salt. Breathe normally, read or doze.' },
          { title: 'Warm drink', body: 'After your session, enjoy a freshly made soothing hot drink before you head home.' },
        ],
      },
      {
        type: 'checks', eyebrow: 'Good to know', h: 'Dos and don’ts.',
        columns: [
          { title: 'Do', tone: 'do', items: ['Wear loose, comfortable clothes', 'Expose skin you want the salt to reach', 'Bring your inhaler if you use one', 'Tell us about any health conditions', 'Drink water after your session'] },
          { title: 'Don’t', tone: 'dont', items: ['Apply creams or perfume just before', 'Come with a fever or in the first days of a cold', 'Rub your eyes during the session', 'Stop your medicines', 'Bring food or drinks into the salt room'] },
        ],
      },
      {
        type: 'cards', eyebrow: 'In the room', h: 'What is it like?',
        items: [
          { icon: Clock, title: '60 minutes', body: 'One session is an hour in the salt cave.' },
          { icon: BookOpen, title: 'Read or rest', body: 'Bring a book, listen to music or close your eyes.' },
          { icon: Baby, title: 'Kids’ room', body: 'Toys, puzzles and books keep children busy while they breathe.' },
          { icon: Coffee, title: 'Warm drink after', body: 'A freshly made soothing drink once you’re done.' },
        ],
      },
      {
        type: 'gallery', eyebrow: 'Inside', h: 'Our salt rooms.',
        images: [
          { src: '/home/salt-cave.webp', alt: 'Adult salt cave with reclining chairs' },
          { src: '/home/kids-salt-cave.webp', alt: 'Children playing in the kids’ salt cave' },
          { src: '/salt-guide/reading.webp', alt: 'Two guests reading in the salt room' },
          { src: '/salt-guide/kids-room.webp', alt: 'The kids’ salt room with toys and chairs' },
        ],
      },
    ],
    faqs: [
      { q: 'What should I wear?', a: 'Anything loose and comfortable. Salt does not stain, and it brushes off easily. If you have a skin condition, wear clothes that leave that area uncovered.' },
      { q: 'Is salt therapy a replacement for my medicines?', a: 'No. It is a complementary wellness session that works alongside your usual treatment. Keep taking your medicines as your doctor advises.' },
      { q: 'Can I come with my family?', a: 'Yes. Families, friends and groups are welcome. Children use the kids’ salt room with a parent.' },
    ],
  },
  {
    slug: 'evolution',
    group: 'guide',
    name: 'History',
    seo: {
      title: 'History of Salt Therapy | Halotherapy From Salt Mines to Today | Salt World',
      description: 'From Hippocrates and the salt mines of Wieliczka to the first halogenerator: the history of salt therapy (halotherapy), and how it came to India. Salt World, Bengaluru.',
    },
    hero: {
      eyebrow: 'Salt therapy guide',
      title: 'From salt mines to',
      em: 'salt rooms.',
      body: 'People have breathed salty air for their health for more than two thousand years. Here’s how the salt mine became the salt room.',
      img: '/salt-guide/salt-lamp.webp',
      alt: 'A glowing salt lamp and bowl of salt crystals',
    },
    blocks: [
      {
        type: 'timeline', eyebrow: 'Discovery', h: 'A short history of salt therapy.',
        items: [
          { when: 'Ancient Greece', title: 'Hippocrates and salt steam', body: 'The Greek physician Hippocrates recommended breathing steam from salt water for breathing troubles.' },
          { when: '1830s', title: 'The miners of Wieliczka', body: 'The Polish physician Felix Boczkowski noticed that workers in the Wieliczka salt mine had fewer breathing and skin problems than other people. He put it down to the salt dust they breathed.' },
          { when: '1940s', title: 'Shelter in the salt mines', body: 'During the Second World War, the German doctor Karl Spannagel saw that people sheltering from air raids in salt caves breathed more easily afterwards.' },
          { when: '1964', title: 'The first salt-mine clinic', body: 'Mieczysław Skulimowski opened an allergy clinic deep in the Wieliczka mine, one of the first underground salt treatment centres.' },
          { when: '1980s', title: 'The halogenerator', body: 'In Russia, the lung doctor Alina Chervinskaya and colleagues developed the halogenerator, a machine that recreates salt-mine air in an ordinary room. Halotherapy, as we know it today, was born.' },
          { when: 'Today', title: 'Salt rooms worldwide', body: 'Salt rooms now operate across Europe, the UK, the US and Australia. Salt World was among the first in India, in HSR Layout, Bengaluru.' },
        ],
      },
      {
        type: 'prose', eyebrow: 'Why it matters', h: 'The salt mine, recreated.',
        paras: [
          'Salt mines have constant temperature, very clean air and fine salt dust. A modern salt room recreates the part that matters: dry, fine salt in the air you breathe, in a calm, comfortable room, close to home.',
          'Read the research on our clinical studies page, or come and try a session for yourself.',
        ],
        img: '/salt-guide/salt-room-chair.webp', alt: 'The Salt World salt room',
        link: { href: '/clinical-studies', label: 'See the clinical studies' },
      },
    ],
    faqs: [],
  },
  {
    slug: 'clinical-studies',
    group: 'guide',
    name: 'Clinical studies',
    seo: {
      title: 'Salt Therapy Clinical Studies & Research | Halotherapy | Salt World',
      description: 'Research papers on salt therapy (halotherapy) and inhaled salt for asthma, COPD, bronchiectasis, cystic fibrosis, allergies and skin. Read the studies. Salt World, Bengaluru.',
    },
    hero: {
      eyebrow: 'Salt therapy guide',
      title: 'The',
      em: 'research.',
      body: 'Studies on dry salt therapy and inhaled salt, from respiratory journals and medical congresses. Open any paper to read it in full.',
      img: '/salt-guide/reading.webp',
      alt: 'Two guests reading in the salt room',
    },
    blocks: [
      {
        type: 'studies', eyebrow: 'Papers', h: 'Studies and reviews.',
        intro: 'Some of these papers study dry salt therapy (halotherapy) in a salt room; others study inhaled salt water given by a nebuliser, a related medical treatment. Results vary between studies, and many were small. They are shared for reading, not as medical advice.',
      },
    ],
    faqs: [
      { q: 'Is salt therapy proven?', a: 'There is promising research, mostly small studies, on salt therapy for breathing and skin conditions, and stronger evidence for inhaled salt water as a medical treatment in some lung conditions. Salt therapy is offered as a complementary wellness session, not as a medical treatment.' },
    ],
  },
  {
    slug: 'halite-yoga-salt-room-yoga',
    group: 'guide',
    name: 'Salt room yoga',
    seo: {
      title: 'Salt Room Yoga in Bangalore | Halite Yoga | Salt World HSR Layout',
      description: 'Yoga and breathing practice inside a salt room. Deep breathing in dry, salty air. Group and private salt room yoga sessions at Salt World, HSR Layout, Bengaluru.',
    },
    hero: {
      eyebrow: 'Salt room yoga',
      title: 'Yoga, in a',
      em: 'salt room.',
      body: 'Gentle yoga and breathing practice while fine salt fills the air around you. Every deep breath takes the salt further in.',
      img: '/salt-guide/yoga.webp',
      alt: 'A man meditating in the salt room',
    },
    blocks: [
      {
        type: 'prose', eyebrow: 'What it is', h: 'Halite yoga.',
        paras: [
          'Halite is the name for rock salt. Halite yoga is a gentle yoga and breathing practice done inside our salt room. It focuses on opening the chest and lungs, with slow, deep breathing (pranayama) at its heart.',
          'Deep yogic breaths carry the fine salt further into the airways than ordinary breathing, and the quiet, white room makes it easy to turn inwards.',
        ],
        img: '/salt-guide/salt-room-chair.webp', alt: 'The salt room',
      },
      {
        type: 'cards', eyebrow: 'Benefits', h: 'Why practise in salt?',
        items: [
          { icon: Wind, title: 'Opens the chest', body: 'Breathing practice and chest-opening poses help you use your full lung capacity.' },
          { icon: Brain, title: 'Calms the mind', body: 'Slow breathing in a quiet room settles the nervous system.' },
          { icon: Heart, title: 'Better circulation', body: 'Gentle movement and deep breathing get the blood flowing and ease fatigue.' },
          { icon: Smile, title: 'Less stress', body: 'Leave feeling relaxed and refreshed.' },
        ],
      },
      {
        type: 'chips', eyebrow: 'Sessions can focus on', h: 'Choose a focus.',
        items: ['Lungs and breathing', 'Blocked nose', 'Cough and throat', 'Sinus and headaches', 'Sleep', 'Snoring', 'Concentration', 'Stress and anxiety', 'Fitness', 'Glowing skin'],
      },
      {
        type: 'enquiry', eyebrow: 'Book a class', h: 'Arrange a yoga session.',
        body: 'Salt room yoga is arranged for small groups and private sessions. Tell us when you’d like to come, how many people, and what you’d like to focus on.',
        topic: 'Booking help', messageLabel: 'Preferred day, time and number of people',
      },
    ],
    faqs: [
      { q: 'Do I need yoga experience?', a: 'No. Sessions are gentle and suit beginners. Tell us about any injuries or health conditions beforehand.' },
      { q: 'What should I wear?', a: 'Loose, comfortable clothes you can move in. We provide hair and shoe covers.' },
    ],
  },
  {
    slug: 'childcare',
    group: 'guide',
    name: 'For kids',
    seo: {
      title: 'Salt Therapy for Kids in Bangalore | Kids Salt Cave | Salt World',
      description: 'A salt cave built for children: toys, games and books while they breathe clean, salty air. For frequent colds, coughs, allergies and dry skin. From 6 months. Salt World, HSR Layout.',
    },
    hero: {
      eyebrow: 'Kids’ salt cave',
      title: 'They play.',
      em: 'They breathe.',
      body: 'A salt room filled with toys, puzzles and books. Children simply play while they breathe clean, salty air. Parents stay with them throughout.',
      img: '/salt-guide/kids-sand.webp',
      alt: 'Two children playing with toy trucks in the kids’ salt room',
    },
    blocks: [
      {
        type: 'prose', eyebrow: 'Why parents come', h: 'Growing up with city air.',
        paras: [
          'Children breathe faster than adults and take in more of the dust and pollution around them. Many catch one cold after another, or live with a cough, allergies, asthma or dry, itchy skin.',
          'Salt therapy is a drug-free, non-invasive hour that children actually enjoy. It helps loosen mucus and soothe the nose and airways, and many parents tell us their child breathes more easily after a course of sessions.',
        ],
        img: '/salt-guide/kids-playing.webp', alt: 'Children playing in the salt room',
      },
      {
        type: 'cards', eyebrow: 'The kids’ room', h: 'Built for children.',
        items: [
          { icon: Puzzle, title: 'Toys and games', body: 'Trucks, puzzles, books and a play corner. Salt on the floor is like a sandpit.' },
          { icon: Baby, title: 'From 6 months', body: 'Suitable for babies above 6 months, toddlers and older children.' },
          { icon: Heart, title: 'Parents stay', body: 'A parent or carer stays with the child for the whole session.' },
          { icon: ShieldCheck, title: 'Gentle and drug-free', body: 'Nothing to swallow or inhale through a mask. They just breathe.' },
        ],
      },
      {
        type: 'chips', eyebrow: 'Parents bring children for', h: 'Common reasons.',
        items: ['Frequent colds', 'Lingering cough', 'Blocked nose', 'Allergies', 'Asthma (alongside their inhalers)', 'Eczema and dry skin', 'Snoring'],
      },
      {
        type: 'gallery', eyebrow: 'Inside', h: 'The kids’ salt cave.',
        images: [
          { src: '/home/kids-salt-cave.webp', alt: 'Children playing in the kids’ salt cave' },
          { src: '/salt-guide/kid-smile.webp', alt: 'A smiling boy in the salt room' },
          { src: '/salt-guide/kids-toys.webp', alt: 'Toy shelves in the kids’ salt room' },
          { src: '/salt-guide/kids-room.webp', alt: 'The kids’ salt room' },
        ],
      },
    ],
    faqs: [
      { q: 'From what age can children have salt therapy?', a: 'From 6 months. Younger babies should not come.' },
      { q: 'Does my child need to stop their medicines?', a: 'No. Keep giving any medicines exactly as your child’s doctor advises. Salt therapy is a complementary session.' },
      { q: 'Can my child come with a cold?', a: 'Not in the first three days of a cold or with a fever, so they do not pass it on. Once they are past that stage, they are welcome.' },
      { q: 'Will my child cough?', a: 'Some children cough a little or get a runny nose during or after a session. That is mucus loosening, and it usually settles within a day.' },
    ],
  },
  {
    slug: 'quit-smoking',
    group: 'guide',
    name: 'Quit smoking',
    seo: {
      title: 'Salt Therapy for Smokers & Ex-Smokers | Quit Smoking | Salt World Bangalore',
      description: 'Quitting smoking, or trying to? How salt therapy (halotherapy) may help loosen mucus and ease a smoker’s cough as your lungs recover. Salt World, HSR Layout, Bengaluru.',
    },
    hero: {
      eyebrow: 'Quit smoking',
      title: 'Quit smoking.',
      em: 'Breathe easy.',
      body: 'Stopping smoking is the best thing you can do for your lungs. Salt therapy is a calm, drug-free way to help them along as they recover.',
      img: '/salt-guide/quit-smoking.webp',
      alt: 'A fist crushing cigarettes',
    },
    blocks: [
      {
        type: 'prose', eyebrow: 'Why quit', h: 'Your lungs start recovering.',
        paras: [
          'Smoking is linked to much more than cancer: COPD and emphysema, bronchitis, heart disease, a constant cough, poor sleep, and a dulled sense of taste and smell. Tar and mucus build up in the airways, and the tiny hairs that clear them stop working well.',
          'When you stop, the airways begin to repair. Many ex-smokers notice they cough more at first, as the lungs start clearing out what has built up.',
        ],
        img: '/salt-guide/lounge-nap.webp', alt: 'A guest resting in the salt room',
      },
      {
        type: 'cards', eyebrow: 'How salt can help', h: 'Support for recovering lungs.',
        items: [
          { icon: Wind, title: 'Loosens mucus', body: 'Fine salt thins sticky mucus so the airways can clear it more easily.' },
          { icon: Sparkles, title: 'Soothes a smoker’s cough', body: 'Many smokers and ex-smokers tell us their cough feels gentler after a course.' },
          { icon: Brain, title: 'A calm hour, smoke-free', body: 'Relaxing breathing time helps with the stress that makes people reach for a cigarette.' },
        ],
      },
      {
        type: 'steps', eyebrow: 'Tips', h: 'What helps people quit?',
        items: [
          { title: 'Set a date', body: 'Pick a quit day and tell the people around you.' },
          { title: 'Know your triggers', body: 'Notice when you reach for a cigarette, such as with tea, after meals or under stress, and plan something else for those moments.' },
          { title: 'Get support', body: 'Talk to your doctor about nicotine replacement and other help. India’s free quitline is 1800-112-356.' },
          { title: 'Expect slips', body: 'Most people try a few times before they quit for good. A slip is not a failure; start again.' },
        ],
      },
    ],
    faqs: [
      { q: 'Can salt therapy make me quit smoking?', a: 'No. Quitting takes your decision and, ideally, support from your doctor or a quitline. Salt therapy can help your airways feel clearer as they recover.' },
      { q: 'I still smoke. Can I come?', a: 'Yes. Many smokers come to ease their cough. Avoid smoking just before your session.' },
    ],
  },
  {
    slug: 'media',
    group: 'company',
    name: 'In the media',
    seo: {
      title: 'Salt World in the Media | Press Coverage | Salt Therapy Bangalore',
      description: 'Salt World and salt therapy in the news: Deccan Herald, The New Indian Express, Business Standard, Bangalore Mirror, Prajavani and more.',
    },
    hero: {
      eyebrow: 'Press',
      title: 'Salt World in',
      em: 'the news.',
      body: 'Newspapers, magazines and TV channels that have covered Salt World and salt therapy in India.',
      img: '/home/salt-lounge.webp',
      alt: 'Guests relaxing in the Salt World salt cave',
    },
    blocks: [{ type: 'press', eyebrow: 'Coverage', h: 'Read the articles.' }],
    faqs: [],
  },
  {
    slug: 'open-salt-cave-salt-therapy-business',
    group: 'company',
    // Hidden on request (2026-12-21) until the client confirms they still
    // build salt rooms; the address redirects to /contact (next.config.js).
    hidden: true,
    name: 'Open a salt room',
    seo: {
      title: 'Open a Salt Room | Salt Therapy Business & Franchise | Salt World',
      description: 'Set up a salt room at your spa, hotel, clinic, school or home. Salt World builds turnkey salt rooms with halogenerator, training and support. Ask for a free estimate.',
    },
    hero: {
      eyebrow: 'For business',
      title: 'Open a',
      em: 'salt room.',
      body: 'We design and build complete salt rooms for spas, hotels, clinics, schools and homes: the halogenerator, the salt, the lighting and the training.',
      img: '/salt-guide/kids-room.webp',
      alt: 'A salt room built by Salt World',
      cta: { href: '#enquiry', label: 'Get a free estimate' },
    },
    blocks: [
      {
        type: 'prose', eyebrow: 'Turnkey', h: 'Your salt room, built for your space.',
        paras: [
          'Our mission is to make salt therapy available to everyone. Whether you are an investor, a business or building one for your family, we recreate the salt cave microclimate in your space.',
          'We build salt rooms of any size, using high-quality natural salt, with the right lighting and sound to make it a quiet, private place to relax.',
        ],
        img: '/salt-guide/salt-room-chair.webp', alt: 'A reclining chair in a salt room',
      },
      {
        type: 'cards', eyebrow: 'What you get', h: 'Everything you need.',
        items: [
          { icon: Wrench, title: 'Halogenerator', body: 'Our dry salt aerosol generator, with a one-year warranty.' },
          { icon: GraduationCap, title: 'Free training', body: 'Training on running salt therapy sessions, and on marketing them.' },
          { icon: Truck, title: 'Ready in 4–6 weeks', body: 'Your salt room, designed and built within 4–6 weeks.' },
          { icon: Headphones, title: 'Support', body: 'Onsite support and maintenance, wherever you are.' },
        ],
      },
      {
        type: 'chips', eyebrow: 'Where we build', h: 'A salt room fits almost anywhere.',
        items: ['Hotels and resorts', 'Spas and massage centres', 'Yoga studios', 'Hospitals and clinics', 'Schools and pre-schools', 'Apartments', 'Private homes', 'Shopping malls'],
      },
      {
        type: 'enquiry', id: 'enquiry', eyebrow: 'Free estimate', h: 'Tell us about your space.',
        body: 'Share where you’d like the salt room, its rough size, and whether it’s for your business or your home. We’ll call you back with a free estimate.',
        source: 'salt-room-business', topic: 'Open a salt room', messageLabel: 'About your space (city, size, business or home)',
      },
    ],
    faqs: [],
  },
];

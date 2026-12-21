import { Droplets, Wind, Leaf, ShieldCheck, Sparkles, Moon, Waves, Ear, Smile, Thermometer, HeartPulse } from 'lucide-react';

// The old site's condition pages (saltworld.in/salt-therapy-<condition>),
// rewritten. Salt therapy is offered as a complementary wellness session, so
// the copy says what guests can expect and what research looked at; it makes
// no cure claims and always tells people to keep their doctor's treatment.
// The old pages' "75–98% efficacy", "fewer antibiotics/hospital visits" and
// "kills bacteria" lines are deliberately left out.

const MUCUS = { icon: Droplets, title: 'Loosens mucus', body: 'Fine, dry salt particles draw moisture into the airways, which thins sticky mucus so it is easier to cough up and clear.' };
const CALM = { icon: Wind, title: 'Soothes irritated airways', body: 'Salt is naturally anti-inflammatory. Many guests say their chest and nose feel lighter and less tight after a session.' };
const CLEAN = { icon: ShieldCheck, title: 'Clean, dry, salty air', body: 'An hour away from dust, pollen and city pollution, in air that bacteria and allergens do not thrive in.' };
const CALMER = { icon: Leaf, title: 'A calmer immune response', body: 'Some research suggests regular salt therapy may help the body react less strongly to everyday allergens.' };
const REST = { icon: Moon, title: 'An hour to slow down', body: 'Reclining chairs, soft light and slow breathing. Stress makes most breathing and skin problems worse.' };

const FAQ_MEDICINE = { q: 'Do I need to stop my medicines?', a: 'No. Keep taking your medicines exactly as your doctor advises. Salt therapy is a complementary wellness session and does not replace medical treatment. If you want to change any medicine, talk to your doctor first.' };
const FAQ_KIDS = { q: 'Can children have salt therapy?', a: 'Yes, from 6 months of age. Our kids’ salt room has toys and games, so children simply play and breathe. A parent stays with them throughout.' };
const FAQ_FEEL = { q: 'What will I feel during a session?', a: 'Most people feel nothing more than a faint salty taste. Some cough a little or notice a runny nose during or after a session; that is the mucus loosening and usually settles within a day.' };

export const CONDITIONS = [
  {
    slug: 'salt-therapy-asthma',
    name: 'Asthma',
    topic: 'asthma',
    icon: Wind,
    seo: {
      title: 'Salt Therapy for Asthma in Bangalore | Halotherapy | Salt World',
      description: 'How salt therapy (halotherapy) may help people with asthma breathe easier, alongside their usual treatment. Sessions, research and FAQs. Salt World, HSR Layout, Bengaluru.',
    },
    hero: {
      title: 'Asthma, and',
      em: 'easier breathing.',
      body: 'An hour in our salt cave, breathing clean, dry, salty air. Many of our guests with asthma come regularly, alongside the treatment their doctor prescribes.',
      img: '/home/salt-lounge.webp',
      alt: 'Guests relaxing in the Salt World salt cave',
    },
    about: [
      'Between 15 and 20 million people in India live with asthma. When the airways meet something that irritates them, such as dust, smoke, pollen or cold air, they narrow, the muscles around them tighten and they make more sticky mucus. That is what makes breathing hard.',
      'Inhalers and medicines control asthma and must not be stopped. Salt therapy is something people add alongside them: a calm, drug-free hour that helps clear mucus and soothe the airways.',
    ],
    symptoms: ['Wheezing', 'Coughing, often at night', 'Shortness of breath', 'Tight chest', 'Breathlessness on stairs', 'Colds that go to the chest'],
    help: [MUCUS, CALM, CLEAN, REST],
    plan: { sessions: '15–20', perWeek: '2–3', note: 'Most guests start with a course of sessions close together, then come back for top-ups, for example before the monsoon or winter, when asthma often flares.' },
    stories: [
      { quote: 'I have asthma, hay fever and an allergy to pollen. The sessions helped me with a lot of my problems. It’s very relaxing and calm, and I really like the lights on the ceiling.', author: 'Kannan M.' },
      { quote: 'I have mild asthma and I’m allergic to feather pillows. After one session my nose and chest felt clear that night, and the next day I felt more energised.', author: 'Jency K.' },
    ],
    faqs: [
      { q: 'Can salt therapy cure asthma?', a: 'No. Asthma has no cure, and salt therapy is not a treatment for it. Many people find regular sessions help them breathe more comfortably, alongside the inhalers and medicines their doctor prescribes.' },
      FAQ_MEDICINE,
      { q: 'Is it safe during an asthma attack?', a: 'No. Please do not come during an attack or a bad flare-up. Wait until your breathing has settled, and bring your reliever inhaler to every session.' },
      { q: 'Why is asthma worse in winter?', a: 'Cold air can irritate the airways, and the mucus that lines them can thicken, which raises the chance of chest infections. That is why many guests book a course before winter.' },
      FAQ_KIDS,
      FAQ_FEEL,
    ],
  },
  {
    slug: 'salt-therapy-bronchiectasis',
    name: 'Bronchiectasis',
    topic: 'bronchiectasis',
    icon: Droplets,
    seo: {
      title: 'Salt Therapy for Bronchiectasis in Bangalore | Halotherapy | Salt World',
      description: 'Salt therapy (halotherapy) as a complementary way to help loosen mucus with bronchiectasis. What to expect, how often to come, and the research. Salt World, Bengaluru.',
    },
    hero: {
      title: 'Bronchiectasis, and',
      em: 'clearer airways.',
      body: 'Dry salt air helps loosen the mucus that collects in widened airways. A gentle, drug-free addition to your physiotherapy and medicines.',
      img: '/salt-guide/adult-session.webp',
      alt: 'A guest resting in a reclining chair in the salt room',
    },
    about: [
      'In bronchiectasis, some of the airways in the lungs become permanently widened, often after an infection such as pneumonia or a condition such as cystic fibrosis. Extra mucus collects in these widened areas, which causes a daily cough with phlegm, tiredness and repeated chest infections.',
      'Treatment usually includes airway-clearance physiotherapy and medicines from your doctor. Salt therapy is a complementary session some people add to help keep mucus moving.',
    ],
    symptoms: ['Daily cough with phlegm', 'Repeated chest infections', 'Breathlessness', 'Tiredness', 'Wheezing'],
    help: [MUCUS, CALM, CLEAN, REST],
    plan: { sessions: '20–30', perWeek: '2–3', note: 'Because the airways stay widened, many guests come back every two to three months for a few top-up sessions to keep mucus from building up.' },
    stories: [],
    faqs: [
      { q: 'Are bronchiectasis and COPD the same?', a: 'No, but many people have both. COPD is mostly caused by smoking and pollution. The cause of bronchiectasis is not known in about half of cases; it often follows an infection.' },
      { q: 'Is bronchiectasis the same as bronchitis?', a: 'No. Bronchitis is inflammation of the airways. In bronchiectasis the airways are permanently widened, which lets mucus collect.' },
      FAQ_MEDICINE,
      { q: 'Can I come during a chest infection?', a: 'Please wait until an acute infection, especially one with fever, has been treated and settled. Salt therapy is best between flare-ups.' },
      FAQ_FEEL,
    ],
  },
  {
    slug: 'salt-therapy-hay-fever-allergies',
    name: 'Hay fever & allergies',
    topic: 'allergies',
    icon: Leaf,
    seo: {
      title: 'Salt Therapy for Allergies & Hay Fever in Bangalore | Salt World',
      description: 'Sneezing, blocked nose and itchy eyes from dust, pollen or pets? How salt therapy (halotherapy) may help, how often to come, and FAQs. Salt World, HSR Layout, Bengaluru.',
    },
    hero: {
      title: 'Allergies, and',
      em: 'a clear nose.',
      body: 'An hour away from dust and pollen, breathing clean, dry, salty air. Many guests come before and during their allergy season.',
      img: '/salt-guide/friends.webp',
      alt: 'Two friends relaxing together in the salt room',
    },
    about: [
      'Hay fever, or allergic rhinitis, feels like a cold that never ends: a runny or blocked nose, sneezing, itchy eyes and sinus pressure. Unlike a cold, it is not caused by a virus. It is the body over-reacting to something harmless in the air, such as pollen, dust mites, mould or pet hair.',
      'In Bengaluru, dust and pollen are around for much of the year. Salt therapy gives your nose and airways an hour of clean air and helps clear the mucus that builds up.',
    ],
    symptoms: ['Sneezing', 'Runny or blocked nose', 'Red, itchy eyes', 'Sore throat', 'Cough', 'Wheezing', 'Tiredness and irritability'],
    help: [CLEAN, MUCUS, CALMER, CALM],
    plan: { sessions: '15–20', perWeek: '2–3', note: 'A short course of 5–10 sessions just before your allergy season starts, then top-ups during it, is what many regular guests do.' },
    stories: [
      { quote: 'As soon as you walk into the cave you notice a difference. It seems such a simple thing, but you can really breathe, and it is such a relief.', author: 'Tish W.' },
    ],
    faqs: [
      { q: 'Are allergies genetic?', a: 'Often, yes. If a parent has allergies, a child is more likely to have them too, though many people with allergies have no family history.' },
      { q: 'Are allergies contagious?', a: 'No. An allergy is your own immune system reacting to something harmless. You cannot catch it from someone else.' },
      { q: 'Will salt therapy replace my antihistamines?', a: 'No. Keep taking what your doctor recommends. Salt therapy is a complementary session; if you feel you need less medicine, discuss it with your doctor.' },
      FAQ_KIDS,
      FAQ_FEEL,
    ],
  },
  {
    slug: 'salt-therapy-copd',
    name: 'COPD',
    topic: 'copd',
    icon: HeartPulse,
    seo: {
      title: 'Salt Therapy for COPD in Bangalore | Halotherapy | Salt World',
      description: 'Salt therapy (halotherapy) as a complementary session for people with COPD (chronic bronchitis, emphysema): what to expect, research and safety. Salt World, Bengaluru.',
    },
    hero: {
      title: 'COPD, and a',
      em: 'gentler cough.',
      body: 'Many of our guests with COPD tell us their cough feels easier and the mucus less sticky after a course of sessions. Always alongside the care of your lung doctor.',
      img: '/salt-guide/lounge-nap.webp',
      alt: 'A guest resting in the salt room',
    },
    about: [
      'Chronic obstructive pulmonary disease (COPD) is the name for long-term lung conditions such as chronic bronchitis (inflamed airways) and emphysema (damaged air sacs). Both narrow the airways and make breathing harder, and they often occur together. COPD is becoming more common in India.',
      'The main causes are smoking, long exposure to dust and chemicals at work, and air pollution. A cough usually comes first, often dismissed as a “smoker’s cough”; breathlessness on stairs follows.',
    ],
    symptoms: ['Long-lasting cough', 'Mucus or phlegm', 'Breathlessness when active', 'Wheezing', 'Tight chest', 'Frequent chest infections'],
    help: [MUCUS, CALM, CLEAN, REST],
    plan: { sessions: '15–20', perWeek: '2–3', note: 'Salt therapy suits mild to moderate COPD. It is not suitable for stage 3 (severe) COPD; check with your doctor if you are unsure of your stage.' },
    stories: [],
    faqs: [
      { q: 'Is salt therapy safe for COPD?', a: 'For mild to moderate COPD, yes, as a complementary session. It is not suitable for severe (stage 3) COPD, during a flare-up, or if you are coughing up blood. Please check with your doctor first.' },
      { q: 'Are COPD and asthma the same?', a: 'No. Asthma comes and goes and often starts young. COPD develops slowly, usually after years of smoking or pollution, and its symptoms are there most of the time.' },
      { q: 'Are COPD and emphysema the same?', a: 'Emphysema is one type of COPD. COPD is the umbrella term that also covers chronic bronchitis.' },
      FAQ_MEDICINE,
      FAQ_FEEL,
    ],
  },
  {
    slug: 'salt-therapy-sinusitis',
    name: 'Sinusitis',
    topic: 'sinusitis',
    icon: Waves,
    seo: {
      title: 'Salt Therapy for Sinusitis in Bangalore | Sinus Relief | Salt World',
      description: 'Blocked sinuses, facial pressure and headaches? How salt therapy (halotherapy) may help clear mucus and ease congestion. Sessions and FAQs. Salt World, Bengaluru.',
    },
    hero: {
      title: 'Sinusitis, and',
      em: 'less pressure.',
      body: 'Dry salt air helps thin the mucus trapped in your sinuses so it can drain. A calm hour that many guests with blocked sinuses come back to.',
      img: '/landing/salt-therapy/hero.webp',
      alt: 'A guest relaxing in the salt cave',
    },
    about: [
      'Sinusitis is swelling of the lining of the sinuses, the air spaces in the bones of the face that drain mucus into the nose. It often starts after a cold. When the lining swells, mucus cannot drain, pressure builds and infection can follow.',
      'Most cases settle in a week or two. When sinus trouble keeps coming back, salt therapy is something people add to help keep the nose and sinuses clear.',
    ],
    symptoms: ['Blocked or runny nose', 'Pain or pressure in the face', 'Sinus headache', 'Pressure in the ears', 'Loss of smell or taste', 'Cough', 'Tiredness'],
    help: [MUCUS, CALM, CLEAN, CALMER],
    plan: { sessions: '15–20', perWeek: '2–3', note: 'Guests with sinus trouble that keeps returning often come back for a few top-up sessions whenever they feel a cold starting.' },
    stories: [],
    faqs: [
      { q: 'What causes sinusitis?', a: 'Usually a cold or flu virus; sometimes bacteria, allergies or nasal polyps. Anything that swells the lining of the nose can block the sinuses.' },
      { q: 'When should I see a doctor?', a: 'If you have a high temperature, severe pain or swelling around the eyes, symptoms lasting more than three weeks, or green or yellow mucus with fever, see a doctor first.' },
      FAQ_MEDICINE,
      FAQ_FEEL,
    ],
  },
  {
    slug: 'salt-therapy-snoring',
    name: 'Snoring',
    topic: 'snoring',
    icon: Moon,
    seo: {
      title: 'Salt Therapy for Snoring in Bangalore | Natural Remedy | Salt World',
      description: 'Snoring from a blocked nose? How salt therapy (halotherapy) may help clear nasal congestion for quieter, more restful sleep. Salt World, HSR Layout, Bengaluru.',
    },
    hero: {
      title: 'Snoring, and',
      em: 'quieter nights.',
      body: 'When snoring comes from a blocked nose, clearer nasal passages can make a real difference. Several guests and their partners have told us so.',
      img: '/salt-guide/relaxing.webp',
      alt: 'Two guests resting in the salt room',
    },
    about: [
      'Snoring is the rough sound made when air cannot flow freely through the nose and throat during sleep. It has many causes, including a blocked nose from a cold or allergy, sinusitis, nasal polyps or a deviated septum.',
      'Salt therapy can help nasal snorers, whose snoring comes from a narrow or congested nose. It will not help snoring caused by the shape of the throat or jaw.',
    ],
    symptoms: ['Loud snoring', 'Restless sleep', 'Breathing through the mouth', 'Dry mouth in the morning', 'Waking up tired'],
    help: [
      { icon: Wind, title: 'Clearer nose', body: 'Salt helps reduce congestion in the nose, so air can pass more easily at night.' },
      MUCUS,
      REST,
    ],
    plan: { sessions: '10–15', perWeek: '3', note: 'Start with three sessions a week until you notice a change, then come back for top-ups.' },
    stories: [],
    faqs: [
      { q: 'Does salt therapy help with sleep apnoea?', a: 'No. If you gasp or choke in your sleep, or stop breathing for moments, see a doctor. These can be signs of sleep apnoea, which needs medical care.' },
      { q: 'Which kind of snoring can it help?', a: 'Snoring caused by a blocked or congested nose. It will not change snoring caused by the throat, tongue or jaw.' },
      FAQ_FEEL,
    ],
  },
  {
    slug: 'salt-therapy-cough',
    name: 'Cough',
    topic: 'cough',
    icon: Thermometer,
    seo: {
      title: 'Salt Therapy for Cough in Bangalore | Dry & Chesty Cough | Salt World',
      description: 'A cough that lingers after a cold? How salt therapy (halotherapy) may help loosen mucus and soothe the airways. Sessions and FAQs. Salt World, HSR Layout, Bengaluru.',
    },
    hero: {
      title: 'A cough that',
      em: 'lingers?',
      body: 'Dry salt air helps loosen mucus so a chesty cough can do its job, and soothes a tickly throat. A calm hour for adults and children.',
      img: '/home/salt-cave.webp',
      alt: 'Two guests relaxing in the salt cave',
    },
    about: [
      'A cough is the body’s way of clearing mucus and irritants from the airways. Dry, tickly coughs come from an irritated throat; chesty coughs bring up mucus. Most coughs clear within two or three weeks.',
      'Coughs usually follow a cold or flu. They can also come from allergies, asthma or COPD, smoking, or acid reflux.',
    ],
    symptoms: ['Dry, tickly cough', 'Chesty cough with mucus', 'Night-time cough', 'Sore throat', 'Cough that lingers after a cold'],
    help: [MUCUS, CALM, CLEAN],
    plan: { sessions: '10–15', perWeek: '2–3', note: 'For a cough that keeps coming back, a course of sessions followed by occasional top-ups is what most guests do.' },
    stories: [
      { quote: 'My persistent cough cleared up, and the sessions were really pleasant and relaxing. I would recommend it to anyone.', author: 'Sarah K.' },
    ],
    faqs: [
      { q: 'When should I see a doctor about a cough?', a: 'If your cough lasts more than three weeks, you cough up blood, you have chest pain, a high fever or lose weight, see a doctor first.' },
      { q: 'Will I cough more during a session?', a: 'Sometimes, a little. That is mucus loosening and being cleared, and it usually settles within a day.' },
      FAQ_KIDS,
      FAQ_MEDICINE,
    ],
  },
  {
    slug: 'salt-therapy-eczema-psoriasis',
    name: 'Eczema & psoriasis',
    topic: 'skin',
    icon: Sparkles,
    seo: {
      title: 'Salt Therapy for Eczema & Psoriasis in Bangalore | Salt World',
      description: 'Dry, itchy, flaky skin? How salt therapy (halotherapy) may help soothe eczema and psoriasis, how often to come, and what to wear. Salt World, HSR Layout, Bengaluru.',
    },
    hero: {
      title: 'Eczema, psoriasis, and',
      em: 'calmer skin.',
      body: 'Fine salt settles on the skin during each session. Many guests with dry, itchy skin find it soothing, and come back for a course.',
      img: '/salt-guide/skin-glow.webp',
      alt: 'A smiling guest in the salt room',
    },
    about: [
      'Eczema makes skin dry, red, itchy and sometimes cracked or weeping. It varies a lot from person to person and is not contagious. Psoriasis is different: skin cells are replaced in days rather than weeks, building up raised, scaly patches.',
      'Both tend to flare with stress, weather and irritants. Salt therapy is a gentle, drug-free session people add to the skin care their doctor recommends.',
    ],
    symptoms: ['Dry, itchy skin', 'Redness', 'Flaking or scaly patches', 'Cracked skin', 'Flare-ups with stress'],
    help: [
      { icon: Sparkles, title: 'Soothes the skin', body: 'Fine salt particles settle on the skin, which many guests find eases itching and dryness.' },
      { icon: ShieldCheck, title: 'Balances the skin', body: 'Salt is naturally cleansing and may help the skin’s own protective layer.' },
      CALMER,
      REST,
    ],
    plan: { sessions: '15–20', perWeek: '2–3', note: 'Wear loose, comfortable clothes that let the salt reach the affected skin. Do not apply creams just before your session.' },
    stories: [],
    faqs: [
      { q: 'What should I wear?', a: 'Loose, comfortable clothing, so the areas you want to treat are exposed. Skip creams and lotions right before your session.' },
      { q: 'Will salt sting broken skin?', a: 'It may tingle on cracked or open skin. If it is uncomfortable, tell our team; we can adjust the session. Do not come with infected skin.' },
      FAQ_MEDICINE,
      FAQ_KIDS,
    ],
  },
  {
    slug: 'salt-therapy-ent',
    name: 'Ear, nose & throat',
    topic: 'ent',
    icon: Ear,
    seo: {
      title: 'Salt Therapy for ENT Problems in Bangalore | Ear, Nose & Throat | Salt World',
      description: 'Blocked nose, sore throat, hoarse voice? How salt therapy (halotherapy) may soothe recurring ear, nose and throat troubles. Salt World, HSR Layout, Bengaluru.',
    },
    hero: {
      title: 'Ear, nose &',
      em: 'throat.',
      body: 'The ear, nose and throat are connected, so trouble in one often spreads. Salt therapy is a calm way to help keep them clear.',
      img: '/salt-guide/reading.webp',
      alt: 'Two guests reading in the salt room',
    },
    about: [
      'Because the ear, nose and throat are linked, a blocked nose can lead to ear pressure, and a cold can settle into a sore throat or a hoarse voice. People who keep getting these troubles often look for ways to keep their airways clear between illnesses.',
      'Salt therapy helps loosen mucus and calm the lining of the nose and throat. Singers, teachers and others who use their voice a lot also come to us.',
    ],
    symptoms: ['Blocked or runny nose', 'Nasal congestion', 'Sore throat', 'Hoarse voice', 'Ear pressure', 'Recurring tonsil trouble'],
    help: [
      { icon: Wind, title: 'For the nose', body: 'Helps clear congestion and a runny nose, so breathing feels easier.' },
      { icon: Smile, title: 'For the throat', body: 'Soothes an irritated throat. Popular with singers, teachers and speakers.' },
      { icon: Ear, title: 'For the ears', body: 'A clearer nose can ease the pressure that builds in the ears during a cold.' },
      MUCUS,
    ],
    plan: { sessions: '10–15', perWeek: '2–3', note: 'Ear pain, discharge from the ear or a high temperature need a doctor first. Salt therapy is for the time between infections.' },
    stories: [],
    faqs: [
      { q: 'Can salt therapy treat an ear infection?', a: 'No. An ear infection, especially with pain, discharge or fever, needs a doctor. Salt therapy is a complementary session for keeping the nose and throat clear.' },
      { q: 'Is it good for my voice?', a: 'Many singers, teachers and speakers find their throat feels soothed after a session.' },
      FAQ_KIDS,
      FAQ_MEDICINE,
    ],
  },
  {
    slug: 'salt-therapy-cystic-fibrosis',
    name: 'Cystic fibrosis',
    topic: 'cystic-fibrosis',
    icon: Droplets,
    seo: {
      title: 'Salt Therapy for Cystic Fibrosis | Halotherapy | Salt World Bangalore',
      description: 'Salt therapy (halotherapy) as a complementary session for people with cystic fibrosis, and the research on inhaled salt. Talk to your CF team first. Salt World, Bengaluru.',
    },
    hero: {
      title: 'Cystic fibrosis, and',
      em: 'salty air.',
      body: 'Research on inhaled salt for cystic fibrosis is one reason salt therapy is known around the world. Always plan sessions with your CF team.',
      img: '/salt-guide/kids-playing.webp',
      alt: 'Children playing in the kids’ salt room',
    },
    about: [
      'Cystic fibrosis is an inherited condition that affects how salt and water move in and out of cells. The result is thick, sticky mucus in the lungs and digestive system, which leads to a troublesome cough and repeated chest infections.',
      'Doctors already use inhaled salt water (hypertonic saline) in cystic fibrosis care, and you will find two studies on it below. Salt therapy is a different, gentler, dry form, and is only a complementary session.',
    ],
    symptoms: ['Troublesome cough', 'Repeated chest infections', 'Sinus infections', 'Breathlessness', 'Poor growth'],
    help: [MUCUS, CALM, CLEAN],
    plan: { sessions: '20–30', perWeek: '2–3', note: 'Please talk to your cystic fibrosis team before booking. Many families follow a course with top-ups every two to three months.' },
    stories: [],
    faqs: [
      { q: 'Is salt therapy the same as the hypertonic saline my doctor prescribes?', a: 'No. Hypertonic saline is a medical treatment inhaled through a nebuliser. Salt therapy is dry salt in the air of a room, a gentler complementary session. Keep your prescribed treatment.' },
      { q: 'Can people with CF share the salt room?', a: 'People with cystic fibrosis should not be near each other because of cross-infection risk. Tell us when you book and we will arrange a private session.' },
      FAQ_MEDICINE,
      FAQ_KIDS,
    ],
  },
  {
    slug: 'salt-therapy-cold-flu',
    name: 'Cold & flu',
    topic: 'cold-flu',
    icon: Thermometer,
    seo: {
      title: 'Salt Therapy for Cold & Flu in Bangalore | Salt World',
      description: 'Always catching colds? How regular salt therapy (halotherapy) may help keep your nose and airways clear between colds. For adults and kids. Salt World, Bengaluru.',
    },
    hero: {
      title: 'Always catching',
      em: 'a cold?',
      body: 'Regular sessions help keep the nose and airways clear between colds. Especially popular with parents of children who seem to catch everything.',
      img: '/home/kids-salt-cave.webp',
      alt: 'Children playing in the kids’ salt cave',
    },
    about: [
      'Most people catch a few colds a year, and children catch many more. Medicines ease the symptoms, but many people look for ways to keep their airways clear between colds.',
      'Dry salt particles act a little like a gentle brush in the nose and airways. They help loosen mucus and calm congestion.',
    ],
    symptoms: ['Sore throat', 'Sneezing', 'Runny or blocked nose', 'Headache', 'Watery eyes', 'Cough'],
    help: [MUCUS, CALM, CLEAN],
    plan: { sessions: '12–20', perWeek: '2–3', note: 'Please do not come in the first three days of a cold or flu, or with a fever, when you are most contagious. Sessions help most as you recover and between colds.' },
    stories: [],
    faqs: [
      { q: 'Can I come when I have a cold?', a: 'Not in the first three days, or if you have a fever, so you do not pass it on. Come once you are past that stage.' },
      { q: 'How often should I come?', a: 'If you catch colds often, two or three sessions a week for a few weeks, then occasional top-ups, is what most guests do.' },
      FAQ_KIDS,
      FAQ_FEEL,
    ],
  },
];

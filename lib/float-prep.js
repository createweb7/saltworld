// What to do before a float session, from the centre's own guidelines.
// Shown on /sensory-deprivation-tank and /couple-float (components/site/landing/FloatPrep.jsx).

export const FLOAT_PREP = {
  food: {
    title: 'Food guidelines',
    items: [
      'Eat a light meal 2 hours before your float. Your stomach shouldn’t be empty or full while you float.',
      'On the day of your visit, avoid anything oily, heavy or sugary, and avoid energy drinks, alcohol and caffeine.',
    ],
    note: 'Not following these can lead to an uncomfortable bowel movement while floating. There are no food limits after your session.',
  },
  makeup: {
    title: 'Make-up & personal care',
    items: [
      'Cosmetics, make-up, oils and creams need to be removed. Please bring your own make-up remover kit.',
      'Please avoid perfume, flowers or anything strongly scented when you come to Salt World, as other guests may be allergic.',
      'We advise not wearing contact lenses during your float. Please bring your own lens case.',
    ],
  },
  avoid: {
    title: 'Please don’t float if',
    items: [
      { t: 'You’ve had waxing, shaving, threading or bleaching', b: 'in the last 24–48 hours, depending on how sensitive your skin is.' },
      { t: 'Your hair was coloured recently.', b: 'Wait a few weeks. If the colour still stains the towel after a wash, please don’t plan your float yet.' },
      { t: 'You’ve had a keratin treatment recently.', b: 'Wait until it washes out (usually about 2 months), or bring your own swim cap so your hair stays out of the salt water.' },
      { t: 'You have a new tattoo.', b: 'Give it 4–6 weeks to heal.' },
      { t: 'You have a large open wound.', b: 'For a minor one, apply a thick layer of petroleum jelly before entering the tank.' },
      { t: 'You have certain medical conditions.', b: 'Such as uncontrolled urine leakage, heart trouble, epilepsy, seizures, blackouts, a communicable or infectious disease, or fever.' },
      { t: 'You’re on your period.', b: 'Or have any external vaginal discharge. You’re welcome to bring your own menstrual cup if you’re comfortable using one.' },
    ],
  },
  attire: {
    title: 'What to wear: we recommend floating nude',
    reasons: [
      { t: 'No itching', b: 'The water is highly concentrated with salt. Salt collects between your skin and your clothes and causes itching, which makes it hard to relax.' },
      { t: 'Zero touch', b: 'Sensory deprivation is the goal: no light, no sound, no smell and no gravity. With nothing touching your skin you feel zero touch too. Fabric can be distracting and heighten your sense of touch, so please take off everything that touches your skin.' },
      { t: 'Clean water for everyone', b: 'To keep the float solution clean for every guest, we have to control what goes into it. Swimwear can carry traces of chlorine, detergent and other chemicals.' },
    ],
    privacy: 'Your safety and privacy come first. The float room is a private chamber.',
    fallback: 'If you’d still rather wear something, nylon clothing or swimwear is fine. Please bring your own, as swimwear isn’t provided at the centre.',
  },
};

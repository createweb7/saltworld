// Press coverage from the old site's /media page. The clippings are served
// from public/press/files; the old /uploads/media/ addresses are rewritten there (next.config.js).
const M = '/press/files/';

export const PRESS = [
  { name: 'Deccan Herald', logo: '/press/deccan-herald.webp', date: 'January 2019', file: `${M}Deccan_Herald_saltworld_jan22_2019-1.pdf` },
  { name: 'The New Indian Express', logo: '/press/indian-express.webp', date: 'January 2019', file: `${M}The-New-Indian-Express-Bengaluru-02-JAN-2019-page-25.pdf` },
  { name: 'Business Standard', logo: '/press/business-standard.webp', date: 'January 2019', file: `${M}Business_Standard_Salt_Therapy_19Jan2019.pdf` },
  { name: 'Bangalore Mirror', logo: '/press/bangalore-mirror.webp', file: `${M}BangaloreMirror.pdf` },
  { name: 'Prajavani', logo: '/press/prajavani.webp', file: `${M}Prajavani_Bengaluru.pdf` },
  { name: 'BioSpectrum', logo: '/press/biospectrum.webp', title: 'Halotherapy, a drugless solution', file: `${M}halotherapy-a-drugless-solution-to-variety-of-ailments-.pdf` },
  { name: 'Siliconindia', logo: '/press/siliconindia.webp', date: 'August 2018', title: 'Alternative therapy clinics special', file: `${M}Alternative%20Therapy%20Clinics%20Special%20-%20August%202018%20-%20Siliconindia%20Magazine%20-1.pdf` },
  { name: 'PharmaBiz', logo: '/press/pharmabiz.webp', file: `${M}PharmaBiz.pdf` },
  { name: 'APN News', logo: '/press/apn-news.webp', file: `${M}APN_News.pdf` },
  { name: 'The City 24/7', logo: '/press/the-city-247.webp', title: 'The healing power of salt therapy', file: `${M}thecity247.com-The%20healing%20power%20of%20Salt%20therapy.pdf` },
  { name: 'Residents Watch', logo: '/press/residents-watch.webp', file: `${M}study-hsr_resident_watch.pdf` },
  { name: 'Thrillophilia', logo: '/press/thrillophilia.webp', file: `${M}thrillophilia.pdf` },
  { name: 'Asianet News', logo: '/press/asianet-news.webp', title: 'TV feature' },
  { name: 'Dighvijay News', logo: '/press/dighvijay-news.webp', title: 'TV feature' },
];

// The research papers the old site linked to. The PDFs are served from
// public/ at their old addresses (saltworld.in/study-….pdf), so links from
// other sites keep working. `topics` ties each paper to the condition pages.

export const STUDIES = [
  {
    file: 'study-halotherapy_aerosol_medicine_1995-1.pdf',
    title: 'Halotherapy for treatment of respiratory diseases',
    source: 'Chervinskaya & Zilber · Journal of Aerosol Medicine, 1995',
    topics: ['asthma', 'copd', 'bronchiectasis', 'cough', 'sinusitis'],
  },
  {
    file: 'study-copd-9-239.pdf',
    title: 'A review of halotherapy for chronic obstructive pulmonary disease',
    source: 'Rashleigh et al. · International Journal of COPD, 2014',
    topics: ['copd'],
  },
  {
    file: 'study-salt-halo-therapy-and-saline-inhalation.pdf',
    title: 'Salt halo therapy and saline inhalation administered to patients with COPD: a pilot study',
    source: 'Weinreich et al. · Journal of Palliative Care & Medicine, 2014',
    topics: ['copd'],
  },
  {
    file: 'study-25-22_ers_chervinskaya_ponikowska_e-poster.pdf',
    title: 'Dry sodium chloride aerosol in rehabilitation of patients with COPD',
    source: 'Chervinskaya & Ponikowska · European Respiratory Society poster',
    topics: ['copd'],
  },
  {
    file: 'study-tanaffos-12-022.pdf',
    title: 'Efficacy of halotherapy for improvement of pulmonary function tests and quality of life of non-cystic fibrosis bronchiectatic patients',
    source: 'Tanaffos, 2013',
    topics: ['bronchiectasis'],
  },
  {
    file: 'study-27-dsca_halotherapy_treatment_sinusitis_asthma_abs.pdf',
    title: 'Dry sodium chloride aerosol (halotherapy) in the treatment of rhinosinusitis and asthma',
    source: 'Abstract',
    topics: ['sinusitis', 'asthma', 'ent'],
  },
  {
    file: 'study-saline_mucus_asthma_trial.pdf',
    title: 'Inhalation of hypertonic saline aerosol enhances mucociliary clearance in asthmatic and healthy subjects',
    source: 'Daviskas et al. · European Respiratory Journal, 1996',
    topics: ['asthma', 'cough'],
  },
  {
    file: 'study-saline_allergy_kids.pdf',
    title: 'Hypersaline nasal irrigation in children with symptomatic seasonal allergic rhinitis: a randomized study',
    source: 'Garavello et al. · Pediatric Allergy and Immunology, 2003',
    topics: ['allergies', 'ent', 'children'],
  },
  {
    file: 'study-a_controlled_trial_of_long-term_inhaled_hypertonic_saline.pdf',
    title: 'A controlled trial of long-term inhaled hypertonic saline in patients with cystic fibrosis',
    source: 'Elkins et al. · New England Journal of Medicine, 2006',
    topics: ['cystic-fibrosis'],
  },
  {
    file: 'study-mucus_clearance_and_lung_function.pdf',
    title: 'Mucus clearance and lung function in cystic fibrosis with hypertonic saline',
    source: 'Donaldson et al. · New England Journal of Medicine, 2006',
    topics: ['cystic-fibrosis'],
  },
  {
    file: 'study-salt_therapy_newspaper_articles.pdf',
    title: 'Inhaling salt mist helps cystic fibrosis',
    source: 'Reuters news report, 2006',
    topics: ['cystic-fibrosis'],
  },
  {
    file: 'study-halotherapyforsmokers.pdf',
    title: 'Effect of dry sodium chloride aerosol on the respiratory tract of tobacco smokers',
    source: 'Chervinskaya',
    topics: ['smoking', 'cough', 'copd'],
  },
  {
    file: 'study-halotherapy_for_dermatology.pdf',
    title: 'Prospects of halotherapy in sanatorium-and-spa dermatology and cosmetology',
    source: 'Chervinskaya',
    topics: ['skin'],
  },
  {
    file: 'study-halotherapyforrespiratorydiseases.pdf',
    title: 'Halotherapy of respiratory diseases',
    source: 'Review',
    topics: ['asthma', 'copd'],
  },
  {
    file: 'study-respiratoryhygiene_healthresortmedicine2006.pdf',
    title: 'Respiratory hygiene in health resort medicine',
    source: 'International Society of Medical Hydrology congress book',
    topics: [],
  },
  {
    file: 'study-halotherapybreathoffreshair2.pdf',
    title: 'Halotherapy, a naturopathic breath of fresh air',
    source: 'Article',
    topics: [],
  },
];

export const studiesFor = (topic) => STUDIES.filter((s) => s.topics.includes(topic));

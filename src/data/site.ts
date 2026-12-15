export const site = {
  name: 'Sparky’s Place',
  url: (
    import.meta.env?.PUBLIC_SITE_URL ||
    (typeof process !== 'undefined' && process.env.PUBLIC_SITE_URL) ||
    'https://sparkys-place.vercel.app'
  ).replace(/\/$/, ''),
  phone: '951-324-1032',
  phoneLink: 'tel:+19513241032',
  email: 'sparky@sparkys-place.com',
  street: '12155 Magnolia Ave, Suite 10-E',
  city: 'Riverside, CA 92503',
  hours: '10 AM – 10 PM',
  maps: 'https://www.google.com/maps/dir/?api=1&destination=12155+Magnolia+Ave+Suite+10-E+Riverside+CA+92503',
  mapEmbed:
    'https://maps.google.com/maps?q=12155%20Magnolia%20Ave%20Suite%2010-E%2C%20Riverside%2C%20CA%2092503&t=m&z=15&output=embed&iwloc=near',
  instagram: 'https://www.instagram.com/sparkys.place/',
  facebook: 'https://www.facebook.com/p/Sparkys-Place-61585514526943/',
  zeffy: 'https://www.zeffy.com/en-US/donation-form/donate-to-change-lives-25212',
} as const;

export const address = site.street + ', ' + site.city;
export const venue = site.name + ', ' + address;
export const nav = [
  ['Home', '/'],
  ['About', '/about/'],
  ['Meetings & events', '/events/list/#calendar'],
  ['Resources', '/resources/'],
  ['Contact', '/contact/'],
  ['Looking for a job?', '/jobs/'],
] as const;

export const values = [
  ['Compassion', 'We listen with kindness. Each person has a different story and deserves to be heard.'],
  ['Hope', 'We believe recovery is possible for everyone, wherever they are starting from.'],
  ['Accountability', 'We encourage honesty and help each other follow through on the commitments we make.'],
  ['Community', 'We bring people and families in Riverside together, so no one has to do this alone.'],
  ['Integrity', 'We speak honestly about what we can offer and keep our word to the people we serve.'],
  ['Empowerment', 'We help people recognize their strengths and make their own choices about recovery.'],
  ['Respect', 'We welcome different backgrounds, experiences and paths to recovery.'],
  ['Service', 'We give back through outreach, shared resources and support for our neighbors.'],
] as const;

export const resources = [
  {
    name: 'Inland Empire Central Office AA',
    category: 'Local meetings',
    description: 'Find Alcoholics Anonymous meetings in Riverside and nearby communities.',
    url: 'https://aainlandempire.org/meetings',
  },
  {
    name: 'Eastern Inland Empire Area NA',
    category: 'Local meetings',
    description: 'Search the local Narcotics Anonymous meeting list and find area service information.',
    url: 'https://www.eietodayna.org/',
    local: 'https://www.eietodayna.org/eiena-meetings/',
    label: 'Find a local NA meeting',
  },
  {
    name: 'Alcoholics Anonymous',
    category: 'Fellowships',
    description: 'Connect with people who share their experience of recovery from alcohol use.',
    url: 'https://www.aa.org/',
  },
  {
    name: 'Narcotics Anonymous',
    category: 'Fellowships',
    description: 'Find peer support for recovery from drug addiction, in person or online.',
    url: 'https://na.org/',
  },
  {
    name: 'Inland Empire Cocaine Anonymous',
    category: 'Fellowships',
    description: 'Find a local 12-step meeting for people recovering from cocaine or other drug use.',
    url: 'https://inlandempireca.org/',
  },
  {
    name: 'Crystal Meth Anonymous',
    category: 'Fellowships',
    description: 'Look up a Crystal Meth Anonymous meeting or read about what to expect on your first visit.',
    url: 'https://www.crystalmeth.org/',
  },
  {
    name: 'Al-Anon & Alateen',
    category: 'Families and housing',
    description: 'Find support for adults and teens affected by someone else’s drinking.',
    url: 'https://al-anon.org/',
    local: 'https://al-anon.org/al-anon-meetings/',
    label: 'Find a family support meeting',
  },
  {
    name: 'Sober Living Network',
    category: 'Families and housing',
    description:
      'Search a directory of sober living homes and learn what to look for in a recovery residence.',
    url: 'https://soberhousing.net/',
  },
  {
    name: 'Inland SoCal 211',
    category: 'Families and housing',
    description:
      'Dial 211 any time for help finding food, housing and other local services in Riverside County.',
    url: 'https://inlandsocaluw.org/211',
    local: 'tel:211',
    label: 'Call 211',
  },
];

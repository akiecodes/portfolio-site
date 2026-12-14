// Resume content shown in the detail panel. Each key matches a desk object's `section`.
export const profile = {
  name: 'Aakanksha Singh',
  headline: 'Java Developer · Software Developer at IBM',
};

export const sections = {
  about: {
    object: 'Notebook',
    title: 'About me',
    subtitle: 'Java developer, problem-solver, always learning',
    items: [
      {
        bullets: [
          'Software developer at IBM, working mainly in Java.',
          'Well versed in object-oriented programming, with growing depth in machine learning and computer vision.',
          'Keen to learn new technologies; comfortable leading teams and communicating across them.',
        ],
      },
    ],
  },

  experience: {
    object: 'IBM work folder',
    title: 'Experience',
    subtitle: 'IBM',
    items: [
      { heading: 'Software Developer', meta: 'IBM · Jul 2026 – Present' },
      { heading: 'Software Developer Intern', meta: 'IBM · Jan 2026 – Jul 2026' },
    ],
  },

  education: {
    object: 'Degree',
    title: 'Education',
    subtitle: 'The LNM Institute of Information Technology',
    items: [
      {
        heading: 'B.Tech, Communication and Computer Science',
        meta: '2021 – 2025 · CGPA 8.00 / 10',
        bullets: [
          'Nominated by the HOD as one of only two student representatives on the Board of Studies, reviewing the department curriculum alongside professors from IIT Delhi, IIT Jodhpur and others.',
          'President of Quizzinga, the quizzing society (2023–24).',
          'Associate General Secretary, Science & Tech Council (2023–24).',
          'Student Council Representative, Semester 1.',
        ],
      },
    ],
  },

  sarvam: {
    object: 'Trophy',
    title: 'Awards',
    subtitle: 'Hackathons and recognition',
    items: [
      { heading: 'Sarvam Buildathon 2026', meta: '3rd place' },
      {
        heading: 'Google TalentSprint WISH Scholar',
        meta: 'One of 65 students selected across India',
      },
      {
        heading: 'Tata Crucible Business Quiz 2023',
        meta: 'Represented my institution at the national level',
      },
    ],
  },

  google: {
    object: 'Boarding pass and stamps',
    title: 'Google AI Builder Cup 2026',
    subtitle: 'Grand Finale · Singapore',
    items: [
      {
        bullets: ['Made it through to the grand finale, held in Singapore.'],
      },
    ],
  },

  skills: {
    object: 'Java mug',
    title: 'Skills',
    subtitle: 'Java developer at heart',
    items: [
      { heading: 'Languages', meta: 'Java, C++, C, Python, JavaScript, HTML, CSS' },
      { heading: 'Data & ML', meta: 'Pandas, NumPy, Scikit-learn, Computer Vision, Machine Learning, Matlab' },
      { heading: 'Databases & tools', meta: 'MySQL, MongoDB, Docker' },
    ],
  },

  contact: {
    object: 'Business cards',
    title: 'Contact',
    subtitle: "Let's talk",
    items: [
      { heading: 'Email', link: 'mailto:singhaakanksha065@gmail.com', meta: 'singhaakanksha065@gmail.com' },
      { heading: 'GitHub', link: 'https://github.com/akiecodes', meta: 'github.com/akiecodes' },
    ],
  },
};

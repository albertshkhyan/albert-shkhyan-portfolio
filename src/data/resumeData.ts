import type { ResumeData } from '../types/resume';
import { projectEntries } from './projectsData';

export const resumeData: ResumeData = {
  name: 'Albert Shkhyan',
  tagline: 'Software Engineer',
  about:
    "Hi, I'm Albert — I build front-end and mobile apps with React, Next.js, and React Native, and enjoy turning ideas into fast, accessible products.",
  contact: {
    phone: '+37441979360',
    email: 'alikshkhyan@gmail.com',
    linkedinUrl: 'https://www.linkedin.com/in/albert-shkhyan-a7b200199/',
    location: 'Yerevan, Armenia',
  },
  summary:
    'Senior Frontend & Mobile Engineer with 7+ years of experience building web and mobile applications with React, Next.js and React Native, backed by Node.js and NestJS on the server side. Currently the main mobile engineer at Shiftr on three production Expo apps covering dating and matchmaking, a task marketplace, and concierge gifting. Experienced in frontend architecture, payments (Stripe), real-time systems (WebSockets, Socket.IO, Ably, Twilio), and interactive graphics with Three.js and Canvas. Focused on performance, maintainable UI systems, and test coverage that lets teams ship often.',
  skills: [
    {
      category: 'Frontend',
      items: [
        'React.js',
        'Next.js',
        'React Native',
        'Expo / EAS',
        'TypeScript',
        'JavaScript',
        'Redux Toolkit',
        'TanStack Query',
        'Zustand',
        'React Hook Form + Zod',
        'HTML5',
        'CSS / SCSS',
        'Tailwind CSS',
      ],
    },
    {
      category: 'Backend',
      items: [
        'Node.js',
        'NestJS',
        'Express',
        'REST API',
        'Authentication (JWT / OAuth2)',
      ],
    },
    {
      category: 'Data',
      items: ['PostgreSQL', 'MongoDB', 'TypeORM'],
    },
    {
      category: 'Testing',
      items: ['Jest', 'Vitest', 'React Testing Library', 'Playwright', 'Maestro', 'MSW'],
    },
    {
      category: 'DevOps',
      items: [
        'AWS (S3)',
        'Docker',
        'CI/CD (GitHub Actions)',
        'Deployment (Vercel / Netlify / AWS)',
        'Sentry',
      ],
    },
    {
      category: 'Build Tools',
      items: ['Vite', 'Webpack', 'Babel'],
    },
    {
      category: 'Performance',
      items: [
        'Code splitting',
        'Lazy loading',
        'Bundle optimization',
        'Web Vitals',
      ],
    },
    {
      category: 'Other',
      items: [
        'Git',
        'Socket.IO',
        'Twilio',
        'Ably',
        'Stripe / Stripe Identity',
        'Firebase',
        'Canvas / Three.js / WebGL',
        'Xcode / Android Studio',
      ],
    },
  ],
  experience: [
    {
      title: 'Senior Mobile Engineer',
      subtitle: 'Shiftr',
      date: '03/2026 - Present',
      location: 'Yerevan, Armenia',
      bullets: [
        'Main mobile engineer on three production React Native + Expo + TypeScript apps: Purgatory (dating and matchmaking), Six App (task marketplace) and Yeraz (concierge gifting). Author of most of the code in each (850+ commits across the three).',
        'Built complex multi-step flows (task creation, gift requests, matchmaker offers) with React Hook Form, Zod/Yup validation and persisted drafts.',
        'Integrated Stripe payments and Stripe Identity, Firebase and Google/Apple sign-in, and real-time chat over Socket.IO and Ably.',
        'Built API layers on TanStack Query and Axios with token refresh, caching, retries and OpenAPI contract snapshots that catch backend drift early.',
        'Set up quality gates: 1,000+ Jest test suites, Maestro end-to-end flows, pre-push lint/typecheck/test hooks, and EAS build and OTA update pipelines.',
      ],
    },
    {
      title: 'Software Engineer',
      subtitle: 'Brainstorm Technologies (Full-time)',
      date: '01/2021 - Present',
      location: 'Yerevan, Armenia',
      bullets: [
        'Designing, developing, and maintaining responsive and high-performance frontend applications using modern frameworks like React, Next.js, Node.js, Nest.js.',
        'Leading a team to architect and develop complex front-end applications integrated with backend systems using React.js, Next.js and React Native.',
        'Developing a sophisticated mobile application, using React Native, Firebase, Twilio for streamlined ticket collection and management.',
        'Handling APIs and data synchronization in React Native apps using RESTful APIs, and WebSockets for real-time updates.',
        'Managing state and data flow across large-scale applications using Redux, Context API, and hooks.',
        'Ensuring cross-browser compatibility, responsive design, and a high level of accessibility (WCAG) for all users.',
        'Developed interactive Canvas-based applications using Three.js, Fabric.js, and SVG, including a 2D sneaker builder and a floor planner for restaurant layouts, enhancing user interactivity and customization.',
      ],
    },
    {
      title: 'Front-End Developer & Mentor',
      subtitle: 'Level Up IT Center LLC (Full-time)',
      date: '01/2019 - 12/2020',
      location: 'Yerevan, Armenia',
      bullets: [
        'Designed and developed responsive front-end solutions using HTML, CSS, JavaScript, and React.js.',
        "Architected and built the company's main website, levelup.am, optimizing performance and enhancing user experience.",
        'Led the development of interactive and user-friendly interfaces, ensuring cross-browser compatibility and high performance.',
        'Instructed and mentored junior developers and students in web programming, covering key technologies such as HTML, CSS, JavaScript, and React.js.',
      ],
    },
  ],
  projects: projectEntries,
  languages: [
    { name: 'Armenian', level: 'Native', filledDots: 5 },
    { name: 'English', level: 'Advanced', filledDots: 3 },
    { name: 'Russian', level: 'Proficient', filledDots: 4 },
  ],
  social: [
    {
      name: 'Linkedin',
      href: 'https://www.linkedin.com/in/albert-shkhyan-a7b200199/',
      icon: 'linkedin',
    },
    { name: 'Github', href: 'https://github.com/albertshkhyan', icon: 'github' },
  ],
  achievements: [
    {
      title: 'Built Production Mobile Applications',
      description:
        'Developed and shipped React Native apps used by real users, including dating and matchmaking, a task marketplace, concierge gifting, events and ticketing, and booking platforms.',
      icon: 'mobile',
    },
    {
      title: 'Implemented Real-Time Systems',
      description:
        'Built live messaging and notification systems using WebSockets, Socket.IO, Ably, Twilio Conversations and push notifications.',
      icon: 'realtime',
    },
    {
      title: 'Scalable Frontend Architecture',
      description:
        'Designed maintainable frontend systems and state management with Redux Toolkit, TanStack Query and Zustand, backed by 1,000+ automated test suites across recent apps.',
      icon: 'architecture',
    },
  ],
  moreProjectsIntro: 'For more projects, please visit my ',
  moreProjectsLinks: [
    { label: 'LinkedIn page', href: 'https://www.linkedin.com/in/albert-shkhyan-a7b200199/' },
    { label: 'GitHub', href: 'https://github.com/albertshkhyan' },
  ],
};

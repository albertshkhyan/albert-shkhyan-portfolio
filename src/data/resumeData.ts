import type { ResumeData } from '../types/resume';
import { projectEntries } from './projectsData';

export const resumeData: ResumeData = {
  name: 'Albert Shkhyan',
  tagline: 'Senior Frontend & Mobile Engineer',
  about:
    "Hi, I’m Albert. I build web and mobile apps with React, Next.js and React Native, and I like them fast and accessible.",
  contact: {
    phone: '+37441979360',
    email: 'alikshkhyan@gmail.com',
    linkedinUrl: 'https://www.linkedin.com/in/albert-shkhyan-a7b200199/',
    location: 'Yerevan, Armenia',
  },
  summary:
    'Senior Frontend & Mobile Engineer with 7+ years of experience building web and mobile applications with React, Next.js and React Native, backed by Node.js and NestJS on the server side. Currently the main mobile engineer at Shiftr on three production Expo apps covering dating and matchmaking, a task marketplace, and concierge gifting. Experienced in frontend architecture, payments (Stripe), real-time systems (WebSockets, Socket.IO, Ably, Twilio), and interactive graphics with Three.js and Canvas. I care about performance, and about tests good enough that a team can ship often.',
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
        'Build and maintain web apps in React and Next.js, with Node.js and NestJS behind them.',
        'Lead a team building React, Next.js and React Native front ends on top of the company’s backend services.',
        'Develop a React Native app for collecting and managing tickets, on Firebase and Twilio.',
        'Keep React Native apps in sync with the backend over REST, and over WebSockets where updates must be live.',
        'Structure state and data flow in large apps with Redux, Context and hooks.',
        'Make the apps work across browsers and screen sizes, and follow WCAG for accessibility.',
        'Built interactive Canvas tools with Three.js, Fabric.js and SVG: a 2D sneaker builder and a floor planner for restaurant layouts.',
      ],
    },
    {
      title: 'Front-End Developer & Mentor',
      subtitle: 'Level Up IT Center LLC (Full-time)',
      date: '01/2019 - 12/2020',
      location: 'Yerevan, Armenia',
      bullets: [
        'Built responsive sites and front ends in HTML, CSS, JavaScript and React.',
        "Designed and built the company’s website, levelup.am, and tuned its speed and UX.",
        'Led front-end development of the company’s interactive interfaces.',
        'Taught and mentored students and junior developers: HTML, CSS, JavaScript and React.',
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
      title: 'React Native apps in production',
      description:
        'Shipped apps for dating and matchmaking, a task marketplace, concierge gifting, event ticketing and bookings.',
      icon: 'mobile',
    },
    {
      title: 'Real-time chat and notifications',
      description:
        'Live messaging and notifications over WebSockets, Socket.IO, Ably, Twilio Conversations and push.',
      icon: 'realtime',
    },
    {
      title: 'Front ends that stay maintainable',
      description:
        'State in Redux Toolkit, TanStack Query and Zustand, and 1,000+ automated test suites across recent apps.',
      icon: 'architecture',
    },
  ],
  moreProjectsIntro: 'There’s more on my ',
  moreProjectsLinks: [
    { label: 'LinkedIn page', href: 'https://www.linkedin.com/in/albert-shkhyan-a7b200199/' },
    { label: 'GitHub', href: 'https://github.com/albertshkhyan' },
  ],
};

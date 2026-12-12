import type { ProjectEntry } from '../types/resume';

const base = import.meta.env.BASE_URL;

export const projectEntries: ProjectEntry[] = [
  // —— Commercial Mobile Apps ——
  // Shiftr (03/2026 – Present)
  {
    title: 'Purgatory',
    category: 'commercial-mobile',
    logo: `${base}logos/purgatory-logo.svg`,
    date: '2026 - Present',
    location: 'Yerevan, Armenia',
    tags: ['React Native', 'Expo SDK 57', 'TypeScript', 'TanStack Query', 'Zustand', 'MMKV', 'Sentry'],
    role: 'Senior Mobile Engineer @ Shiftr',
    description:
      'Dating and social connection app with a matchmaker marketplace: users browse potentials across Dating and Couple Friends spaces, and professional matchmakers send curated picks for clients to approve or decline.',
    bullets: [
      'Built the end-to-end Matchmaker flow: requests and invitations, client shortlists, pick offers with approve/decline/cancel, matchmaker chat, reviews and client feedback.',
      'Implemented a schema-driven filter system (sliders, pickers, locks) that renders from the API contract, plus seed scripts that generate QA fixtures for every render variant.',
      'Shipped Stripe Identity verification, Google/Apple/Facebook sign-in, Expo push notifications with deep-link routing, and over-the-air EAS Updates.',
      'Kept the client in sync with the backend through OpenAPI contract snapshots, 380+ Jest test suites, and a release QA checklist with recorded evidence.',
    ],
  },
  {
    title: 'Six App',
    category: 'commercial-mobile',
    logo: `${base}logos/six-app-logo.svg`,
    date: '2026 - Present',
    location: 'Yerevan, Armenia',
    tags: ['React Native', 'Expo', 'TypeScript', 'Stripe', 'Ably', 'React Native Maps', 'Maestro'],
    role: 'Senior Mobile Engineer @ Shiftr',
    description:
      'Local task marketplace: posters publish tasks, providers send offers, and both sides chat, pay, complete and review the job, with disputes handled in-app.',
    bullets: [
      'Architected the app with Feature-Sliced Design and a mock-first repository layer, so screens shipped before the backend endpoints were live.',
      'Built the full task lifecycle: multi-step task creation with validation, offers, acceptance with payment hold, completion, tips, reviews and disputes.',
      'Integrated Stripe payments and Stripe Identity, real-time chat over Ably, and a clustered task map (react-native-maps + supercluster).',
      'Covered the app with 540+ Jest test suites and Maestro end-to-end flows; shipped releases up to v5.0.5 on iOS and Android.',
    ],
  },
  {
    title: 'Yeraz',
    category: 'commercial-mobile',
    logo: `${base}logos/yeraz-logo.svg`,
    date: '2026 - Present',
    location: 'Yerevan, Armenia',
    tags: ['React Native', 'Expo SDK 55', 'Expo Router', 'TypeScript', 'TanStack Query', 'Stripe', 'Socket.IO'],
    role: 'Senior Mobile Engineer @ Shiftr',
    description:
      'Concierge gifting app ("Dreams, delivered"): users create gift requests for occasions, review curated gift options, pay, and coordinate delivery with the Yeraz team over chat.',
    bullets: [
      'Built the multi-step gift request wizard with React Hook Form + Yup and user-scoped draft persistence.',
      'Implemented Stripe card payments with saved methods, vouchers and mixed voucher/card checkout, and delivery-zone pricing.',
      'Delivered real-time chat over Socket.IO with attachments, Firebase Google/Apple sign-in, and deep-linked investor invite and account-restore flows.',
      'Kept the app current with Expo SDK 55 and the Xcode 27 / iOS UIScene migration, with Jest, MSW and Maestro smoke tests.',
    ],
  },
  {
    title: 'TeeSheet',
    category: 'commercial-mobile',
    logo: `${base}logos/tee-sheet-logo.svg`,
    date: '2023 - 2024',
    location: 'Yerevan, Armenia',
    tags: ['React Native', 'TypeScript'],
    role: 'Frontend Engineer',
    description:
      'Golf tee-time booking app. Frontend for a system that helps golf courses and players manage tee time bookings, rounds, and groups.',
    bullets: [
      'Tee time booking and management for courses and players.',
      'Rounds and group coordination.',
    ],
    badges: ['demo'],
  },
  {
    title: 'Mementix',
    category: 'commercial-mobile',
    logo: `${base}logos/mementix-logo.svg`,
    titleHref: 'https://apps.apple.com/am/app/mementix/id6472716301',
    date: '2023 - 2024',
    location: 'Yerevan, Armenia',
    tags: ['React Native', 'TypeScript', 'NestJS', 'PostgreSQL'],
    role: 'Frontend Engineer',
    description:
      'Events, tickets, raffles, and social features. Create/join events, ticket management & resale, in-app chat (Twilio Conversations), raffles, and affiliate ticket links.',
    bullets: [
      'React Native app with real-time updates and offline support.',
      'Backend APIs for events, tickets, and user management.',
    ],
    badges: ['live', 'demo', 'appStore'],
    demoVideo: `${base}video/mementix-demo.mp4`,
    links: [
      { type: 'appStore', label: 'App Store', href: 'https://apps.apple.com/am/app/mementix/id6472716301' },
      { type: 'website', label: 'Website', href: 'https://mementix.com/' },
    ],
  },
  {
    title: 'MyFits',
    category: 'commercial-mobile',
    logo: `${base}logos/my-fits-logo.svg`,
    date: '2025 - 2026',
    location: 'Yerevan, Armenia',
    tags: ['React Native', 'Expo', 'TypeScript', 'React Query', 'Zustand'],
    role: 'Frontend Engineer',
    description:
      'Wardrobe and outfit tracking app: manage your closet, log what you wear each day, and save items straight from shopping sites.',
    bullets: [
      'Built an iOS Share Extension that scrapes product details when users share a page from a store.',
      'Integrated REST APIs and deep linking.',
      'Managed server state with React Query and client state with Zustand.',
    ],
    badges: ['demo'],
  },
  {
    title: 'Reserve-Me',
    category: 'commercial-mobile',
    logo: `${base}logos/reserve-me-logo.svg`,
    logoInvert: 'light',
    date: '2021 - 2022',
    location: 'Yerevan, Armenia',
    tags: ['React Native', 'TypeScript'],
    role: 'Frontend Engineer',
    description:
      'Restaurant table booking. Browse venues, view layouts, choose table/time, and book. Admin tools for floor plans and reservation management.',
    bullets: [
      'Venue browsing and table selection.',
      'Admin floor plans and reservation management.',
    ],
    badges: ['demo'],
  },
  // —— Commercial Web Platforms ——
  // Featured: full write-ups
  {
    title: 'Sigma',
    category: 'commercial-web',
    logo: `${base}logos/sigma-logo.svg`,
    logoInvert: 'dark',
    date: '2020 - 2022',
    location: 'Yerevan, Armenia',
    tags: ['React', 'TypeScript', 'Node.js', 'PostgreSQL'],
    role: 'Full-Stack Engineer',
    description:
      'Luxury fashion marketplace in the style of Farfetch: product discovery, catalog, checkout and the admin tools that run the store.',
    bullets: [
      'Built product catalog and discovery screens with dynamic search across the marketplace inventory.',
      'Implemented checkout with secure payments and real-time buyer chat.',
      'Worked across the React frontend and Node.js/PostgreSQL backend, including admin operations.',
      'Improved performance and UX across the platform.',
    ],
    badges: ['demo'],
    demoVideo: `${base}video/sigma-sinclair-demo.mp4`,
  },
  {
    title: 'Unico',
    category: 'commercial-web',
    logo: `${base}logos/unico-logo.svg`,
    logoInvert: 'dark',
    date: '2020 - 2021',
    location: 'Yerevan, Armenia',
    tags: ['React', 'TypeScript', 'Fabric.js', 'Canvas'],
    role: 'Frontend Engineer',
    description:
      'Custom sneaker store with a 2D sneaker builder: customers pick materials and colors for each part of the shoe, preview it live, and order it.',
    bullets: [
      'Built the canvas-based sneaker configurator with Fabric.js, with real-time preview as materials and colors change.',
      'Exported finished designs into the order flow so each order carries its custom design.',
      'Built admin screens for managing products, orders and labels.',
    ],
    badges: ['demo'],
    demoVideo: `${base}video/unico-demo.mp4`,
  },
  {
    title: 'MooMovesYou',
    category: 'commercial-web',
    date: '2022 - 2024',
    location: 'Yerevan, Armenia',
    tags: ['React', 'NestJS', 'TypeScript'],
    role: 'Full-Stack Engineer',
    description:
      'Moving and relocation platform connecting customers, movers and truckers, and the internal operations team.',
    bullets: [
      'Worked across four connected products: the customer website, the partner app for movers and truckers, the admin dashboard, and the NestJS API behind them.',
      'Built customer and partner web flows on React, integrated with the shared API.',
      'Built admin dashboard tools the operations team uses to manage the business.',
    ],
    links: [{ type: 'website', label: 'Website', href: 'https://moomovesyou.com/' }],
  },
  {
    title: 'TeeSwap',
    category: 'commercial-web',
    logo: `${base}logos/tee-swap-logo.png`,
    date: '2022 - 2023',
    location: 'Yerevan, Armenia',
    tags: ['React', 'Node.js', 'TypeScript'],
    role: 'Full-Stack Engineer',
    description:
      'Reciprocal tee-time booking platform: golf club members book tee times at partner clubs, and clubs manage what they offer.',
    bullets: [
      'Built separate web apps for members and for clubs, plus an admin dashboard.',
      'Built the Node.js/TypeScript API behind all three.',
    ],
    links: [{ type: 'website', label: 'Website', href: 'https://theteeswap.com/' }],
  },
  // Shorter entries
  {
    title: 'TicketShield',
    category: 'commercial-web',
    logo: `${base}logos/ticket-shield-logo.svg`,
    date: '2021 - 2022',
    location: 'Yerevan, Armenia',
    tags: ['React', 'TypeScript'],
    role: 'Frontend Engineer',
    description: 'Website for a traffic, DUI and defense law practice, with client intake and case workflows.',
    links: [{ type: 'website', label: 'Website', href: 'https://www.ticketshield.com/' }],
  },
  {
    title: 'Postcards',
    category: 'commercial-web',
    date: '2022 - 2023',
    location: 'Yerevan, Armenia',
    tags: ['React', 'TypeScript'],
    role: 'Frontend Engineer',
    description: 'Print e-commerce: order postcards, business cards and EDDM mailers, upload artwork, approve proofs, pay and track fulfillment.',
  },
  {
    title: 'Vendo',
    category: 'commercial-web',
    date: '2022 - 2023',
    location: 'Yerevan, Armenia',
    tags: ['Next.js', 'TypeScript'],
    role: 'Full-Stack Engineer',
    description: 'Buy-and-sell marketplace built with Next.js: profiles, listings, cart, checkout and payments.',
  },
  {
    title: 'GiftReggies',
    category: 'commercial-web',
    logo: `${base}logos/gift-reggies-logo.webp`,
    date: '2021 - 2022',
    location: 'Yerevan, Armenia',
    tags: ['React', 'TypeScript'],
    role: 'Frontend Engineer',
    description: 'Gift registry: a public wishlist page where friends can buy items or contribute toward them.',
  },
  // —— Personal Projects ——
  {
    title: 'solar-system-app',
    category: 'personal',
    date: '2024',
    location: '—',
    tags: ['React', 'React Three Fiber', 'Zustand', 'TypeScript', 'Vite'],
    description:
      '3D Solar System in the browser: planets, textures, moons, orbits, constellations, and space effects (starfield, Milky Way, bloom).',
    bullets: [
      '3D planets, moons, and orbits.',
      'Constellations and space effects.',
    ],
    links: [{ type: 'github', label: 'GitHub', href: 'https://github.com/albertshkhyan/3d-portfolio-solar-system-' }],
  },
  {
    title: 'codegapper-playground',
    category: 'personal',
    date: '2024',
    location: '—',
    tags: ['TypeScript'],
    description:
      'Interactive JS learning tool: it turns your own code into fill-in-the-blank exercises by parsing its AST.',
    bullets: ['AST-based exercise generation.', 'Interactive code editing.'],
    links: [{ type: 'github', label: 'GitHub', href: 'https://github.com/albertshkhyan/codegapper-playground' }],
  },
  {
    title: 'code-explainer-ai',
    category: 'personal',
    date: '2024',
    location: '—',
    tags: ['TypeScript'],
    description:
      'AI developer tool that explains code inside the editor (structured comments), including line-by-line explanations and complexity notes.',
    bullets: ['Line-by-line code explanations.', 'Complexity notes.'],
    links: [{ type: 'github', label: 'GitHub', href: 'https://github.com/albertshkhyan/code-explainer-ai' }],
  },
  {
    title: 'telegram-lite-frontend',
    category: 'personal',
    date: '2023',
    location: '—',
    tags: ['React', 'TypeScript', 'Socket.io', 'Tailwind CSS'],
    description:
      'Real-time chat UI with auth + messaging UX (infinite scroll, optimistic updates).',
    bullets: ['Real-time messaging.', 'Auth and optimistic updates.'],
    links: [{ type: 'github', label: 'GitHub', href: 'https://github.com/albertshkhyan/telegram-lite-frontend' }],
  },
  {
    title: 'telegram-lite-backend',
    category: 'personal',
    date: '2023',
    location: '—',
    tags: ['NestJS', 'TypeScript', 'PostgreSQL', 'Prisma', 'Socket.io'],
    description:
      'Backend for real-time chat: WebSocket messaging + REST APIs + auth.',
    bullets: ['WebSocket and REST APIs.', 'Auth and persistence.'],
    links: [{ type: 'github', label: 'GitHub', href: 'https://github.com/albertshkhyan/telegram-lite-backend' }],
  },
  {
    title: 'offline-issues-tracker',
    category: 'personal',
    date: '2023',
    location: '—',
    tags: ['React Native', 'Expo', 'TypeScript'],
    description:
      'Offline-first React Native tracker: works without internet, syncs changes when connection returns (optimistic UX + persistence).',
    bullets: ['Offline-first with sync.', 'Optimistic updates.'],
    links: [{ type: 'github', label: 'GitHub', href: 'https://github.com/albertshkhyan/offline-issues-tracker' }],
  },
  {
    title: 'binance-clone',
    category: 'personal',
    date: '2023',
    location: '—',
    tags: ['React Native', 'Expo', 'TypeScript'],
    description:
      'Binance-inspired mobile UI focused on animations and market-data style screens.',
    bullets: ['Market data UI.', 'Animations and charts.'],
    links: [{ type: 'github', label: 'GitHub', href: 'https://github.com/albertshkhyan/binance-clone' }],
  },
  {
    title: 'my-fits-demo',
    category: 'personal',
    date: '2023',
    location: '—',
    tags: ['SwiftUI'],
    description:
      'iOS SwiftUI wardrobe app demo: organize clothes, style boards, closet value, wishlist + animated stats.',
    bullets: ['Closet organization.', 'Style boards and stats.'],
    links: [{ type: 'github', label: 'GitHub', href: 'https://github.com/albertshkhyan/my-fits-demo' }],
  },
  {
    title: 'nestjs-s3-upload-api',
    category: 'personal',
    date: '2023',
    location: '—',
    tags: ['NestJS', 'TypeScript', 'AWS S3', 'Swagger', 'JWT'],
    description:
      'Production-style NestJS API for pre-signed S3 uploads, JWT auth, and Swagger docs.',
    bullets: ['Pre-signed S3 uploads.', 'JWT and Swagger.'],
    links: [{ type: 'github', label: 'GitHub', href: 'https://github.com/albertshkhyan/nestjs-s3-upload-api' }],
  },
  {
    title: '2017-teaching-roadmap',
    category: 'personal',
    date: '2017',
    location: '—',
    tags: ['HTML'],
    description:
      'Teaching materials + lesson roadmap (used as a map for student lessons).',
    bullets: ['Lesson roadmap and materials.'],
    links: [{ type: 'github', label: 'GitHub', href: 'https://github.com/albertshkhyan/2017-teaching-roadmap' }],
  },
];

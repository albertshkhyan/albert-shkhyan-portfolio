/**
 * The "npm run prove-it" strip under the header. Every line must stay true to the resume:
 * - 7+ years: resumeData.summary
 * - 3 production Expo apps, 850+ commits: Shiftr entry in resumeData.experience
 * - 1,000+ Jest suites: Shiftr entry in resumeData.experience
 */
export const proofCommand = 'npm run prove-it';

export const proofChecks: string[] = [
  '7+ years shipping',
  '3 production Expo apps',
  '850+ commits across them',
  '1,000+ Jest suites',
];

/** Last line of the run. Change it here (e.g. to a date you are free from). */
export const proofResult = 'ready to hire';

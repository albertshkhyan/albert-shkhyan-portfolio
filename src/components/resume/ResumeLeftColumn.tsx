import { motion, useReducedMotion } from 'framer-motion';
import { resumeData } from '../../data/resumeData';
import { DatedEntry } from './DatedEntry';
import { Divider } from './Divider';
import { SectionHeader } from './SectionHeader';
import { SummarySection } from './SummarySection';
import {
  COLUMN_ENTRANCE_DELAY,
  COLUMN_OFFSET_X,
  RESUME_SPRING,
} from './resumeAnimations';

const slideInFromLeft = {
  hidden: { opacity: 0, x: -COLUMN_OFFSET_X },
  visible: {
    opacity: 1,
    x: 0,
    transition: { ...RESUME_SPRING, delay: COLUMN_ENTRANCE_DELAY },
  },
};

const reducedMotionVariants = {
  hidden: { opacity: 1, x: 0 },
  visible: { opacity: 1, x: 0 },
};

export function ResumeLeftColumn() {
  const { experience } = resumeData;
  const shouldReduceMotion = useReducedMotion();
  const variants = shouldReduceMotion ? reducedMotionVariants : slideInFromLeft;

  return (
    <motion.div
      className="flex flex-col gap-spacing-section"
      initial="hidden"
      animate="visible"
      variants={variants}
    >
      <SummarySection />

      <section className="pb-6">
        <SectionHeader title="Professional Experience" />
        {experience.map((entry, i) => (
          <div key={i}>
            {i > 0 && <Divider />}
            <DatedEntry entry={entry} />
          </div>
        ))}
      </section>
    </motion.div>
  );
}

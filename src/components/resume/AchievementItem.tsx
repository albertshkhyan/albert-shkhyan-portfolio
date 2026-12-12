import type { AchievementData } from '../../types/resume';
import { IconLayers, IconRealtime, IconSmartphone } from './Icons';

const iconMap = {
  mobile: IconSmartphone,
  realtime: IconRealtime,
  architecture: IconLayers,
} as const;

type AchievementItemProps = {
  achievement: AchievementData;
};

export function AchievementItem({ achievement }: AchievementItemProps) {
  const Icon = iconMap[achievement.icon];
  return (
    <div className="li-host flex gap-3 text-body">
      <Icon />
      <div>
        <p className="font-display font-bold text-heading">{achievement.title}</p>
        <p className="mt-0.5 text-body text-muted">{achievement.description}</p>
      </div>
    </div>
  );
}

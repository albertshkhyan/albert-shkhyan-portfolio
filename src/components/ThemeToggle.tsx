import { motion } from 'framer-motion';
import { MonitorIcon, MoonIcon, SunIcon } from './icons/LiveIcons';
import { useTheme, type ThemePreference } from '../contexts/themeContext';

const OPTIONS: { value: ThemePreference; icon: typeof SunIcon; label: string }[] = [
  { value: 'light', icon: SunIcon, label: 'Light' },
  { value: 'dark', icon: MoonIcon, label: 'Dark' },
  { value: 'system', icon: MonitorIcon, label: 'System' },
];

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();

  return (
    <div
      className="no-print flex items-center rounded-full bg-surface-subtle p-0.5 ring-1 ring-border dark:ring-border-strong"
      role="group"
      aria-label="Theme"
    >
      {OPTIONS.map(({ value, icon: Icon, label }) => (
        <motion.button
          key={value}
          type="button"
          onClick={() => setTheme(value)}
          aria-pressed={theme === value}
          aria-label={`Theme: ${label}`}
          title={label}
          className={`li-host relative flex min-h-8 min-w-8 items-center justify-center rounded-full transition-colors hover:text-body focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-surface ${
            theme === value ? 'text-primary' : 'text-muted'
          }`}
          whileTap={{ scale: 0.96 }}
        >
          {theme === value && (
            <motion.span
              layoutId="theme-toggle-indicator"
              className="absolute inset-0 rounded-full bg-surface shadow-sm ring-1 ring-border"
              transition={{ type: 'spring', stiffness: 400, damping: 30 }}
            />
          )}
          <span className="relative">
            <Icon size={16} />
          </span>
        </motion.button>
      ))}
    </div>
  );
}

import { Github, Linkedin } from 'lucide-react';
import {
  AppIcon,
  CalendarIcon,
  ExternalIcon,
  LayersIcon,
  MailIcon,
  PhoneIcon,
  PinIcon,
  PlayIcon,
  RealtimeIcon,
} from '../icons/LiveIcons';

/* Living icons (plotted on first view, act out on host hover: see icons/LiveIcons.tsx).
   LinkedIn and GitHub stay as their usual marks: brand logos are not redrawn or animated. */

const inline = { size: 16, className: 'text-primary' } as const;
const achievement = { size: 22, className: 'text-accent' } as const;
const socialProps = { className: 'shrink-0', size: 24, 'aria-hidden': true } as const;

export function IconCalendar() {
  return <CalendarIcon {...inline} />;
}

export function IconLocation() {
  return <PinIcon {...inline} />;
}

export function IconLinkedIn() {
  return <Linkedin {...socialProps} />;
}

export function IconGithub() {
  return <Github {...socialProps} />;
}

export function IconSmartphone() {
  return <AppIcon {...achievement} />;
}

export function IconRealtime() {
  return <RealtimeIcon {...achievement} />;
}

export function IconLayers() {
  return <LayersIcon {...achievement} />;
}

export function IconPhone() {
  return <PhoneIcon {...inline} />;
}

export function IconMail() {
  return <MailIcon {...inline} />;
}

export function IconExternalLink() {
  return <ExternalIcon size={14} />;
}

export function IconPlay() {
  return <PlayIcon size={14} />;
}

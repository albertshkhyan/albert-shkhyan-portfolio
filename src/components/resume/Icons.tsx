import {
  Calendar,
  ExternalLink,
  Github,
  Layers,
  Linkedin,
  MapPin,
  Mail,
  Phone,
  Play,
  Radio,
  Smartphone,
} from 'lucide-react';

const iconProps = { className: 'shrink-0 text-body', size: 16, 'aria-hidden': true } as const;
const socialProps = { className: 'shrink-0', size: 24, 'aria-hidden': true } as const;
const achievementProps = { className: 'shrink-0 text-primary', size: 20, 'aria-hidden': true } as const;

export function IconCalendar() {
  return <Calendar {...iconProps} />;
}

export function IconLocation() {
  return <MapPin {...iconProps} />;
}

export function IconLinkedIn() {
  return <Linkedin {...socialProps} />;
}

export function IconGithub() {
  return <Github {...socialProps} />;
}

export function IconSmartphone() {
  return <Smartphone {...achievementProps} />;
}

export function IconRealtime() {
  return <Radio {...achievementProps} />;
}

export function IconLayers() {
  return <Layers {...achievementProps} />;
}

export function IconPhone() {
  return <Phone {...iconProps} />;
}

export function IconMail() {
  return <Mail {...iconProps} />;
}

export function IconExternalLink() {
  return <ExternalLink {...iconProps} size={14} />;
}

export function IconPlay() {
  return <Play {...iconProps} size={14} />;
}

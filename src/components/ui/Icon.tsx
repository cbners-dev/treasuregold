import {
  BookOpen,
  Bus,
  Calculator,
  Check,
  Compass,
  Crown,
  FlaskConical,
  Globe2,
  GraduationCap,
  Heart,
  HeartHandshake,
  Laptop,
  Lightbulb,
  MapPin,
  Microscope,
  Music,
  Palette,
  Pencil,
  ShieldCheck,
  Smile,
  Sparkles,
  Star,
  Target,
  Trophy,
  Users,
  Utensils,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  book: BookOpen,
  bus: Bus,
  calculator: Calculator,
  check: Check,
  compass: Compass,
  crown: Crown,
  flask: FlaskConical,
  globe: Globe2,
  graduation: GraduationCap,
  heart: Heart,
  hands: HeartHandshake,
  laptop: Laptop,
  lightbulb: Lightbulb,
  map: MapPin,
  microscope: Microscope,
  music: Music,
  palette: Palette,
  pencil: Pencil,
  shield: ShieldCheck,
  smile: Smile,
  sparkles: Sparkles,
  star: Star,
  target: Target,
  trophy: Trophy,
  users: Users,
  utensils: Utensils,
};

export const ICON_NAMES = Object.keys(ICONS);

export function Icon({
  name,
  className = "h-5 w-5",
  strokeWidth = 1.8,
}: {
  name?: string | null;
  className?: string;
  strokeWidth?: number;
}) {
  const Component = (name && ICONS[name]) || Sparkles;
  return <Component className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
}

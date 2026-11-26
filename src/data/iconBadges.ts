/**
 * Icon badges — small Twitch-like icons shown next to nickname.
 * Built-in GTA VI set + custom badges added by owner in admin panel.
 * Custom badges are stored in localStorage (and can be synced later).
 */

export type IconBadge = {
  id: string;
  name: string;
  /** path to image/svg, or a data URL */
  icon: string;
  /** accent color for glow/border */
  color: string;
};

export const BUILTIN_ICON_BADGES: IconBadge[] = [
  { id: "icon-vice-star", name: "Vice Star", icon: "/badges/vice-star.svg", color: "#ffb067" },
  { id: "icon-palm-vice", name: "Palm Vice", icon: "/badges/palm-vice.svg", color: "#7CFF6B" },
  { id: "icon-flamingo", name: "Flamingo", icon: "/badges/flamingo.svg", color: "#ff5fa2" },
  { id: "icon-neon-car", name: "Neon Car", icon: "/badges/neon-car.svg", color: "#2ee6d6" },
  { id: "icon-sunset-city", name: "Sunset City", icon: "/badges/sunset-city.svg", color: "#ff8c4a" },
  { id: "icon-skull-vice", name: "Skull Vice", icon: "/badges/skull-vice.svg", color: "#c4b5fd" },
  { id: "icon-diamond-drip", name: "Diamond Drip", icon: "/badges/diamond-drip.svg", color: "#7dd3fc" },
  { id: "icon-cocktail", name: "Vice Cocktail", icon: "/badges/cocktail.svg", color: "#ff8c4a" },
  { id: "icon-helicopter", name: "Chopper", icon: "/badges/helicopter.svg", color: "#a78bfa" },
  { id: "icon-mask-vice", name: "Vice Mask", icon: "/badges/mask-vice.svg", color: "#ff2e93" },
];

const STORAGE_KEY = "telegup:icon-badges:v1";

function loadCustom(): IconBadge[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (b: any) =>
        b &&
        typeof b.id === "string" &&
        typeof b.name === "string" &&
        typeof b.icon === "string" &&
        typeof b.color === "string",
    );
  } catch {
    return [];
  }
}

let custom: IconBadge[] = loadCustom();
let snapshot: IconBadge[] = [];
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((fn) => fn());

function rebuild() {
  const ids = new Set<string>();
  const all: IconBadge[] = [];
  for (const b of [...BUILTIN_ICON_BADGES, ...custom]) {
    if (ids.has(b.id)) continue;
    ids.add(b.id);
    all.push(b);
  }
  snapshot = all;
}
rebuild();

export function getIconBadges(): IconBadge[] {
  return snapshot;
}

export function isBuiltinIconBadge(id: string): boolean {
  return BUILTIN_ICON_BADGES.some((b) => b.id === id);
}

export function getIconBadgeById(id: string): IconBadge | undefined {
  return getIconBadges().find((b) => b.id === id);
}

export function subscribeIconBadges(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function addIconBadge(badge: IconBadge): { error?: string } {
  const id = badge.id.trim();
  const name = badge.name.trim();
  const icon = badge.icon.trim();
  const color = badge.color.trim() || "#ff6a2b";
  if (!id || !name || !icon) return { error: "Заполни id, название и иконку" };
  if (BUILTIN_ICON_BADGES.some((b) => b.id === id) || custom.some((b) => b.id === id)) {
    return { error: "Бейдж с таким id уже есть" };
  }
  custom = [...custom, { id, name, icon, color }];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(custom));
  rebuild();
  emit();
  return {};
}

export function removeIconBadge(id: string): void {
  custom = custom.filter((b) => b.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(custom));
  rebuild();
  emit();
}

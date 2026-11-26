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
  { id: "icon-user-01", name: "Vice Badge 1", icon: "/badges/user-badge-01.png", color: "#ffb067" },
  { id: "icon-user-02", name: "Vice Badge 2", icon: "/badges/user-badge-02.png", color: "#ff5fa2" },
  { id: "icon-user-03", name: "Vice Badge 3", icon: "/badges/user-badge-03.png", color: "#7CFF6B" },
  { id: "icon-user-04", name: "Vice Badge 4", icon: "/badges/user-badge-04.png", color: "#2ee6d6" },
  { id: "icon-user-05", name: "Vice Badge 5", icon: "/badges/user-badge-05.png", color: "#ff8c4a" },
  { id: "icon-user-06", name: "Vice Badge 6", icon: "/badges/user-badge-06.png", color: "#c4b5fd" },
  { id: "icon-user-07", name: "Vice Badge 7", icon: "/badges/user-badge-07.png", color: "#7dd3fc" },
  { id: "icon-user-08", name: "Vice Badge 8", icon: "/badges/user-badge-08.png", color: "#ff6a2b" },
  { id: "icon-user-09", name: "Vice Badge 9", icon: "/badges/user-badge-09.png", color: "#a78bfa" },
  { id: "icon-user-10", name: "Vice Badge 10", icon: "/badges/user-badge-10.png", color: "#ff2e93" },
  { id: "icon-user-11", name: "Vice Badge 11", icon: "/badges/user-badge-11.png", color: "#ffd166" },
  { id: "icon-user-12", name: "Vice Badge 12", icon: "/badges/user-badge-12.png", color: "#3b9dff" },
  { id: "icon-user-13", name: "Vice Badge 13", icon: "/badges/user-badge-13.jpg", color: "#ff77b0" },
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

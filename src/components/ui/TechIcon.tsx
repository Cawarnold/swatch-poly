import type { TechId } from '../../types/game';

interface TechIconProps {
  techId: TechId;
  className?: string;
}

/**
 * Crisp geometric SVG icon for every technology in the 25-tech tree.
 */
export function TechIcon({ techId, className = 'h-4 w-4' }: TechIconProps) {
  switch (techId) {
    // Branch 1: Climbing
    case 'climbing':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M3 19L10.5 6L15 13.5L17.5 10L21 19H3Z" fill="#94a3b8" />
          <path d="M10.5 6L8 10.5L10.5 9.5L13 10.5L10.5 6Z" fill="#f8fafc" />
        </svg>
      );

    case 'mining':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M5 19L15 9" stroke="#b45309" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M10 6C13.5 6 16.5 8 18 11.5L15 12.5C14 10 12 8.8 9.5 8.5L10 6Z" fill="#cbd5e1" />
          <rect x="13" y="16" width="7" height="4" rx="1" fill="#fbbf24" />
        </svg>
      );

    case 'smithery':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M17.5 4.5L19.5 6.5L10 16L8 14L17.5 4.5Z" fill="#e2e8f0" />
          <path d="M6.5 12.5L11.5 17.5" stroke="#fbbf24" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M5 19L8.5 15.5" stroke="#92400e" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );

    case 'meditation':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="7" r="2.5" fill="#fcd34d" />
          <path d="M12 10.5C9.5 10.5 8 12.5 7 15H17C16 12.5 14.5 10.5 12 10.5Z" fill="#a78bfa" />
          <path d="M5 17.5C7 16 17 16 19 17.5C17.5 19.5 6.5 19.5 5 17.5Z" fill="#c4b5fd" />
        </svg>
      );

    case 'philosophy':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M3.5 12C5.5 8 8.5 6.5 12 6.5C15.5 6.5 18.5 8 20.5 12C18.5 16 15.5 17.5 12 17.5C8.5 17.5 5.5 16 3.5 12Z" stroke="#38bdf8" strokeWidth="2" />
          <circle cx="12" cy="12" r="3" fill="#7dd3fc" />
        </svg>
      );

    // Branch 2: Riding
    case 'riding':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          {/* Stylized mount & rider */}
          <rect x="6" y="12" width="11" height="5" rx="1.5" fill="#b45309" />
          <path d="M15 12L18 8.5L20 10L17.5 14H15V12Z" fill="#92400e" />
          <path d="M7.5 17V20M15.5 17V20" stroke="#78350f" strokeWidth="2" strokeLinecap="round" />
          <circle cx="11" cy="7" r="2" fill="#f5d0a9" />
          <rect x="9.2" y="9" width="3.6" height="3.5" rx="0.8" fill="#38bdf8" />
        </svg>
      );

    case 'roads':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M8 20L10.5 4H13.5L16 20H8Z" fill="#94a3b8" />
          <path d="M12 6V9M12 11.5V14.5M12 17V19" stroke="#f8fafc" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );

    case 'trade':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M4 10L6 5H18L20 10H4Z" fill="#ef4444" />
          <rect x="6" y="10" width="12" height="9" rx="1" fill="#e2e8f0" />
          <circle cx="12" cy="14.5" r="2.3" fill="#fbbf24" />
        </svg>
      );

    case 'free_spirit':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M4 18H20M6 18V11M12 18V11M18 18V11M4 11L12 5L20 11H4Z" stroke="#fde047" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      );

    case 'chivalry':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          {/* Knight helm with plume */}
          <path d="M9 5C12 3.5 16 4.5 17.5 7H11L9 5Z" fill="#f59e0b" />
          <path d="M7.5 10C7.5 7.8 9.5 6.5 12 6.5C14.5 6.5 16.5 7.8 16.5 10V17.5L12 19.5L7.5 17.5V10Z" fill="#cbd5e1" />
          <path d="M9.5 11.5H14.5M12 11.5V16" stroke="#1e293b" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );

    // Branch 3: Hunting
    case 'hunting':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          {/* Antlered forest animal */}
          <rect x="6" y="12.5" width="10" height="4.8" rx="1.5" fill="#b45309" />
          <circle cx="17" cy="11" r="2.3" fill="#92400e" />
          <path d="M7.5 17.3V20M14.5 17.3V20" stroke="#78350f" strokeWidth="2" strokeLinecap="round" />
          <path d="M16.5 9L15 5.5M16.5 7.5L18 6M18 9L20 6" stroke="#fef3c7" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );

    case 'archery':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M7 5C13 7 13 17 7 19" stroke="#d97706" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M7 5V19" stroke="#cbd5e1" strokeWidth="1" />
          <path d="M5 12H19M16 9.5L19 12L16 14.5" stroke="#f8fafc" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'spiritualism':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M12 19V11" stroke="#92400e" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M12 12C8 12 6 9.5 6 6.5C9 6.5 11.5 8 12 12Z" fill="#4ade80" />
          <path d="M12 11C16 11 18 8.5 18 5.5C15 5.5 12.5 7 12 11Z" fill="#22c55e" />
        </svg>
      );

    case 'forestry':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M12 4L6 13H10L7 17H17L14 13H18L12 4Z" fill="#22c55e" />
          <rect x="10.8" y="17" width="2.4" height="3.5" fill="#92400e" />
        </svg>
      );

    case 'mathematics':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          {/* Catapult */}
          <rect x="5" y="15" width="14" height="3" rx="1" fill="#b45309" />
          <circle cx="8" cy="18.5" r="2" fill="#78350f" />
          <circle cx="16" cy="18.5" r="2" fill="#78350f" />
          <path d="M12 15L7 7.5" stroke="#d97706" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="6.5" cy="7" r="2.2" fill="#94a3b8" />
        </svg>
      );

    // Branch 4: Organization
    case 'organization':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          {/* Fruit berries */}
          <path d="M12 6C14.5 5 16 6.5 16 8.5C13.5 9 12 8 12 6Z" fill="#4ade80" />
          <circle cx="9.5" cy="13.5" r="3.2" fill="#f43f5e" />
          <circle cx="14.8" cy="14" r="3" fill="#fb7185" />
          <circle cx="12" cy="10.2" r="2.6" fill="#e11d48" />
        </svg>
      );

    case 'farming':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M12 20V6" stroke="#ca8a04" strokeWidth="1.8" strokeLinecap="round" />
          <ellipse cx="9" cy="13.5" rx="2.4" ry="1.3" transform="rotate(-30 9 13.5)" fill="#facc15" />
          <ellipse cx="15" cy="13.5" rx="2.4" ry="1.3" transform="rotate(30 15 13.5)" fill="#facc15" />
          <ellipse cx="9" cy="9.5" rx="2.3" ry="1.3" transform="rotate(-30 9 9.5)" fill="#fde047" />
          <ellipse cx="15" cy="9.5" rx="2.3" ry="1.3" transform="rotate(30 15 9.5)" fill="#fde047" />
        </svg>
      );

    case 'construction':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          {/* Windmill */}
          <path d="M9 20L10.5 11H13.5L15 20H9Z" fill="#e2e8f0" />
          <path d="M6.5 5.5L17.5 16.5M17.5 5.5L6.5 16.5" stroke="#fef08a" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="12" cy="11" r="1.6" fill="#ef4444" />
        </svg>
      );

    case 'strategy':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M12 4L19 7V12.5C19 16.5 16 19 12 20.5C8 19 5 16.5 5 12.5V7L12 4Z" fill="#38bdf8" stroke="#e0f2fe" strokeWidth="1.5" />
        </svg>
      );

    case 'diplomacy':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          {/* Cloak hood & treaty seal */}
          <path d="M12 4.5C8 6 6 10 5.5 18.5H18.5C18 10 16 6 12 4.5Z" fill="#6366f1" />
          <ellipse cx="12" cy="11" rx="2.6" ry="3.2" fill="#1e1b4b" />
          <circle cx="11" cy="10.8" r="0.6" fill="#38bdf8" />
          <circle cx="13" cy="10.8" r="0.6" fill="#38bdf8" />
        </svg>
      );

    // Branch 5: Fishing
    case 'fishing':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M4 12C6.5 8 11.5 7.5 15.5 10.5L19.5 7.5V16.5L15.5 13.5C11.5 16.5 6.5 16 4 12Z" fill="#7dd3fc" />
          <circle cx="8" cy="11.2" r="1" fill="#0f172a" />
        </svg>
      );

    case 'sailing':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M12 4V15H6L12 4Z" fill="#f8fafc" />
          <path d="M13 6.5V15H17.5L13 6.5Z" fill="#38bdf8" />
          <path d="M5 16.5H19L17 19.5H7L5 16.5Z" fill="#b45309" />
        </svg>
      );

    case 'navigation':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          {/* Starfish / Bomber compass star */}
          <path d="M12 3.5L14.3 9.2L20.5 9.8L15.8 13.8L17.2 19.8L12 16.6L6.8 19.8L8.2 13.8L3.5 9.8L9.7 9.2L12 3.5Z" fill="#fb923c" />
        </svg>
      );

    case 'ramming':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M4 11H15L20 14L15 17H4V11Z" fill="#92400e" />
          <path d="M15 11L21 14L15 17V11Z" fill="#cbd5e1" />
        </svg>
      );

    case 'aquatism':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M3 13C5 10.5 7 10.5 9 13C11 15.5 13 15.5 15 13C17 10.5 19 10.5 21 13" stroke="#38bdf8" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M3 17.5C5 15 7 15 9 17.5C11 20 13 20 15 17.5C17 15 19 15 21 17.5" stroke="#7dd3fc" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
  }
}

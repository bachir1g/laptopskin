import type { ReactNode, SVGProps } from "react";

export type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function icon(paths: ReactNode) {
  return function Icon({ size = 20, ...props }: IconProps) {
    return (
      <svg
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
        {...props}
      >
        {paths}
      </svg>
    );
  };
}

export const Search = icon(<><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>);
export const Home = icon(<><path d="m3 11 9-7 9 7" /><path d="M5 10v10h14V10" /><path d="M10 20v-5h4v5" /></>);
export const Chat = icon(<path d="M4 5h16v11H9l-5 4V5Z" />);
export const User = icon(<><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6" /></>);
export const Heart = icon(<path d="M12 20.5 4.7 13a4.9 4.9 0 0 1 0-7 4.9 4.9 0 0 1 7 0l.3.3.3-.3a4.9 4.9 0 0 1 7 7Z" />);
export const Bag = icon(<><path d="M5 8h14l-1 12H6L5 8Z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></>);
export const Menu = icon(<><path d="M4 7h16" /><path d="M4 12h16" /><path d="M4 17h16" /></>);
export const X = icon(<><path d="m6 6 12 12" /><path d="m18 6-12 12" /></>);
export const ChevronDown = icon(<path d="m6 9 6 6 6-6" />);
export const ChevronRight = icon(<path d="m9 6 6 6-6 6" />);
export const ChevronLeft = icon(<path d="m15 6-6 6 6 6" />);
export const ArrowRight = icon(<><path d="M4 12h16" /><path d="m14 6 6 6-6 6" /></>);
export const ArrowLeft = icon(<><path d="M20 12H4" /><path d="m10 6-6 6 6 6" /></>);
export const Check = icon(<path d="m5 12 5 5L20 7" />);
export const Plus = icon(<><path d="M12 5v14" /><path d="M5 12h14" /></>);
export const Minus = icon(<path d="M5 12h14" />);
export const Trash = icon(<><path d="M4 7h16" /><path d="M9 7V5h6v2" /><path d="M6 7l1 13h10l1-13" /></>);
export const Upload = icon(<><path d="M12 16V4" /><path d="m7 9 5-5 5 5" /><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" /></>);
export const Undo = icon(<><path d="M9 14 4 9l5-5" /><path d="M4 9h11a5 5 0 0 1 0 10h-3" /></>);
export const Redo = icon(<><path d="m15 14 5-5-5-5" /><path d="M20 9H9a5 5 0 0 0 0 10h3" /></>);
export const Rotate = icon(<><path d="M20 12a8 8 0 1 1-2.3-5.6" /><path d="M20 4v4h-4" /></>);
export const Phone = icon(<path d="M5 4h4l2 5-2.5 1.5a12 12 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1Z" />);
export const Mail = icon(<><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></>);
export const MapPin = icon(<><path d="M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11Z" /><circle cx="12" cy="10" r="2.5" /></>);
export const Truck = icon(<><path d="M3 6h11v10H3z" /><path d="M14 9h4l3 3v4h-7" /><circle cx="7" cy="18" r="1.6" /><circle cx="17" cy="18" r="1.6" /></>);
export const Shield = icon(<path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6l-7-3Z" />);
export const Scissors = icon(<><circle cx="6" cy="6" r="2.5" /><circle cx="6" cy="18" r="2.5" /><path d="M8 8l12 12" /><path d="M8 16 20 4" /></>);
export const Star = icon(<path d="m12 3 2.7 5.7 6.3.8-4.6 4.3 1.2 6.2-5.6-3-5.6 3 1.2-6.2L3 9.5l6.3-.8L12 3Z" />);
export const Filter = icon(<><path d="M4 6h16" /><path d="M7 12h10" /><path d="M10 18h4" /></>);
export const Globe = icon(<><circle cx="12" cy="12" r="9" /><path d="M3 12h18" /><path d="M12 3a15 15 0 0 1 0 18a15 15 0 0 1 0-18" /></>);
export const Laptop = icon(<><rect x="4" y="5" width="16" height="11" rx="1.5" /><path d="M2 19h20l-2-3H4l-2 3Z" /></>);
export const Sparkles = icon(<><path d="m12 3 1.7 4.3L18 9l-4.3 1.7L12 15l-1.7-4.3L6 9l4.3-1.7L12 3Z" /><path d="M18.5 15.5 19.5 18l2.5 1-2.5 1-1 2.5-1-2.5L15 19l2.5-1 1-2.5Z" /></>);
export const Info = icon(<><circle cx="12" cy="12" r="9" /><path d="M12 11v6" /><circle cx="12" cy="7.5" r="0.4" fill="currentColor" /></>);
export const AlertTriangle = icon(<><path d="M12 4 2.8 20h18.4L12 4Z" /><path d="M12 10v4.5" /><circle cx="12" cy="17.2" r="0.4" fill="currentColor" /></>);
export const CreditCard = icon(<><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 10h18" /></>);
export const Copy = icon(<><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V5a1 1 0 0 1 1-1h10" /></>);
export const Download = icon(<><path d="M12 4v12" /><path d="m7 11 5 5 5-5" /><path d="M4 20h16" /></>);
export const Logout = icon(<><path d="M9 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h4" /><path d="m15 8 4 4-4 4" /><path d="M19 12H9" /></>);
export const Package = icon(<><path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z" /><path d="m4 7.5 8 4.5 8-4.5" /><path d="M12 12v9" /></>);
export const Clock = icon(<><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3.5 2" /></>);
export const Quote = icon(<><path d="M9 7H5v5h4v5H5" /><path d="M19 7h-4v5h4v5h-4" /></>);
export const Instagram = icon(<><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17" cy="7" r="0.5" fill="currentColor" /></>);
export const Facebook = icon(<path d="M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8a1 1 0 0 1 0-0Z" />);
export const Printer = icon(<><path d="M7 8V3h10v5" /><rect x="4" y="8" width="16" height="8" rx="1.5" /><path d="M7 13h10v8H7z" /></>);
export const Ruler = icon(<><rect x="2" y="8" width="20" height="8" rx="1" transform="rotate(-20 12 12)" /><path d="m7 13 1-2.7" /><path d="m11 12 1-2.7" /><path d="m15 11 1-2.7" /></>);
export const Layers = icon(<><path d="m12 3 9 5-9 5-9-5 9-5Z" /><path d="m3 13 9 5 9-5" /><path d="m3 17 9 5 9-5" /></>);
export const Type = icon(<><path d="M4 6V4h16v2" /><path d="M12 4v16" /><path d="M8 20h8" /></>);
export const ImageIcon = icon(<><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="10" r="2" /><path d="m21 16-5-5-9 9" /></>);
export const Pencil = icon(<><path d="m4 20 4-1 11-11-3-3L5 16l-1 4Z" /><path d="m13 7 3 3" /></>);
export const ExternalLink = icon(<><path d="M14 4h6v6" /><path d="m20 4-9 9" /><path d="M20 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h5" /></>);
export const Lock = icon(<><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>);
export const Eye = icon(<><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z" /><circle cx="12" cy="12" r="2.5" /></>);
export const EyeOff = icon(<><path d="M3 3l18 18" /><path d="M10.6 6.2A10 10 0 0 1 12 6c6.5 0 10 6 10 6a17 17 0 0 1-3 3.6" /><path d="M6.2 7.4A17 17 0 0 0 2 12s3.5 6 10 6a9.7 9.7 0 0 0 4.5-1.1" /></>);
export const Ban = icon(<><circle cx="12" cy="12" r="9" /><path d="m6 6 12 12" /></>);
export const CircleCheck = icon(<><circle cx="12" cy="12" r="9" /><path d="m8 12 3 3 5-6" /></>);
export const Wallet = icon(<><rect x="3" y="6" width="18" height="13" rx="2" /><path d="M3 9h18" /><circle cx="16.5" cy="14" r="1" fill="currentColor" /></>);
export const Wrench = icon(<path d="M14.5 6.5a4.5 4.5 0 0 0 6 6L13 20a2.8 2.8 0 0 1-4-4l7.5-7.5a4.5 4.5 0 0 0-2-2Z" />);

export function WhatsApp({ size = 20, ...props }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true" focusable="false" {...props}>
      <path d="M12.04 2C6.6 2 2.2 6.4 2.2 11.84c0 1.74.46 3.44 1.32 4.94L2.1 22l5.36-1.4a9.8 9.8 0 0 0 4.58 1.16h.01c5.43 0 9.84-4.4 9.84-9.84 0-2.63-1.02-5.1-2.88-6.96A9.78 9.78 0 0 0 12.04 2Zm0 17.94a8.1 8.1 0 0 1-4.14-1.13l-.3-.18-3.07.8.82-3-.2-.3a8.06 8.06 0 0 1-1.24-4.29 8.12 8.12 0 0 1 8.13-8.12c2.17 0 4.21.85 5.74 2.38a8.07 8.07 0 0 1 2.38 5.75 8.13 8.13 0 0 1-8.12 8.09Zm4.46-6.07c-.24-.12-1.44-.71-1.66-.79-.22-.08-.39-.12-.55.12-.16.24-.63.79-.77.95-.14.16-.28.18-.52.06-.24-.12-1.03-.38-1.96-1.21-.72-.64-1.21-1.44-1.35-1.68-.14-.24-.02-.37.1-.49.11-.11.24-.28.36-.42.12-.14.16-.24.24-.4.08-.16.04-.3-.02-.42-.06-.12-.55-1.32-.75-1.81-.2-.47-.4-.4-.55-.41h-.47c-.16 0-.42.06-.64.3-.22.24-.84.82-.84 2s.86 2.32.98 2.48c.12.16 1.69 2.58 4.1 3.62.57.25 1.02.4 1.37.51.58.18 1.1.16 1.52.1.46-.07 1.44-.59 1.64-1.16.2-.57.2-1.06.14-1.16-.06-.1-.22-.16-.46-.28Z" />
    </svg>
  );
}

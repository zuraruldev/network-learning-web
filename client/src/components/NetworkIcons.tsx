import type { AvatarMotif } from '../lib/api';

interface IconProps {
  size?: number;
  className?: string;
}

export function ZuraNetLogo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <rect x="2" y="2" width="24" height="24" rx="6" stroke="currentColor" strokeWidth="1.8" />
      <line x1="8" y1="19" x2="14" y2="9" stroke="var(--accent)" strokeWidth="2" />
      <line x1="14" y1="9" x2="20" y2="19" stroke="var(--accent)" strokeWidth="2" />
      <line x1="8" y1="19" x2="20" y2="19" stroke="currentColor" strokeWidth="1.5" strokeDasharray="2 2" />
      <circle cx="14" cy="9" r="2.7" fill="var(--accent)" />
      <circle cx="8" cy="19" r="2.3" fill="currentColor" />
      <circle cx="20" cy="19" r="2.3" fill="currentColor" />
    </svg>
  );
}

export function RouterIcon({ size = 22, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
      <path d="M12 6.5V17.5M6.5 12H17.5" stroke="var(--accent)" strokeWidth="1.7" />
      <path d="M10 8.5L12 6.5L14 8.5M14 15.5L12 17.5L10 15.5" stroke="var(--accent)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function SwitchL2Icon({ size = 22, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="3" y="6" width="18" height="12" rx="2.5" stroke="currentColor" strokeWidth="1.8" />
      <path d="M7 10H16M14 8L16.5 10L14 12M17 14H8M10 12L7.5 14L10 16" stroke="var(--accent)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function SwitchL3Icon({ size = 22, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="3" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="4.5" stroke="var(--accent)" strokeWidth="1.7" />
      <path d="M12 4.5V7.5M12 16.5V19.5M4.5 12H7.5M16.5 12H19.5" stroke="var(--accent-secondary)" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function WlcIcon({ size = 22, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="4" y="13" width="16" height="7" rx="2" stroke="currentColor" strokeWidth="1.8" />
      <path d="M8 10.5C9.2 9.3 10.5 8.8 12 8.8C13.5 8.8 14.8 9.3 16 10.5" stroke="var(--accent)" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M5.5 8C7.4 6.1 9.6 5.2 12 5.2C14.4 5.2 16.6 6.1 18.5 8" stroke="var(--accent)" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="8" cy="16.5" r="1.2" fill="var(--accent)" />
      <circle cx="12" cy="16.5" r="1.2" fill="var(--accent-secondary)" />
    </svg>
  );
}

export function ServerIcon({ size = 22, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="4" y="3.5" width="16" height="7" rx="2" stroke="currentColor" strokeWidth="1.8" />
      <rect x="4" y="13.5" width="16" height="7" rx="2" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="8" cy="7" r="1.2" fill="var(--accent)" />
      <circle cx="8" cy="17" r="1.2" fill="var(--accent)" />
      <line x1="12" y1="7" x2="17" y2="7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <line x1="12" y1="17" x2="17" y2="17" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function PcIcon({ size = 22, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="3" y="4" width="18" height="12" rx="2" stroke="currentColor" strokeWidth="1.8" />
      <line x1="8" y1="20" x2="16" y2="20" stroke="var(--accent)" strokeWidth="1.8" strokeLinecap="round" />
      <line x1="12" y1="16" x2="12" y2="20" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

export function PacketIcon({ size = 22, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="3" y="6" width="18" height="12" rx="2" stroke="currentColor" strokeWidth="1.8" />
      <line x1="8.5" y1="6" x2="8.5" y2="18" stroke="var(--accent-secondary)" strokeWidth="1.6" />
      <line x1="14.5" y1="6" x2="14.5" y2="18" stroke="var(--accent)" strokeWidth="1.6" />
    </svg>
  );
}

export function ShieldAclIcon({ size = 22, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M12 3L19 6V11.8C19 16.2 16 19.6 12 21C8 19.6 5 16.2 5 11.8V6L12 3Z" stroke="currentColor" strokeWidth="1.8" />
      <path d="M9 12L11 14L15.5 9.5" stroke="var(--accent)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function VpnTunnelIcon({ size = 22, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="3" y="8" width="18" height="8" rx="4" stroke="var(--accent)" strokeWidth="1.8" />
      <line x1="8" y1="12" x2="16" y2="12" stroke="currentColor" strokeWidth="1.7" strokeDasharray="2 2" />
      <circle cx="7" cy="12" r="1.5" fill="currentColor" />
      <circle cx="17" cy="12" r="1.5" fill="currentColor" />
    </svg>
  );
}

export function CliPromptIcon({ size = 22, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="3" y="4" width="18" height="16" rx="2.5" stroke="currentColor" strokeWidth="1.8" />
      <path d="M7.5 9.5L10.5 12L7.5 14.5" stroke="var(--accent)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="12.5" y1="14.5" x2="16.5" y2="14.5" stroke="var(--accent-secondary)" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function SubnetGridIcon({ size = 22, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="2.5" stroke="currentColor" strokeWidth="1.8" />
      <line x1="12" y1="3" x2="12" y2="21" stroke="var(--accent)" strokeWidth="1.6" />
      <line x1="12" y1="12" x2="21" y2="12" stroke="var(--accent-secondary)" strokeWidth="1.6" />
      <line x1="16.5" y1="12" x2="16.5" y2="21" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export function TroubleshootIcon({ size = 22, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="10.5" cy="10.5" r="6.5" stroke="currentColor" strokeWidth="1.8" />
      <line x1="15.3" y1="15.3" x2="20" y2="20" stroke="var(--accent-secondary)" strokeWidth="2" strokeLinecap="round" />
      <path d="M8.5 10.5H12.5M10.5 8.5V12.5" stroke="var(--accent)" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function NetworkAvatar({
  motif,
  name,
  size = 52,
}: {
  motif: AvatarMotif;
  name: string;
  size?: number;
}) {
  const initial = (name.trim()[0] || 'Z').toUpperCase();
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: 10,
        background: 'var(--bg-recessed)',
        border: '1.5px solid var(--accent)',
        display: 'grid',
        placeItems: 'center',
        position: 'relative',
        flexShrink: 0,
      }}
      aria-label={`Avatar ${name}`}
    >
      {motif === 'router' && <RouterIcon size={Math.round(size * 0.54)} />}
      {motif === 'switch' && <SwitchL3Icon size={Math.round(size * 0.54)} />}
      {motif === 'packet' && <PacketIcon size={Math.round(size * 0.54)} />}
      {motif === 'shield' && <ShieldAclIcon size={Math.round(size * 0.54)} />}
      <span
        style={{
          position: 'absolute',
          bottom: -5,
          right: -5,
          minWidth: 20,
          height: 20,
          paddingInline: 4,
          borderRadius: 4,
          background: 'var(--accent)',
          color: 'var(--accent-ink)',
          fontFamily: 'var(--font-mono)',
          fontSize: 11,
          fontWeight: 700,
          display: 'grid',
          placeItems: 'center',
        }}
      >
        {initial}
      </span>
    </div>
  );
}

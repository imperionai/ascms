import { cn } from '@/frontend/utils/cn';

type Gender = 'MALE' | 'FEMALE';

interface AvatarProps {
  gender?: Gender;
  name?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const sizeClasses = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-12 w-12 text-base',
  xl: 'h-16 w-16 text-lg',
};

const genderColors = {
  MALE: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-200',
  FEMALE: 'bg-pink-100 text-pink-700 dark:bg-pink-900 dark:text-pink-200',
  default: 'bg-muted text-muted-foreground',
};

/**
 * Displays initials from the user's name with a gender-coded background.
 * No photo uploads per FINAL_REQUIREMENTS v1.0.
 */
export function Avatar({ gender, name, size = 'md', className }: AvatarProps) {
  const initials = getInitials(name);
  const colorClass = gender ? genderColors[gender] : genderColors.default;

  return (
    <div
      className={cn(
        'flex shrink-0 items-center justify-center rounded-full font-medium',
        sizeClasses[size],
        colorClass,
        className,
      )}
      aria-label={name ? `Avatar for ${name}` : 'User avatar'}
    >
      {initials}
    </div>
  );
}

function getInitials(name?: string): string {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}

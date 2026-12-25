/**
 * Minimal geometric SaaS brand mark for ChatFlow AI.
 */
interface LogoProps {
  className?: string;
}

export function Logo({ className = 'h-7 w-7' }: LogoProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="32" height="32" rx="8" fill="#0F172A" />
      <path
        d="M9 11.75C9 10.2312 10.2312 9 11.75 9H20.25C21.7688 9 23 10.2312 23 11.75V16.75C23 18.2688 21.7688 19.5 20.25 19.5H14.5L10.35 22.65C9.78 23.08 9 22.68 9 21.97V11.75Z"
        fill="#FFFFFF"
        fillOpacity="0.12"
        stroke="#FFFFFF"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M12.75 13.25H19.25"
        stroke="#FFFFFF"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <path
        d="M12.75 16.25H16.5"
        stroke="#60A5FA"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

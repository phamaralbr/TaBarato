interface BrandLogoProps {
  size?: number;
  className?: string;
}

/**
 * Official TáBarato titlebar brand mark: clean emerald outline
 * tilted retail price tag with punch-hole and centered checkmark.
 */
export function BrandLogo({ size = 28, className = "" }: BrandLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M17.3 4.2L25.4 5.1C26.2 5.2 26.8 5.8 26.9 6.6L27.8 14.7C27.9 15.5 27.6 16.3 27 16.9L16.1 27.8C15.1 28.8 13.5 28.8 12.5 27.8L4.2 19.5C3.2 18.5 3.2 16.9 4.2 15.9L15.1 5C15.7 4.4 16.5 4.1 17.3 4.2Z"
        stroke="#059669"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle
        cx="22.1"
        cy="9.9"
        r="1.75"
        stroke="#059669"
        strokeWidth="1.9"
      />
      <path
        d="M10.4 17.2L13.4 20.2L19.6 14"
        stroke="#059669"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

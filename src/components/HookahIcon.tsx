export default function HookahIcon({
  size = 20,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M9.5 3h5l-1 3.5h-3z" fill="currentColor" />
      <path d="M7.5 7.5h9" />
      <path d="M12 6.5v6.5" />
      <path d="M9.5 13l-2.8 6.3A1.2 1.2 0 0 0 7.8 21h8.4a1.2 1.2 0 0 0 1.1-1.7L14.5 13z" />
      <path d="M9.5 14.5C6 15.2 4.5 18 6.2 20" />
    </svg>
  );
}

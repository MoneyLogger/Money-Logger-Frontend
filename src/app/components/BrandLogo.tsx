/** The Money Logger shield icon (same artwork as the backend's static/favicon). */
export function BrandLogo({ className = 'w-10 h-10', large = false }: { className?: string; large?: boolean }) {
  return (
    <img
      src={large ? '/favicon-512x512.png' : '/favicon-192x192.png'}
      alt="Money Logger"
      className={`${className} shrink-0 object-contain select-none`}
      draggable={false}
    />
  );
}

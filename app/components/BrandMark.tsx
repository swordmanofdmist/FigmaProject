export default function BrandMark({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 38 38" aria-hidden="true">
      <path d="M19 2.8 33 10.9v16.2L19 35.2 5 27.1V10.9L19 2.8Z" fill="none" stroke="currentColor" strokeWidth="3" />
      <path d="m12.4 14.1 6.6-3.8 6.6 3.8v7.7L19 25.6l-6.6-3.8v-7.7Z" fill="none" stroke="currentColor" strokeWidth="3" />
      <path d="M19 25.6v5.1m-6.6-16.6 6.6 4 6.6-4" fill="none" stroke="currentColor" strokeWidth="3" />
    </svg>
  );
}

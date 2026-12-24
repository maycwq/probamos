// The lettering is a vector asset, not a type style (06 · guidelines).
export function Wordmark({ tone = 'ink', className }: { tone?: 'ink' | 'cream'; className?: string }) {
  return (
    <img
      src={`/art/brand/wordmark-${tone}.svg`}
      width={1432}
      height={364}
      alt="¿probamos?"
      className={className}
    />
  );
}

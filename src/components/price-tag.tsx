/** Metka buja się przy każdej zmianie ceny (nowy key = nowa animacja). */
export function PriceTag({ children, className = "" }: { children: string; className?: string }) {
  return (
    <span key={children} className={`tag-swing inline-block ${className}`}>
      <span className="price-tag">{children}</span>
    </span>
  );
}

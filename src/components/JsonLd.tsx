/** schema.org nodes as one JSON-LD graph. `<` is escaped so text inside can never close the script tag. */
export function JsonLd({ nodes }: { nodes: Record<string, unknown>[] }) {
  const json = JSON.stringify({ "@context": "https://schema.org", "@graph": nodes }).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}

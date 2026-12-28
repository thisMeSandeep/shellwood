/** Shows text with `code` parts. Everything is rendered as text, never as HTML. */
export function RichText({ text, name }: { text: string; name?: string }) {
  const parts = (name ? text.replace("{name}", name) : text).split("`");
  return <>{parts.map((part, i) => (i % 2 ? <code key={i}>{part}</code> : part))}</>;
}

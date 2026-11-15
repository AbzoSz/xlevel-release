/**
 * Technical text (specs, units, model numbers) inside right-to-left pages. Without isolation the bidi algorithm
 * reorders mixed runs: "6 / 12" shows as "12 / 6" and "4.6 GHz" as "GHz 4.6". Text with no Arabic is isolated whole as
 * left to right; mixed text keeps its Arabic words and isolates each Latin/number run. In English it changes nothing.
 */
const ARABIC = /[؀-ۿ]/;
const RUN = /[0-9A-Za-z][0-9A-Za-z.,:/+×%°\-–()\s]*[0-9A-Za-z%°)]|[0-9A-Za-z]/g;

export function Bidi({ children, className }: { children: string; className?: string }) {
  if (!ARABIC.test(children)) {
    return (
      <bdi dir="ltr" className={className}>
        {children}
      </bdi>
    );
  }
  const parts: React.ReactNode[] = [];
  let last = 0;
  for (const m of children.matchAll(RUN)) {
    if (m.index > last) parts.push(children.slice(last, m.index));
    parts.push(
      <bdi key={m.index} dir="ltr">
        {m[0]}
      </bdi>
    );
    last = m.index + m[0].length;
  }
  if (last < children.length) parts.push(children.slice(last));
  return <span className={className}>{parts}</span>;
}

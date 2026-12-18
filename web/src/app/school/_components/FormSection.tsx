/**
 * One titled block of a long form inside a `.card` — "The institution",
 * "Where", "Contact". Consecutive sections are divided by a hairline.
 */
export default function FormSection({
  title, sub, children,
}: {
  title: string;
  sub?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-4 border-t border-line-2 p-5 first:border-t-0 sm:px-7 sm:py-6">
      <div>
        <h2 className="font-display text-[19px] font-semibold leading-tight text-ink-1">{title}</h2>
        {sub ? <p className="mt-1.5 text-[13.5px] leading-normal text-ink-3">{sub}</p> : null}
      </div>
      <div className="grid gap-4">{children}</div>
    </div>
  );
}

import { cn } from "@/lib/cn";

/**
 * The monogram: the brand's first letter in italic Fraunces, with the accent
 * dot. `light` is the white tile used on the navy sidebar and auth panel;
 * the default is the navy tile used on paper.
 */
export default function BrandMark({
  brand = "Jeewan Sir", light = false, size = "md", className,
}: {
  brand?: string;
  light?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const box = size === "sm" ? "h-8 w-8 rounded-[10px] text-lg" : size === "lg" ? "h-12 w-12 rounded-[14px] text-[1.65rem]" : "h-10 w-10 rounded-xl text-[1.4rem]";
  const dot = size === "sm" ? "right-[6px] bottom-[6px] h-[5px] w-[5px]" : size === "lg" ? "right-[9px] bottom-[10px] h-[7px] w-[7px]" : "right-[7px] bottom-[8px] h-1.5 w-1.5";
  return (
    <span
      aria-hidden
      className={cn(
        "relative grid shrink-0 place-items-center pr-0.5 font-display font-semibold italic leading-none",
        box,
        light ? "bg-white text-deep" : "bg-deep text-white",
        className,
      )}
    >
      {brand.slice(0, 1)}
      <span className={cn("absolute rounded-full bg-accent", dot)} />
    </span>
  );
}

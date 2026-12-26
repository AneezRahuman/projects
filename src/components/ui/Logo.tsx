import Link from "next/link";
import { cn } from "@/lib/utils";

interface LogoProps {
  href?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function Logo({ href = "/", size = "md", className }: LogoProps) {
  const iconSize = size === "sm" ? "h-7 w-7" : size === "lg" ? "h-10 w-10" : "h-8 w-8";
  const textSize = size === "sm" ? "text-base" : size === "lg" ? "text-xl" : "text-lg";

  const content = (
    <span className={cn("inline-flex items-center gap-2.5 group select-none", className)}>
      <span
        className={cn(
          "relative flex items-center justify-center rounded-xl bg-[#0F6B5B] text-white shadow-sm transition-transform duration-200 group-hover:scale-105",
          iconSize
        )}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className="h-[60%] w-[60%]"
          aria-hidden="true"
        >
          <path
            d="M4 17L10 11L13.5 14.5L20 7"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M15 7H20V12"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span
        className={cn(
          "font-display font-bold tracking-[-0.03em] text-[#141619]",
          textSize
        )}
      >
        Careerly
      </span>
    </span>
  );

  if (!href) return content;
  return <Link href={href}>{content}</Link>;
}

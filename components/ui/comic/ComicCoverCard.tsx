import Image from "next/image";
import Link from "next/link";
import { display } from "./fonts";
import { ComicBadge } from "./ComicBadge";
import { StarRating } from "./StarRating";
import { cn } from "./utils";

type Props = {
  title: string;
  subtitle?: string;
  imageSrc: string;
  href?: string;
  rating?: number;
  tags?: string[];
  /** Set when the card sits on a light (paper) background. */
  onLight?: boolean;
  className?: string;
};

/**
 * Comic cover with title, publisher/creator, rating and tags.
 * If imageSrc is remote, add its host to `images.remotePatterns` in next.config.
 */
export function ComicCoverCard({
  title,
  subtitle,
  imageSrc,
  href,
  rating,
  tags,
  onLight = false,
  className,
}: Props) {
  const card = (
    <article className={cn("group w-full", className)}>
      <div
        className={cn(
          "relative aspect-[2/3] border-[3px] transition-transform motion-reduce:transition-none",
          "group-hover:-translate-y-1 group-hover:-rotate-1",
          onLight
            ? "border-black bg-black shadow-[6px_6px_0_0_#000]"
            : "border-zinc-100 bg-zinc-100 shadow-[6px_6px_0_0_#ea580c]"
        )}
      >
        <Image
          src={imageSrc}
          alt={`${title} cover`}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 200px"
          className="object-cover"
        />
      </div>
      <div className="mt-4">
        <h3
          className={cn(
            display.className,
            "text-2xl tracking-wide leading-tight",
            onLight ? "text-black" : "text-zinc-100"
          )}
        >
          {title}
        </h3>
        {subtitle && (
          <p className={cn("text-base font-medium", onLight ? "text-zinc-700" : "text-zinc-400")}>
            {subtitle}
          </p>
        )}
        {typeof rating === "number" && <StarRating value={rating} size={18} className="mt-1" />}
        {tags && tags.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {tags.map((t) => (
              <ComicBadge key={t}>{t}</ComicBadge>
            ))}
          </div>
        )}
      </div>
    </article>
  );

  return href ? (
    <Link href={href} className="block focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-yellow-300">
      {card}
    </Link>
  ) : (
    card
  );
}

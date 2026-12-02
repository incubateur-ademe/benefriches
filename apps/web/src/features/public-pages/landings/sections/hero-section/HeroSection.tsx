import type { ReactNode } from "react";

import type { ClassValue } from "@/shared/views/clsx";
import classNames from "@/shared/views/clsx";

type Props = {
  title: string;
  children: ReactNode;
  className?: ClassValue;
};

export default function HeroSection({ title, children, className }: Props) {
  return (
    <section className={classNames(className)}>
      <link
        rel="preload"
        fetchPriority="high"
        as="image"
        type="image/webp"
        href="/img/homepage-hero.webp"
      />

      <div
        className={classNames(
          "flex",
          "lg:items-center",
          "min-h-[60vh] md:min-h-[70vh]",
          "fr-container",
          "h-full",
          "bg-[url('/img/homepage-hero.webp')]",
          "bg-size-[50%] lg:bg-size-[602px] ",
          "bg-position-[right_125%] sm:bg-right",
          "bg-no-repeat",
        )}
      >
        <div className="flex flex-col sm:w-1/2 mr-auto ml-0 text-white py-10">
          <h1 className="text-[40px] md:text-5xl leading-tight font-bold text-white mb-6">
            {title}
          </h1>
          {children}
        </div>
      </div>
    </section>
  );
}

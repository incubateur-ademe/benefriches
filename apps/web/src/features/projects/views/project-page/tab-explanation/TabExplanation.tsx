import type { ReactNode } from "react";

import type { ClassValue } from "@/shared/views/clsx";
import classNames from "@/shared/views/clsx";

export default (p: {
  imgSrc: string;
  children: ReactNode;
  title: string;
  className?: ClassValue;
}) => (
  <div
    className={classNames(
      "bg-background-ultralight rounded-lg",
      "flex flex-col md:flex-row gap-10 justify-between items-center p-6",
      p.className,
    )}
  >
    <img src={p.imgSrc} aria-hidden="true" alt="" className="w-48" />
    <div className="flex justify-center flex-col items-start">
      <h4 className="text-xl">{p.title}</h4>
      {p.children}
    </div>
  </div>
);

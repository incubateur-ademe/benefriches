import type { ElementType, ReactNode } from "react";

import classNames from "../../clsx";
import { textOf } from "./textOf";

const slugify = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

export default (Tag: ElementType, className: string) =>
  ({ children }: { children?: ReactNode }) => (
    <Tag id={slugify(textOf(children))} className={classNames(className)}>
      {children}
    </Tag>
  );

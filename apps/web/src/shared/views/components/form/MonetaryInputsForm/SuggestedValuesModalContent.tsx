import type { MDXComponents } from "mdx/types";
import { Suspense, useEffect, useRef, useState, type LazyExoticComponent } from "react";

import heading from "../../MdxComponents/Heading";
import LoadingSpinner from "../../Spinner/LoadingSpinner";

export type SuggestedValuesModalContentProps = {
  contents: LazyExoticComponent<SuggestedValuesModalComponentType>[];
};
export type SuggestedValuesModalComponentType = React.ComponentType<{ components?: MDXComponents }>;

const dialogComponents = {
  ProjectFeature: ({ label }: { label: string }) => <p className="font-semibold">{label}</p>,
  SiteFeature: ({ label }: { label: string }) => <p className="font-semibold">{label}</p>,
  h1: heading("h3", "text-xl pt-4"),
  h2: heading("h4", "text-lg mb-3"),
  h3: heading("h5", "text-base mb-4"),
  h4: heading("h6", "text-base mb-4"),
  h5: heading("span", "text-base"),
};

type ContentItem = { label: string; anchor: string };

const useTableOfContents = (containerRef: React.RefObject<HTMLElement | null>) => {
  const [items, setItems] = useState<ContentItem[]>([]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scan = () => {
      const next = Array.from(container.querySelectorAll<HTMLHeadingElement>("h3[id]")).map(
        (heading) => ({
          label: heading.textContent?.trim() ?? "",
          anchor: heading.id,
        }),
      );

      setItems((prev) =>
        prev.length === next.length &&
        prev.every((p, i) => p.anchor === next[i]?.anchor && p.label === next[i].label)
          ? prev
          : next,
      );
    };

    scan();

    const observer = new MutationObserver(scan);
    observer.observe(container, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
    };
  }, [containerRef]);

  return items;
};

export default ({ contents }: SuggestedValuesModalContentProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const items = useTableOfContents(containerRef);

  return (
    <>
      {items.length > 1 && (
        <nav aria-label="Sommaire">
          <ul>
            {items.map(({ label, anchor }) => (
              <li key={anchor}>
                <a className="fr-btn fr-btn--sm fr-btn--tertiary-no-outline" href={`#${anchor}`}>
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}

      <div ref={containerRef}>
        <Suspense fallback={<LoadingSpinner />}>
          {contents.map((Component, index) => (
            <Component key={index} components={dialogComponents} />
          ))}
        </Suspense>
      </div>
    </>
  );
};

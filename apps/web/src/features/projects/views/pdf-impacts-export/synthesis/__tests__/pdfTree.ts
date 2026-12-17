import { Document, Image, Link, Page, Path, Rect, Text } from "@react-pdf/renderer";
import { renderHook } from "@testing-library/react";
import { isValidElement, type ReactElement, type ReactNode } from "react";

// Reads a react-pdf document as its reader would: the texts printed on each page. Our components
// are resolved down to react-pdf primitives without rendering a PDF (no font, no canvas).

type AnyProps = Record<string, unknown> & { children?: ReactNode };
type PdfElement = ReactElement<AnyProps>;

const NO_BREAK_SPACE = String.fromCharCode(160);

// Depth-first list of the primitive elements (Document, Page, View, Text…) under a node.
const collectPrimitives = (node: ReactNode): PdfElement[] => {
  if (Array.isArray(node)) return node.flatMap(collectPrimitives);
  if (!isValidElement(node)) return [];

  const element = node as PdfElement;
  if (typeof element.type === "function") {
    // the components under the document use no hook, so they can be called as plain functions
    const Component = element.type as (props: AnyProps) => ReactNode;
    return collectPrimitives(Component(element.props));
  }
  const descendants = collectPrimitives(element.props.children);
  // fragments are not primitives
  return typeof element.type === "string" ? [element, ...descendants] : descendants;
};

const getTextContent = (node: ReactNode): string => {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(getTextContent).join("");
  if (!isValidElement(node)) return "";

  const element = node as PdfElement;
  if (typeof element.type === "function") {
    const Component = element.type as (props: AnyProps) => ReactNode;
    return getTextContent(Component(element.props));
  }
  return getTextContent(element.props.children);
};

// The document component reads the export date once, in a state hook: it is resolved inside a
// React render. The components under it use no hook.
const resolveDocument = (document: ReactElement): ReactNode => {
  const Component = document.type as (props: AnyProps) => ReactNode;
  return renderHook(() => Component(document.props as AnyProps)).result.current;
};

// figures and French punctuation are kept on one line with no-break spaces: read them as plain
// spaces
const readText = (element: PdfElement): string =>
  getTextContent(element).replaceAll(NO_BREAK_SPACE, " ");

const getTexts = (node: ReactNode): string[] =>
  collectPrimitives(node)
    .filter((element) => element.type === Text)
    .map(readText);

// For a chart or a block that uses no hook: its texts, in reading order.
export const getPdfBlockTexts = (block: ReactNode): string[] => getTexts(block);

// For a chart or a block that uses no hook: the colour of each filled shape (bar, axis, column),
// in drawing order.
export const getPdfBlockFills = (block: ReactNode): unknown[] =>
  collectPrimitives(block)
    .map(
      (element) =>
        (element.props.style as { backgroundColor?: unknown } | undefined)?.backgroundColor,
    )
    .filter((backgroundColor) => backgroundColor !== undefined);

// The colour of every text of the document that reads exactly `text`.
export const getPdfTextColors = (document: ReactElement, text: string): unknown[] =>
  collectPrimitives(resolveDocument(document))
    .filter((element) => element.type === Text && readText(element) === text)
    .map((element) => (element.props.style as { color?: unknown } | undefined)?.color);

// The texts of each page of the document, in reading order.
export const getPdfPagesTexts = (document: ReactElement): string[][] =>
  collectPrimitives(resolveDocument(document))
    .filter((element) => element.type === Page)
    .map((page) => getTexts(page));

// Every text of the document, all pages together.
export const getPdfTexts = (document: ReactElement): string[] => getPdfPagesTexts(document).flat();

type StyleWithBackground = { backgroundColor?: unknown } | undefined;

// Each primitive under a node with its primitive ancestors, nearest last.
const collectWithAncestors = (
  node: ReactNode,
  ancestors: PdfElement[] = [],
): { element: PdfElement; ancestors: PdfElement[] }[] => {
  if (Array.isArray(node)) return node.flatMap((child) => collectWithAncestors(child, ancestors));
  if (!isValidElement(node)) return [];

  const element = node as PdfElement;
  if (typeof element.type === "function") {
    const Component = element.type as (props: AnyProps) => ReactNode;
    return collectWithAncestors(Component(element.props), ancestors);
  }
  if (typeof element.type !== "string") {
    return collectWithAncestors(element.props.children, ancestors);
  }
  return [
    { element, ancestors },
    ...collectWithAncestors(element.props.children, [...ancestors, element]),
  ];
};

// The background a reader sees behind every text of the document that reads exactly `text`:
// that of its nearest filled ancestor.
export const getPdfTextBackgrounds = (document: ReactElement, text: string): unknown[] =>
  collectWithAncestors(resolveDocument(document))
    .filter(({ element }) => element.type === Text && readText(element) === text)
    .map(
      ({ ancestors }) =>
        ancestors
          .map((ancestor) => (ancestor.props.style as StyleWithBackground)?.backgroundColor)
          .findLast((backgroundColor) => backgroundColor !== undefined) ?? "none",
    );

type PdfShape = { shape: "path" | "rect"; fill: unknown; d?: unknown };

// The vector shapes drawn on each page (paths and rectangles of the drawings), in drawing order.
export const getPdfPagesShapes = (document: ReactElement): PdfShape[][] =>
  collectPrimitives(resolveDocument(document))
    .filter((element) => element.type === Page)
    .map((page) =>
      collectPrimitives(page.props.children).flatMap((element): PdfShape[] => {
        if (element.type === Path) {
          return [{ shape: "path", fill: element.props.fill, d: element.props.d }];
        }
        if (element.type === Rect) return [{ shape: "rect", fill: element.props.fill }];
        return [];
      }),
    );

// The source of every image of each page, in reading order.
export const getPdfPagesImages = (document: ReactElement): unknown[][] =>
  collectPrimitives(resolveDocument(document))
    .filter((element) => element.type === Page)
    .map((page) =>
      collectPrimitives(page.props.children)
        .filter((element) => element.type === Image)
        .map((image) => image.props.src),
    );

// Every link of each page: where it leads and the text that carries it.
export const getPdfPagesLinks = (document: ReactElement): { src: unknown; text: string }[][] =>
  collectPrimitives(resolveDocument(document))
    .filter((element) => element.type === Page)
    .map((page) =>
      collectPrimitives(page.props.children)
        .filter((element) => element.type === Link)
        .map((link) => ({ src: link.props.src, text: readText(link) })),
    );

export const getPdfDocumentProps = (document: ReactElement): AnyProps | undefined =>
  collectPrimitives(resolveDocument(document)).find((element) => element.type === Document)?.props;

export const getPdfPagesProps = (document: ReactElement): AnyProps[] =>
  collectPrimitives(resolveDocument(document))
    .filter((element) => element.type === Page)
    .map((page) => page.props);

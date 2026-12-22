import { execFileSync } from "node:child_process";

import type { Note, NoteBlock } from "./note.ts";

// GitHub rejects release bodies over 125,000 characters.
const MAX_BODY_LENGTH = 120_000;

const renderBlock = (block: NoteBlock): string => {
  switch (block.kind) {
    case "section":
      return `\n## ${block.text}\n`;
    case "group":
      return `\n### ${block.text}\n`;
    case "subtitle":
      return `\n#### ${block.text}\n`;
    case "description":
    case "notice":
      return `${block.text}\n`;
    case "change":
      return `- ${block.text}`;
    case "commit":
      // indented, so that the commit body stays inside its list item
      return block.body === ""
        ? `- ${block.text}`
        : `- ${block.text}\n\n${block.body.replaceAll(/^(?=.)/gm, "  ")}\n`;
  }
};

// Text such as "@types/node" in a commit would mention the GitHub account of that name.
const neutraliseMentions = (markdown: string): string =>
  markdown.replaceAll(/(?<!\w)@(?=\w)/g, "@\u200b");

export const renderMarkdown = ({ compareUrl, blocks }: Note): string => {
  const link = compareUrl === undefined ? [] : [`[Voir le diff sur GitHub](${compareUrl})\n`];
  const markdown = neutraliseMentions([...link, ...blocks.map(renderBlock)].join("\n"));
  return `${markdown.trim().slice(0, MAX_BODY_LENGTH)}\n`;
};

const gh = (args: string[], input = ""): string =>
  execFileSync("gh", args, { encoding: "utf8", input, stdio: "pipe" });

const releaseExists = (tag: string, repository: string): boolean => {
  try {
    gh(["release", "view", tag, "--repo", repository]);
    return true;
  } catch {
    return false;
  }
};

export const publishRelease = (tag: string, repository: string, note: Note): void => {
  const body = renderMarkdown(note);
  const options = ["--repo", repository, "--notes-file", "-"];
  if (releaseExists(tag, repository)) {
    // re-run of the job: the title keeps the date of the first run
    gh(["release", "edit", tag, ...options], body);
  } else {
    gh(
      ["release", "create", tag, ...options, "--title", note.title, "--verify-tag", "--latest"],
      body,
    );
  }
};

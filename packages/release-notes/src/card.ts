import type { Note, NoteBlock } from "./note.ts";

type CardElement = Record<string, unknown>;

const TITLE_STYLE = { weight: "Bolder", spacing: "Medium" };

const renderBlock = (block: NoteBlock): CardElement[] => {
  const { text } = block;
  switch (block.kind) {
    case "section":
      return [
        {
          type: "TextBlock",
          text,
          weight: "Bolder",
          size: "Medium",
          spacing: "Large",
          separator: true,
        },
      ];
    case "group":
      return [{ type: "TextBlock", text, ...TITLE_STYLE, size: "Default", color: "Accent" }];
    case "subtitle":
      return [{ type: "TextBlock", text, ...TITLE_STYLE }];
    case "description":
      return [{ type: "TextBlock", text, wrap: true, spacing: "None" }];
    case "notice":
      return [{ type: "TextBlock", text, wrap: true, isSubtle: true }];
    case "change":
      return [{ type: "TextBlock", text: `- ${text}`, wrap: true, spacing: "Small" }];
    case "commit":
      return [
        { type: "TextBlock", text, wrap: true },
        ...(block.body === ""
          ? []
          : [{ type: "TextBlock", text: block.body, wrap: true, isSubtle: true, spacing: "None" }]),
      ];
  }
};

export const renderCard = ({ title, compareUrl, blocks }: Note) => ({
  type: "message",
  attachments: [
    {
      contentType: "application/vnd.microsoft.card.adaptive",
      contentUrl: null,
      content: {
        $schema: "http://adaptivecards.io/schemas/adaptive-card.json",
        type: "AdaptiveCard",
        version: "1.4",
        msteams: { width: "Full" },
        body: [
          { type: "TextBlock", text: title, weight: "Bolder", size: "Large", wrap: true },
          ...(compareUrl === undefined
            ? []
            : [
                { type: "TextBlock", text: `[Voir le diff sur GitHub](${compareUrl})`, wrap: true },
              ]),
          ...blocks.flatMap(renderBlock),
        ],
      },
    },
  ],
});

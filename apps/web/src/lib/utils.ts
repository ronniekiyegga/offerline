import { createCn } from "cn/config";

export const cn = createCn({
  extend: {
    classGroups: {
      "font-size": [{ text: ["title", "heading", "nav", "ui", "meta", "caption", "micro"] }],
    },
  },
});

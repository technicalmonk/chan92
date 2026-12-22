import { Files } from "files-sdk";
import { neon } from "files-sdk/neon";

let cachedFiles: Files | null = null;

export function getSourcesStorage(): Files {
  if (!cachedFiles) {
    cachedFiles = new Files({
      adapter: neon({ bucket: "sources" }),
    });
  }
  return cachedFiles;
}

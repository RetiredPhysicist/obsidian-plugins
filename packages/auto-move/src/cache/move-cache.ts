import { JudgmentCache } from "../../../../shared/judgment-cache";

export interface MoveEntry {
  filePath: string;
  contentFingerprint: string;
  /** Changing the folder list or its examples changes every answer. */
  foldersHash: string;
  /** How much of the body the model saw; the answer depends on it. */
  bodyChars: number;
  choice: string;
  confidence: number;
  probabilities: Record<string, number>;
  modelId: string;
  endpointId: string;
  promptVersion: string;
  judgedAt: number;
}

export function moveKey(parts: {
  filePath: string;
  contentFingerprint: string;
  foldersHash: string;
  bodyChars: number;
  modelId: string;
  endpointId: string;
  promptVersion: string;
}): string {
  return [
    parts.filePath,
    parts.contentFingerprint,
    parts.foldersHash,
    parts.bodyChars,
    parts.modelId,
    parts.endpointId,
    parts.promptVersion,
  ].join("\0");
}

export class MoveCache {
  private store: JudgmentCache<MoveEntry>;

  constructor(maxEntries?: number) {
    this.store = new JudgmentCache<MoveEntry>(moveKey, maxEntries);
  }

  load(entries: MoveEntry[]): void {
    this.store.load(entries.filter(entry => typeof entry.endpointId === "string"));
  }

  dump(): MoveEntry[] {
    return this.store.dump();
  }

  get(parts: Parameters<typeof moveKey>[0]): MoveEntry | undefined {
    return this.store.get(parts.filePath, moveKey(parts));
  }

  set(entry: MoveEntry): void {
    this.store.set(entry);
  }
}

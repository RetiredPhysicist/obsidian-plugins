import { JudgmentCache } from "../../../../shared/judgment-cache";

export interface ScoreEntry {
  filePath: string;
  contentFingerprint: string;
  /** Changing the candidate vocabulary changes every answer for that file. */
  tagsHash: string;
  tags: Record<string, number>;
  modelId: string;
  endpointId: string;
  bodyScope: string;
  firstN?: number;
  promptVersion: string;
  judgedAt: number;
}

export function scoreKey(parts: {
  filePath: string;
  contentFingerprint: string;
  tagsHash: string;
  modelId: string;
  endpointId: string;
  promptVersion: string;
  bodyScope: string;
  firstN?: number;
}): string {
  return [
    parts.filePath,
    parts.contentFingerprint,
    parts.tagsHash,
    parts.modelId,
    parts.endpointId,
    parts.promptVersion,
    parts.bodyScope,
    parts.bodyScope === "first_n" ? (parts.firstN ?? "") : "",
  ].join("\0");
}

export class ScoreCache {
  private store: JudgmentCache<ScoreEntry>;

  constructor(maxEntries?: number) {
    this.store = new JudgmentCache<ScoreEntry>(scoreKey, maxEntries);
  }

  load(entries: ScoreEntry[]): void {
    this.store.load(entries.filter(entry => typeof entry.endpointId === "string"));
  }

  dump(): ScoreEntry[] {
    return this.store.dump();
  }

  get(parts: Parameters<typeof scoreKey>[0]): ScoreEntry | undefined {
    return this.store.get(parts.filePath, scoreKey(parts));
  }

  set(entry: ScoreEntry): void {
    this.store.set(entry);
  }
}

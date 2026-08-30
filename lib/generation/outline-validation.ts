import type { SceneOutline } from '@/lib/types/generation';

const SCENE_TYPES = new Set<SceneOutline['type']>(['slide', 'quiz', 'interactive', 'pbl']);

export const MAX_OUTLINE_OUTPUT_TOKENS = 16_384;
export const MAX_OUTLINE_STREAM_BYTES = 128 * 1024;
export const MAX_GENERATED_OUTLINES = 64;

function trimmedString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

function clipped(value: string, maxLength: number): string {
  return value.length > maxLength ? value.slice(0, maxLength).trimEnd() : value;
}

function normalizedKeyPoints(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .flatMap((item) => {
      const point = trimmedString(item);
      return point ? [clipped(point, 500)] : [];
    })
    .slice(0, 12);
}

export function resolveOutlineOutputTokenLimit(outputWindow: number | undefined): number {
  if (!Number.isFinite(outputWindow) || !outputWindow || outputWindow <= 0) {
    return MAX_OUTLINE_OUTPUT_TOKENS;
  }
  return Math.min(Math.floor(outputWindow), MAX_OUTLINE_OUTPUT_TOKENS);
}

/**
 * Converts untrusted LLM JSON into the minimum safe SceneOutline shape.
 * Returns null only when the object contains no usable teaching content.
 */
export function normalizeGeneratedOutline(value: unknown, order: number): SceneOutline | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;

  const candidate = value as Record<string, unknown>;
  const description = trimmedString(candidate.description);
  const teachingObjective = trimmedString(candidate.teachingObjective);
  const keyPoints = normalizedKeyPoints(candidate.keyPoints);
  const explicitTitle = trimmedString(candidate.title);
  const titleSource = explicitTitle ?? description ?? teachingObjective ?? keyPoints[0];

  if (!titleSource) return null;

  const title = clipped(titleSource, 160);
  const safeDescription = clipped(description ?? teachingObjective ?? title, 2_000);
  const safeKeyPoints = keyPoints.length > 0 ? keyPoints : [safeDescription];
  const type =
    typeof candidate.type === 'string' && SCENE_TYPES.has(candidate.type as SceneOutline['type'])
      ? (candidate.type as SceneOutline['type'])
      : 'slide';

  return {
    ...(candidate as unknown as Partial<SceneOutline>),
    id: trimmedString(candidate.id) ?? '',
    type,
    title,
    description: safeDescription,
    keyPoints: safeKeyPoints,
    teachingObjective,
    order,
  };
}

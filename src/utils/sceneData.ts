// Stub file for backwards compatibility - Scene system replaced by Campaign system
// TODO: Refactor NPC/DM systems to use Campaign instead

export interface SceneConfig {
  sceneId: string;
  title?: string;
  description?: string;
}

export const scenes: SceneConfig[] = [];

export function getSceneById(sceneId: string): SceneConfig | null {
  console.warn('[sceneData] getSceneById called - this should be refactored to use campaign system');
  return null;
}


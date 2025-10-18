// Stub file for backwards compatibility - NPC system replaced by Partner system
// TODO: Refactor DM screens to use Partners instead

export function getNPCById(npcId: string): any {
  // Return null for now - DM screens should be refactored to use partners
  console.warn('[npcData] getNPCById called - this should be refactored to use partners');
  return null;
}

export function getNPCPortraitPath(npcId: string): string {
  // Return placeholder path
  return './characters/zephyr_portrait.png';
}

export function getAllNPCs(): any[] {
  return [];
}

export function getNPCsBySectionType(sectionType: string): any[] {
  return [];
}


// Combat Dialogue Component
// Displays VN-style dialogue overlays during combat

import { DialogueLine } from '../../combat/CombatScene';

export class CombatDialogue {
  /**
   * Create a VN-style dialogue overlay with character portrait
   */
  public static create(dialogue: DialogueLine, partnerId: string = 'zephyr'): HTMLElement {
    const overlay = document.createElement('div');
    overlay.className = 'combat-dialogue-overlay';
    
    const speakerName = this.getSpeakerName(dialogue.speaker, partnerId);
    const portraitPath = this.getPortraitPath(dialogue.speaker, partnerId);
    
    overlay.innerHTML = `
      <div class="combat-dialogue-vn-container">
        <!-- Character Portrait -->
        ${portraitPath ? `
          <div class="combat-dialogue-character">
            <img src="${portraitPath}" alt="${speakerName}" />
          </div>
        ` : ''}
        
        <!-- Dialogue Box -->
        <div class="combat-dialogue-box">
          <div class="combat-dialogue-speaker-name">${speakerName}</div>
          <div class="combat-dialogue-text-vn">${dialogue.text}</div>
          <div class="combat-dialogue-continue">▼ Click to continue</div>
        </div>
      </div>
    `;
    
    return overlay;
  }

  private static getSpeakerName(speaker: string, partnerId: string): string {
    switch (speaker) {
      case 'player':
        return 'YOU';
      case 'partner':
        const partnerNames: { [key: string]: string } = {
          'zephyr': 'Zephyr',
          'kai': 'Kai',
          'n': 'N'
        };
        return partnerNames[partnerId] || 'PARTNER';
      case 'narrator':
        return '';
      case 'enemy':
        return 'ENEMY';
      default:
        return speaker.toUpperCase();
    }
  }

  private static getPortraitPath(speaker: string, partnerId: string): string | null {
    switch (speaker) {
      case 'player':
        return './player_portrait_fullbody_transparent.png';
      case 'partner':
        return `./characters/${partnerId}_portrait_fullbody_transparent.png`;
      case 'narrator':
        return null;
      default:
        return null;
    }
  }

  /**
   * Show a sequence of dialogue lines with VN-style presentation
   */
  public static async showSequence(
    dialogueLines: DialogueLine[],
    parentElement: HTMLElement,
    onPauseChange?: (paused: boolean) => void,
    partnerId: string = 'zephyr'
  ): Promise<void> {
    for (const line of dialogueLines) {
      if (line.pauseCombat && onPauseChange) {
        onPauseChange(true);
      }

      // Create overlay
      const overlay = this.create(line, partnerId);
      parentElement.appendChild(overlay);

      // Wait for user click or duration
      await new Promise<void>((resolve) => {
        let resolved = false;
        
        const onClick = () => {
          if (!resolved) {
            resolved = true;
            overlay.remove();
            resolve();
          }
        };
        
        overlay.addEventListener('click', onClick);
        
        // Auto-advance after duration (fallback)
        const duration = line.duration || 4000;
        setTimeout(() => {
          if (!resolved) {
            resolved = true;
            overlay.remove();
            resolve();
          }
        }, duration);
      });

      if (line.pauseCombat && onPauseChange) {
        onPauseChange(false);
      }
    }
  }
}


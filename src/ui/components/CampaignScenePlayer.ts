// Campaign Scene Player for KpopMafiaRaids - Second-Person, Reader-Insert VN Style
// Inspired by Love and Deepspace: Centered character, "You" as protagonist

import { EventSystem } from '../../systems/EventSystem';
import { GameStateManager } from '../../systems/GameState';

interface SceneChoice {
  text: string;
  relationshipDelta?: number; // Points to add to partner relationship
  nextDialogueIndex?: number; // Jump to specific dialogue
}

interface SceneDialogue {
  speakerName: string; // e.g., "Zephyr", "You", "Narrator"
  speakerType: 'partner' | 'player' | 'narrator';
  text: string;
  partnerId?: string; // e.g., 'zephyr', 'kai', 'n' (for partner-specific sprite)
  emotion?: string; // e.g., 'neutral', 'smiling', 'serious'
  portrait?: string; // Override portrait path if needed
  choices?: SceneChoice[]; // Player choices (branches)
}

interface CampaignSceneConfig {
  sceneId: string;
  nodeId: string; // Campaign node this scene belongs to
  partnerId: string; // Main partner in this scene
  background?: string;
  dialogues: SceneDialogue[];
}

export class CampaignScenePlayer {
  private eventSystem: EventSystem;
  private gameState: GameStateManager;
  private container: HTMLElement | null = null;
  private overlay: HTMLElement | null = null;
  private scene: CampaignSceneConfig | null = null;
  private currentIndex = 0;

  constructor(eventSystem: EventSystem, gameState: GameStateManager) {
    this.eventSystem = eventSystem;
    this.gameState = gameState;
    this.setupEventListeners();
  }

  private setupEventListeners(): void {
    this.eventSystem.on('campaign:play_scene', (data: { nodeId: string; config: CampaignSceneConfig }) => {
      this.playScene(data.config);
    });
  }

  private playScene(scene: CampaignSceneConfig): void {
    this.scene = scene;
    this.currentIndex = 0;

    if (!this.overlay) {
      this.overlay = document.createElement('div');
      this.overlay.className = 'campaign-scene-overlay';
      document.body.appendChild(this.overlay);
    }

    if (!this.container) {
      this.container = document.createElement('div');
      this.container.className = 'campaign-scene-player';
      this.overlay.appendChild(this.container);
    }

    document.body.classList.add('scene-active');
    this.render();
  }

  private render(): void {
    if (!this.scene || !this.container) return;

    const dialogue = this.scene.dialogues[this.currentIndex];
    if (!dialogue) {
      this.finishScene();
      return;
    }

    // Build the scene HTML
    let html = '';

    // Background
    html += `<div class="campaign-scene-background" style="background-image: url('${this.scene.background || './backgrounds/hq_background_2.webp'}');"></div>`;

    // Content overlay
    html += '<div class="campaign-scene-content">';

    // Character portrait (centered) - show for partner dialogues and other characters with partnerId
    const shouldShowPortrait = (dialogue.speakerType === 'partner' || dialogue.speakerType === 'other') && dialogue.partnerId;
    if (shouldShowPortrait) {
      const portraitPath = dialogue.portrait || `./characters/${dialogue.partnerId}_portrait_fullbody_transparent.png`;
      html += `
        <div class="campaign-scene-character">
          <img src="${portraitPath}" alt="${dialogue.speakerName}" class="campaign-character-portrait" />
        </div>
      `;
    }

    // Dialogue box
    html += '<div class="campaign-scene-dialogue-container">';
    
    // Speaker name (styled based on type) - hide for narrator
    if (dialogue.speakerType !== 'narrator') {
      let speakerClass = 'campaign-scene-speaker';
      if (dialogue.speakerType === 'player') {
        speakerClass += ' campaign-speaker-player';
      } else if (dialogue.speakerType === 'partner') {
        speakerClass += ' campaign-speaker-partner';
      } else if (dialogue.speakerType === 'other') {
        speakerClass += ' campaign-speaker-other';
      }
      
      html += `<div class="${speakerClass}">${dialogue.speakerName}</div>`;
    }
    
    // Dialogue text
    html += `<div class="campaign-scene-text">${dialogue.text}</div>`;
    
    // Choices or Continue button
    if (dialogue.choices && dialogue.choices.length > 0) {
      html += '<div class="campaign-scene-choices">';
      dialogue.choices.forEach((choice, idx) => {
        html += `
          <button class="campaign-choice-button" data-choice-index="${idx}">
            ${choice.text}
            ${choice.relationshipDelta ? `<span class="choice-relationship">💕 +${choice.relationshipDelta}</span>` : ''}
          </button>
        `;
      });
      html += '</div>';
    } else {
      html += `
        <div class="campaign-scene-controls">
          <button class="campaign-scene-next">
            <span class="material-icons-outlined">arrow_forward</span>
            Continue
          </button>
        </div>
      `;
    }
    
    html += '</div>'; // Close dialogue-container
    html += '</div>'; // Close content

    // Tap-to-advance hint
    html += '<div class="campaign-scene-hint">Tap anywhere to advance</div>';

    this.container.innerHTML = html;

    // Attach event listeners
    const nextButton = this.container.querySelector('.campaign-scene-next');
    if (nextButton) {
      nextButton.addEventListener('click', (e) => {
        e.stopPropagation();
        this.advance();
      });
    }

    const choiceButtons = this.container.querySelectorAll('.campaign-choice-button');
    choiceButtons.forEach(button => {
      button.addEventListener('click', (e) => {
        e.stopPropagation();
        const choiceIndex = parseInt(button.getAttribute('data-choice-index') || '0');
        this.handleChoice(choiceIndex);
      });
    });

    // Tap anywhere to advance (if no choices)
    if (!dialogue.choices || dialogue.choices.length === 0) {
      this.container.addEventListener('click', () => this.advance(), { once: true });
    }
  }

  private advance(): void {
    this.currentIndex++;
    if (this.scene && this.currentIndex >= this.scene.dialogues.length) {
      this.finishScene();
    } else {
      this.render();
    }
  }

  private handleChoice(choiceIndex: number): void {
    if (!this.scene) return;
    
    const dialogue = this.scene.dialogues[this.currentIndex];
    const choice = dialogue.choices?.[choiceIndex];
    
    if (!choice) return;

    // Apply relationship delta if present
    if (choice.relationshipDelta && this.scene.partnerId) {
      const state = this.gameState.getState();
      const currentRelationship = state.player?.relationship?.[this.scene.partnerId] || { points: 0, tier: 0 };
      const newPoints = currentRelationship.points + choice.relationshipDelta;
      
      // Update relationship (ensure relationship object exists)
      const existingRelationships = state.player?.relationship || {};
      this.gameState.updatePlayer({
        relationship: {
          ...existingRelationships,
          [this.scene.partnerId]: {
            points: newPoints,
            tier: Math.floor(newPoints / 100) // 100 points per tier
          }
        }
      });

      // Show notification
      this.eventSystem.emit('ui:show_notification', {
        message: `Relationship with ${this.getPartnerName(this.scene.partnerId)} +${choice.relationshipDelta}`,
        type: 'success'
      });
    }

    // Jump to next dialogue (or custom index if specified)
    if (choice.nextDialogueIndex !== undefined) {
      this.currentIndex = choice.nextDialogueIndex;
    } else {
      this.currentIndex++;
    }

    // Continue scene
    if (this.scene && this.currentIndex >= this.scene.dialogues.length) {
      this.finishScene();
    } else {
      this.render();
    }
  }

  private finishScene(): void {
    if (!this.scene) return;

    console.log('[CampaignScenePlayer] Scene finished:', this.scene.sceneId);

    // Emit scene completion event
    this.eventSystem.emit('campaign:scene_complete', {
      sceneId: this.scene.sceneId,
      nodeId: this.scene.nodeId
    });

    // Clean up
    document.body.classList.remove('scene-active');
    if (this.overlay) {
      this.overlay.remove();
      this.overlay = null;
    }
    this.container = null;
    this.scene = null;
    this.currentIndex = 0;
  }

  private getPartnerName(partnerId: string): string {
    const partnerNames: { [key: string]: string } = {
      'zephyr': 'Zephyr',
      'kai': 'Kai',
      'n': 'N'
    };
    return partnerNames[partnerId] || 'Partner';
  }
}


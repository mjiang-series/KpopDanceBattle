// Campaign Screen for KpopMafiaRaids - Story Mode
// Chapter/node navigation with VN and Combat nodes

import { UnifiedBaseScreen } from './UnifiedBaseScreen';
import { EventSystem } from '../systems/EventSystem';
import { GameStateManager } from '../systems/GameState';
import { ScreenHeaderConfig } from './components/ScreenHeader';
import { CinematicPlayer } from './components/CinematicPlayer';
import campaignData from '../data/campaign.json';

interface CampaignNode {
  nodeId: string;
  type: 'vn' | 'combat' | 'boss';
  position: { x: number; y: number }; // Percentage of screen width/height
  sceneId?: string; // For VN nodes
  waves?: number; // For combat nodes
  difficulty?: string; // For combat nodes
  boss?: string; // For boss nodes
  connectedTo: string[]; // IDs of nodes this connects to
}

interface Chapter {
  chapterId: string;
  name: string;
  partnerId: string; // Locked partner for this chapter
  lockedLoadout: {
    ultimate: string;
    passives: string[];
  };
  nodes: CampaignNode[];
}

export class CampaignScreen extends UnifiedBaseScreen {
  private currentChapter: Chapter;
  private cinematicPlayer: CinematicPlayer;
  private hasPlayedChapter1Intro: boolean = false;
  private hasPlayedChapter2Intro: boolean = false;
  private hasPlayedChapter3Intro: boolean = false;

  constructor(
    id: string,
    eventSystem: EventSystem,
    gameState: GameStateManager
  ) {
    super(id, eventSystem, gameState);
    
    // Load first chapter
    this.currentChapter = this.loadChapter('chapter-1');
    this.cinematicPlayer = new CinematicPlayer();
    
    // Listen for scene completion
    this.eventSystem.on('campaign:scene_complete', (data: { nodeId: string }) => {
      this.markNodeCleared(data.nodeId);
    });
    
    // Listen for combat completion
    this.eventSystem.on('campaign:combat_complete', (data: { nodeId: string }) => {
      this.markNodeCleared(data.nodeId);
      // Return to campaign map
      this.eventSystem.emit('ui:show_screen', { screenId: 'campaign' });
    });
  }

  protected showBottomNav(): boolean {
    return false; // No bottom nav on campaign screen (has back button)
  }

  getScreenHeaderConfig(): ScreenHeaderConfig {
    return {
      leftContent: {
        type: 'back',
        action: () => {
          this.eventSystem.emit('ui:show_screen', { screenId: 'hq' });
        }
      },
      centerContent: null,
      rightContent: null
    };
  }

  protected createContent(): string {
    const state = this.gameState.getState();
    const clearedNodeIds = state.player?.campaign?.clearedNodeIds || [];
    
    return `
      <div class="campaign-screen">
        <!-- Campaign Background -->
        <div class="campaign-background">
          <img src="./backgrounds/campaign_map_placeholder.webp" alt="Campaign Map" class="campaign-background-image" />
        </div>
        
        <!-- Campaign Content Overlay -->
        <div class="campaign-content">
          <!-- Chapter Selector -->
          <div class="campaign-chapter-selector">
            ${this.renderChapterButtons(clearedNodeIds)}
          </div>
          
          <!-- Chapter Title -->
          <div class="campaign-chapter-header">
            <h2 class="campaign-chapter-title">${this.currentChapter.name}</h2>
            <p class="campaign-chapter-subtitle">Partner: ${this.getPartnerName(this.currentChapter.partnerId)}</p>
          </div>
          
          <!-- Node Graph -->
          <div class="campaign-node-graph">
            ${this.renderNodeConnections()}
            ${this.renderNodes(clearedNodeIds)}
          </div>
        </div>
      </div>
    `;
  }

  private renderChapterButtons(clearedNodeIds: string[]): string {
    const chapters = (campaignData as any).chapters;
    
    return chapters.map((chapter: Chapter, index: number) => {
      const isUnlocked = this.isChapterUnlocked(chapter.chapterId, clearedNodeIds);
      const isCurrent = chapter.chapterId === this.currentChapter.chapterId;
      const isCompleted = this.isChapterCompleted(chapter.chapterId, clearedNodeIds);
      
      let buttonClass = 'campaign-chapter-btn';
      if (isCurrent) buttonClass += ' active';
      if (!isUnlocked) buttonClass += ' locked';
      if (isCompleted) buttonClass += ' completed';
      
      const icon = isCompleted ? 'check_circle' : !isUnlocked ? 'lock' : 'play_arrow';
      
      return `
        <button 
          class="${buttonClass}" 
          data-chapter-id="${chapter.chapterId}"
          ${!isUnlocked ? 'disabled' : ''}
        >
          <span class="material-icons">${icon}</span>
          <span class="chapter-number">${index + 1}</span>
        </button>
      `;
    }).join('');
  }
  
  private isChapterUnlocked(chapterId: string, clearedNodeIds: string[]): boolean {
    if (chapterId === 'chapter-1') return true;
    if (chapterId === 'chapter-2') return clearedNodeIds.includes('ch1-node5');
    if (chapterId === 'chapter-3') return clearedNodeIds.includes('ch2-node4');
    return false;
  }
  
  private isChapterCompleted(chapterId: string, clearedNodeIds: string[]): boolean {
    if (chapterId === 'chapter-1') return clearedNodeIds.includes('ch1-node5');
    if (chapterId === 'chapter-2') return clearedNodeIds.includes('ch2-node4');
    if (chapterId === 'chapter-3') return clearedNodeIds.includes('ch3-node5');
    return false;
  }
  
  private getPartnerName(partnerId: string): string {
    const partnerNames: { [key: string]: string } = {
      'zephyr': 'Zephyr',
      'kai': 'Kai',
      'n': 'N'
    };
    return partnerNames[partnerId] || partnerId;
  }

  private renderNodeConnections(): string {
    // Render lines connecting nodes
    let connectionsHTML = '';
    
    this.currentChapter.nodes.forEach(node => {
      node.connectedTo.forEach(targetId => {
        const targetNode = this.currentChapter.nodes.find(n => n.nodeId === targetId);
        if (targetNode) {
          connectionsHTML += `
            <svg class="campaign-connection-line" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; pointer-events: none;">
              <line 
                x1="${node.position.x}%" 
                y1="${node.position.y}%" 
                x2="${targetNode.position.x}%" 
                y2="${targetNode.position.y}%" 
                stroke="rgba(0, 255, 255, 0.3)" 
                stroke-width="3" 
                stroke-dasharray="5,5"
              />
            </svg>
          `;
        }
      });
    });
    
    return connectionsHTML;
  }

  private renderNodes(clearedNodeIds: string[]): string {
    const state = this.gameState.getState();
    const player = state.player;
    
    return this.currentChapter.nodes.map(node => {
      const isCleared = clearedNodeIds.includes(node.nodeId);
      const isUnlocked = this.isNodeUnlocked(node, clearedNodeIds);
      const meetsRequirements = this.checkNodeRequirements(node, player);
      
      let nodeIcon = '';
      let nodeClass = 'campaign-node';
      
      // Determine node icon and class
      if (node.type === 'vn') {
        nodeIcon = 'menu_book';
        nodeClass += ' campaign-node-vn';
      } else if (node.type === 'combat') {
        nodeIcon = 'flash_on';
        nodeClass += ' campaign-node-combat';
      } else if (node.type === 'boss') {
        nodeIcon = 'emoji_events';
        nodeClass += ' campaign-node-boss';
      }
      
      if (isCleared) {
        nodeClass += ' campaign-node-cleared';
      } else if (!isUnlocked) {
        nodeClass += ' campaign-node-locked';
      } else if (!meetsRequirements) {
        nodeClass += ' campaign-node-gated';
      }
      
      return `
        <div 
          class="${nodeClass}" 
          data-node-id="${node.nodeId}"
          style="left: ${node.position.x}%; top: ${node.position.y}%;"
        >
          <div class="campaign-node-icon">
            <span class="material-icons">${nodeIcon}</span>
          </div>
          ${isCleared ? '<div class="campaign-node-check"><span class="material-icons">check_circle</span></div>' : ''}
          ${!isUnlocked ? '<div class="campaign-node-lock"><span class="material-icons">lock</span></div>' : ''}
          ${!meetsRequirements && isUnlocked ? this.renderNodeRequirements(node) : ''}
        </div>
      `;
    }).join('');
  }

  private renderNodeRequirements(node: CampaignNode): string {
    if (!node.requirements) return '';
    
    let requirementsHTML = '<div class="campaign-node-requirements">';
    
    if (node.requirements.relationshipTier) {
      requirementsHTML += `<div class="requirement-item"><span class="material-icons">favorite</span> Tier ${node.requirements.relationshipTier}</div>`;
    }
    
    if (node.requirements.powerScore) {
      requirementsHTML += `<div class="requirement-item"><span class="material-icons">bolt</span> ${node.requirements.powerScore}</div>`;
    }
    
    requirementsHTML += '</div>';
    return requirementsHTML;
  }

  private isNodeUnlocked(node: CampaignNode, clearedNodeIds: string[]): boolean {
    // Node is unlocked if it's the first node in any chapter OR if any connected previous node is cleared
    const firstNodeIds = ['ch1-node1', 'ch2-node1', 'ch3-node1'];
    if (firstNodeIds.includes(node.nodeId)) {
      // For ch2 and ch3, check if previous chapter is complete
      if (node.nodeId === 'ch2-node1') {
        return clearedNodeIds.includes('ch1-node4'); // Chapter 1 finale
      }
      if (node.nodeId === 'ch3-node1') {
        return clearedNodeIds.includes('ch2-node4'); // Chapter 2 finale
      }
      return true; // ch1-node1 is always unlocked
    }
    
    // Check if any node that connects TO this node is cleared
    const previousNodes = this.currentChapter.nodes.filter(n => 
      n.connectedTo.includes(node.nodeId)
    );
    
    return previousNodes.some(prevNode => clearedNodeIds.includes(prevNode.nodeId));
  }

  private checkNodeRequirements(node: CampaignNode, player: any): boolean {
    if (!node.requirements) return true;
    
    if (node.requirements.relationshipTier) {
      // Check relationship tier with any partner (take highest)
      const relationshipTiers = Object.values(player.relationship || {}).map((r: any) => r.tier);
      const maxTier = Math.max(...relationshipTiers, 0);
      if (maxTier < node.requirements.relationshipTier) return false;
    }
    
    if (node.requirements.powerScore) {
      if ((player.powerScore || 0) < node.requirements.powerScore) return false;
    }
    
    return true;
  }

  setupEventListeners(): void {
    super.setupEventListeners();
    
    // Attach all campaign-specific event listeners
    this.reattachEventListeners();
  }
  
  private switchChapter(chapterId: string): void {
    console.log('[CampaignScreen] Switching to chapter:', chapterId);
    this.currentChapter = this.loadChapter(chapterId);
    
    // Get current state
    const state = this.gameState.getState();
    const clearedNodeIds = state.player?.campaign?.clearedNodeIds || [];
    
    // Fully re-render the entire campaign content
    const container = this.element.querySelector('.campaign-content');
    if (!container) return;
    
    // Rebuild the entire content
    container.innerHTML = `
      <!-- Chapter Selector -->
      <div class="campaign-chapter-selector">
        ${this.renderChapterButtons(clearedNodeIds)}
      </div>
      
      <!-- Chapter Title -->
      <div class="campaign-chapter-header">
        <h2 class="campaign-chapter-title">${this.currentChapter.name}</h2>
        <p class="campaign-chapter-subtitle">Partner: ${this.getPartnerName(this.currentChapter.partnerId)}</p>
      </div>
      
      <!-- Node Graph -->
      <div class="campaign-node-graph">
        ${this.renderNodeConnections()}
        ${this.renderNodes(clearedNodeIds)}
      </div>
    `;
    
    // Re-attach all event listeners
    this.reattachEventListeners();
    
    console.log('[CampaignScreen] Switched to:', this.currentChapter.name);
  }
  
  private reattachEventListeners(): void {
    const container = this.element.querySelector('.campaign-content');
    if (!container) return;
    
    // Chapter button listeners
    const chapterButtons = container.querySelectorAll('.campaign-chapter-btn');
    chapterButtons.forEach(button => {
      button.addEventListener('click', () => {
        const chapterId = button.getAttribute('data-chapter-id');
        if (chapterId && chapterId !== this.currentChapter.chapterId) {
          this.switchChapter(chapterId);
        }
      });
    });
    
    // Node click listeners
    const nodes = container.querySelectorAll('.campaign-node');
    nodes.forEach(nodeElement => {
      nodeElement.addEventListener('click', () => {
        const nodeId = nodeElement.getAttribute('data-node-id');
        if (nodeId) {
          this.handleNodeClick(nodeId);
        }
      });
    });
  }

  private handleNodeClick(nodeId: string): void {
    const node = this.currentChapter.nodes.find(n => n.nodeId === nodeId);
    if (!node) return;
    
    const state = this.gameState.getState();
    const clearedNodeIds = state.player?.campaign?.clearedNodeIds || [];
    
    // Check if node is unlocked and requirements are met
    if (!this.isNodeUnlocked(node, clearedNodeIds)) {
      this.eventSystem.emit('ui:show_notification', {
        message: 'Complete previous nodes to unlock this one.',
        type: 'info'
      });
      return;
    }
    
    if (!this.checkNodeRequirements(node, state.player)) {
      this.eventSystem.emit('ui:show_notification', {
        message: 'You do not meet the requirements for this node.',
        type: 'error'
      });
      return;
    }
    
    // Launch node
    if (node.type === 'vn') {
      this.launchVNNode(node);
    } else if (node.type === 'combat' || node.type === 'boss') {
      this.launchCombatNode(node);
    }
  }

  private async launchVNNode(node: CampaignNode): Promise<void> {
    console.log('[CampaignScreen] Launching VN node:', node.nodeId);
    
    // Play cinematic for first node of each chapter
    if (node.nodeId === 'ch1-node1' && !this.hasPlayedChapter1Intro) {
      this.hasPlayedChapter1Intro = true;
      await new Promise<void>((resolve) => {
        this.cinematicPlayer.play('chapter1_intro', () => {
          resolve();
        });
      });
    } else if (node.nodeId === 'ch2-node1' && !this.hasPlayedChapter2Intro) {
      this.hasPlayedChapter2Intro = true;
      await new Promise<void>((resolve) => {
        this.cinematicPlayer.play('chapter2_intro', () => {
          resolve();
        });
      });
    } else if (node.nodeId === 'ch3-node1' && !this.hasPlayedChapter3Intro) {
      this.hasPlayedChapter3Intro = true;
      await new Promise<void>((resolve) => {
        this.cinematicPlayer.play('chapter3_intro', () => {
          resolve();
        });
      });
    }
    
    // Load scene configuration for this node
    const sceneConfig = this.getSceneConfig(node.nodeId);
    
    if (!sceneConfig) {
      console.warn('[CampaignScreen] No scene config found for node:', node.nodeId);
      this.eventSystem.emit('ui:show_notification', {
        message: 'Scene data not found.',
        type: 'error'
      });
      return;
    }
    
    // Play the scene
    this.eventSystem.emit('campaign:play_scene', {
      nodeId: node.nodeId,
      config: sceneConfig
    });
  }

  private launchCombatNode(node: CampaignNode): void {
    console.log('[CampaignScreen] Launching Combat node:', node.nodeId);
    
    // Navigate to Raid Confirmation screen
    // Pass campaign context with locked partner and loadout AND dialogue data
    this.eventSystem.emit('ui:show_screen', {
      screenId: 'raid-confirmation',
      data: {
        mode: 'campaign',
        nodeId: node.nodeId,
        chapterId: this.currentChapter.chapterId,
        waves: node.waves || 5,
        lockedPartner: this.currentChapter.partnerId,
        lockedLoadout: this.currentChapter.lockedLoadout,
        // Pass dialogue data for combat scene
        preCombatDialogue: (node as any).preCombatDialogue,
        midCombatDialogue: (node as any).midCombatDialogue,
        postCombatDialogue: (node as any).postCombatDialogue
      }
    });
  }

  private markNodeCleared(nodeId: string): void {
    const state = this.gameState.getState();
    const clearedNodeIds = state.player?.campaign?.clearedNodeIds || [];
    
    if (!clearedNodeIds.includes(nodeId)) {
      clearedNodeIds.push(nodeId);
      
      console.log('[CampaignScreen] Node cleared:', nodeId);
      console.log('[CampaignScreen] All cleared nodes:', clearedNodeIds);
      
      this.gameState.updatePlayer({
        campaign: {
          ...state.player.campaign,
          clearedNodeIds
        }
      });
      
      // Check if chapter was just completed
      const chapterCompleted = this.checkChapterCompletion(nodeId, clearedNodeIds);
      if (chapterCompleted) {
        console.log('[CampaignScreen] Chapter completed!');
        alert(`${this.currentChapter.name} Complete!\n\nNext chapter unlocked!`);
      }
      
      // Force a full re-render by recreating the screen
      this.forceRefresh();
    }
  }
  
  private forceRefresh(): void {
    // Get the container
    const container = this.element.querySelector('.campaign-content');
    if (!container) return;
    
    // Get current state
    const state = this.gameState.getState();
    const clearedNodeIds = state.player?.campaign?.clearedNodeIds || [];
    
    // Re-render chapter selector
    const chapterSelector = container.querySelector('.campaign-chapter-selector');
    if (chapterSelector) {
      chapterSelector.innerHTML = this.renderChapterButtons(clearedNodeIds);
    }
    
    // Re-render nodes
    const nodeGraph = container.querySelector('.campaign-node-graph');
    if (nodeGraph) {
      nodeGraph.innerHTML = this.renderNodeConnections() + this.renderNodes(clearedNodeIds);
    }
    
    // Re-attach all event listeners
    this.reattachEventListeners();
    
    console.log('[CampaignScreen] Screen refreshed with updated state');
  }
  
  private checkChapterCompletion(completedNodeId: string, clearedNodeIds: string[]): boolean {
    // Check if this was the final node of a chapter
    const finalNodes = ['ch1-node4', 'ch2-node4', 'ch3-node5'];
    return finalNodes.includes(completedNodeId);
  }

  private getSceneConfig(nodeId: string): any {
    // Load scene configuration from campaign.json
    const node = this.currentChapter.nodes.find(n => n.nodeId === nodeId);
    if (!node || !node.sceneId) return null;
    
    const scenes = (campaignData as any).scenes;
    return scenes[node.sceneId] || null;
  }
  
  private getSceneConfigOld(nodeId: string): any {
    // Old hardcoded scenes - keeping for reference
    // TODO: Remove once all scenes are in campaign.json
    
    const scenes: { [key: string]: any } = {
      'node-1': {
        sceneId: 'ch1_node1',
        nodeId: 'node-1',
        partnerId: 'zephyr',
        background: './backgrounds/int_hospital_room.webp',
        dialogues: [
          {
            speakerName: 'Narrator',
            speakerType: 'narrator',
            text: 'Your eyelids feel heavy. The sterile scent of disinfectant fills your lungs. Somewhere, a heart monitor beeps steadily. Where... where are you?'
          },
          {
            speakerName: 'Zephyr',
            speakerType: 'partner',
            partnerId: 'zephyr',
            emotion: 'serious',
            text: 'Boss! You\'re awake. Thank god...'
          },
          {
            speakerName: 'Narrator',
            speakerType: 'narrator',
            text: 'A figure leans over you, concern etched in his sharp features. Silver-white hair, ice-blue eyes... familiar, but you can\'t quite place him.'
          },
          {
            speakerName: 'You',
            speakerType: 'player',
            text: 'Who... who are you? Where am I?'
          },
          {
            speakerName: 'Zephyr',
            speakerType: 'partner',
            partnerId: 'zephyr',
            emotion: 'serious',
            text: 'It\'s me, Zephyr. Your right hand. You\'ve been out for three days. The ambush at the warehouse... they got you bad.'
          },
          {
            speakerName: 'Narrator',
            speakerType: 'narrator',
            text: 'Ambush? Warehouse? The words should mean something, but your mind is a fog. Pain pulses at your temples.'
          },
          {
            speakerName: 'Zephyr',
            speakerType: 'partner',
            partnerId: 'zephyr',
            emotion: 'serious',
            text: 'You don\'t remember, do you? Damn it... Listen, we don\'t have much time. They know you\'re here. We need to move. Now.',
            choices: [
              {
                text: 'I trust you. Let\'s go.',
                relationshipDelta: 15
              },
              {
                text: 'Give me a second to process this...',
                relationshipDelta: 10
              }
            ]
          }
        ]
      },
      'node-3': {
        sceneId: 'ch1_node3',
        nodeId: 'node-3',
        partnerId: 'zephyr',
        background: './backgrounds/int_hospital_hallway.webp',
        dialogues: [
          {
            speakerName: 'Narrator',
            speakerType: 'narrator',
            text: 'The hospital hallway stretches ahead, fluorescent lights flickering. Your legs are unsteady, but Zephyr\'s arm steadies you.'
          },
          {
            speakerName: 'Zephyr',
            speakerType: 'partner',
            partnerId: 'zephyr',
            emotion: 'neutral',
            text: 'You handled yourself well back there. Even without your memories, your instincts are sharp as ever.'
          },
          {
            speakerName: 'You',
            speakerType: 'player',
            text: 'It felt... natural. Like I\'ve done this before.'
          },
          {
            speakerName: 'Zephyr',
            speakerType: 'partner',
            partnerId: 'zephyr',
            emotion: 'neutral',
            text: 'You\'re the best in the business, Boss. The entire crew looks up to you. We need you back.'
          },
          {
            speakerName: 'Narrator',
            speakerType: 'narrator',
            text: 'Boss... the word resonates in your chest. A crew depending on you. Responsibilities you can\'t remember but somehow feel the weight of.'
          },
          {
            speakerName: 'Zephyr',
            speakerType: 'partner',
            partnerId: 'zephyr',
            emotion: 'serious',
            text: 'The exit\'s just ahead. Stay close to me.',
            choices: [
              {
                text: 'Tell me about our crew.',
                relationshipDelta: 20
              },
              {
                text: 'What happened at the warehouse?',
                relationshipDelta: 15
              }
            ]
          }
        ]
      },
      'node-5': {
        sceneId: 'ch1_node5',
        nodeId: 'node-5',
        partnerId: 'zephyr',
        background: './backgrounds/ext_city_overlook.webp',
        dialogues: [
          {
            speakerName: 'Narrator',
            speakerType: 'narrator',
            text: 'Fresh air hits your face as you step outside. The night sky sprawls above you, and below...'
          },
          {
            speakerName: 'Narrator',
            speakerType: 'narrator',
            text: 'The city. A vast sprawl of neon and chrome, pulsing with electric life. Skyscrapers pierce the clouds, their windows glowing like embers. Holographic advertisements dance between buildings. Traffic streams through elevated highways like rivers of light.'
          },
          {
            speakerName: 'You',
            speakerType: 'player',
            text: 'It\'s... beautiful.'
          },
          {
            speakerName: 'Zephyr',
            speakerType: 'partner',
            partnerId: 'zephyr',
            emotion: 'neutral',
            text: 'This is your city, Boss. You built an empire in these streets. The nightclub, the crew, the territory... all of it, yours.'
          },
          {
            speakerName: 'Zephyr',
            speakerType: 'partner',
            partnerId: 'zephyr',
            emotion: 'serious',
            text: 'But while you were out, vultures started circling. Rival gangs think you\'re weak. They\'re making moves on our territory.'
          },
          {
            speakerName: 'Narrator',
            speakerType: 'narrator',
            text: 'Something stirs in you. A fierce protectiveness. These streets, this crew... they\'re yours. Memory or no memory.'
          },
          {
            speakerName: 'Zephyr',
            speakerType: 'partner',
            partnerId: 'zephyr',
            emotion: 'neutral',
            text: 'So what do you say, Boss? Ready to take back what\'s yours?',
            choices: [
              {
                text: 'Let\'s remind them who runs this city.',
                relationshipDelta: 25
              },
              {
                text: 'I may not remember everything, but I know I won\'t back down.',
                relationshipDelta: 20
              }
            ]
          }
        ]
      }
    };
    
    return scenes[nodeId] || null;
  }

  private loadChapter(chapterId: string): Chapter {
    // Load chapter data from campaign.json
    const chapters = (campaignData as any).chapters;
    const chapter = chapters.find((c: Chapter) => c.chapterId === chapterId);
    
    if (!chapter) {
      console.warn('[CampaignScreen] Chapter not found:', chapterId);
      // Fallback to first chapter
      return chapters[0] as Chapter;
    }
    
    return chapter as Chapter;
  }

  show(data?: any): void {
    super.show(data);
  }
}


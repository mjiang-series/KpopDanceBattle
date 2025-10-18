// KpopMafiaRaids - Combat Scene (Hybrid Lane Defense)
// Side-scrolling, 3-lane battlefield with Player + Partner vs Enemy hordes

import { EventSystem } from '../systems/EventSystem';
import { GameStateManager } from '../systems/GameState';
import { CombatCharacter } from './CombatCharacter';
import { Enemy } from './Enemy';
import { getAbilityById } from '../utils/abilitiesData';
import { CombatDialogue } from '../ui/components/CombatDialogue';

export interface DialogueLine {
  speaker: 'player' | 'partner' | 'narrator' | 'enemy';
  text: string;
  duration?: number; // milliseconds to display
  pauseCombat?: boolean; // whether to pause combat during this line
}

export interface MidCombatDialogue {
  trigger: 'wave_start' | 'wave_end' | 'health_threshold';
  triggerValue?: number; // wave number or health %
  dialogue: DialogueLine;
  shown?: boolean; // tracking if already shown
}

export interface CombatConfig {
  mode: 'endless' | 'campaign';
  partnerId: string;
  ultimateId: string;
  passiveIds: string[];
  maxWaves?: number; // For campaign mode
  nodeId?: string; // Campaign node reference
  
  // Narrative elements
  preCombatDialogue?: DialogueLine[];
  midCombatDialogue?: MidCombatDialogue[];
  postCombatDialogue?: DialogueLine[];
}

interface Projectile {
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  speed: number;
  damage: number;
  target: any;
}

interface MeleeHitEffect {
  x: number;
  y: number;
  endTime: number;
  intensity: number;
}

interface ProjectileImpactEffect {
  x: number;
  y: number;
  endTime: number;
  radius: number;
}

export class CombatScene {
  private eventSystem: EventSystem;
  private gameState: GameStateManager;
  private config: CombatConfig;
  
  // Canvas
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private container: HTMLElement;
  
  // Camera
  private cameraZoom: number = 1.0;
  private cameraX: number = 0;
  private cameraY: number = 0;
  
  // Background images
  private backgroundImages: (HTMLImageElement | null)[] = [null, null];
  private backgroundsLoaded: boolean = false;
  
  // Time control
  private timeScale: number = 1.0; // For slow-motion effects
  private isPaused: boolean = false;
  private lastFrameTime: number = 0;
  
  // Combat state
  private currentWave: number = 1;
  private isActive: boolean = false;
  private ultimateActive: boolean = false;
  private battleIntroComplete: boolean = false;
  
  // Single lane combat with depth of field
  private centerLaneY: number = 0.5; // Center Y position (50% of canvas height)
  
  // Collections
  private player: CombatCharacter | null = null;
  private partner: CombatCharacter | null = null;
  private enemies: Enemy[] = [];
  private projectiles: Projectile[] = [];
  private effects: MeleeHitEffect[] = [];
  private projectileImpacts: ProjectileImpactEffect[] = [];
  
  // Wave management
  private waveSpawning: boolean = false;
  private waveStartTime: number = 0;
  private hasSpawnedFirstWave: boolean = false;
  
  // Passive tracking
  private passiveCooldowns: { [index: number]: number } = {};
  private lastPassiveProcTime: number = 0;
  
  // Stat modifiers (tracking upgrades)
  private playerStatMods: { [key: string]: number } = {
    damage: 0,
    defense: 0,
    health: 0,
    speed: 0,
    mana: 0
  };
  private partnerStatMods: { [key: string]: number } = {
    damage: 0,
    defense: 0,
    health: 0,
    speed: 0,
    mana: 0
  };
  
  // Base stats (for proper modifier calculation)
  private playerBaseStats = { maxHealth: 0, attackPower: 0, defense: 0 };
  private partnerBaseStats = { maxHealth: 0, attackPower: 0, defense: 0 };
  
  constructor(eventSystem: EventSystem, gameState: GameStateManager) {
    this.eventSystem = eventSystem;
    this.gameState = gameState;
    this.loadBackgrounds();
  }
  
  /**
   * Load background images
   */
  private loadBackgrounds(): void {
    const bg1 = new Image();
    bg1.src = './backgrounds/combat_background_1.png';
    bg1.onload = () => {
      this.backgroundImages[0] = bg1;
      this.checkBackgroundsLoaded();
    };
    
    const bg2 = new Image();
    bg2.src = './backgrounds/combat_background_2.png';
    bg2.onload = () => {
      this.backgroundImages[1] = bg2;
      this.checkBackgroundsLoaded();
    };
  }
  
  private checkBackgroundsLoaded(): void {
    if (this.backgroundImages[0] && this.backgroundImages[1]) {
      this.backgroundsLoaded = true;
      console.log('[CombatScene] Background images loaded');
    }
  }
  
  /**
   * Initialize and start combat with given configuration
   */
  public async start(config: CombatConfig): Promise<void> {
    console.log('[CombatScene] Starting combat with config:', config);
    this.config = config;
    this.isActive = true;
    this.currentWave = 1;
    this.hasSpawnedFirstWave = false;
    this.waveSpawning = true; // Prevent premature wave completion
    this.battleIntroComplete = false;
    
    // Create canvas
    this.createCanvas();
    
    // Initialize characters FIRST (applies passive stat mods)
    this.initializeCharacters();
    
    // Create UI AFTER (so stat mods are already calculated)
    this.createUI();
    
    // Play pre-combat dialogue if present
    if (config.preCombatDialogue && config.preCombatDialogue.length > 0) {
      await this.playPreCombatDialogue(config.preCombatDialogue);
    }
    
    // Start game loop
    this.lastFrameTime = performance.now();
    this.gameLoop();
    console.log('[CombatScene] Game loop started');
    
    // Start battle intro sequence
    console.log('[CombatScene] Starting battle intro...');
    this.playBattleIntro();
  }
  
  /**
   * Initialize Player and Partner characters
   */
  private initializeCharacters(): void {
    const playerState = this.gameState.getState().player;
    
    // Get roles from last raid config
    const lastRaidConfig = playerState?.lastRaidConfig;
    const playerRole = lastRaidConfig?.playerRole || 'Tank';
    const partnerRole = lastRaidConfig?.partnerRole || 'Ranged';
    
    // Role-based X positions:
    // Ranged: Farthest left (~100px)
    // Melee: Between Ranged and Tank (~200px)
    // Tank: ~1/3 from left (~300px)
    const roleXPositions: { [key: string]: number } = {
      'Ranged': 100,
      'Melee': 200,
      'Tank': 300
    };
    
    // Player is upscreen (higher Y = lower on canvas), Partner is downscreen (lower Y = higher on canvas)
    // Use canvas center as reference
    const centerY = this.canvas.height * this.centerLaneY;
    const playerY = centerY - 60;  // Upscreen (less Y)
    const partnerY = centerY + 60;  // Downscreen (more Y)
    
    // Start just inside screen left (will be set properly in intro)
    const startX = 80;
    
    // Create Player character
    this.player = new CombatCharacter({
      id: 'player',
      type: 'player',
      role: playerRole.toLowerCase() as 'tank' | 'carry',
      x: startX,
      y: playerY,
      lane: 0,
      maxHealth: 200, // PHASE 2 (was 150)
      attackPower: 30, // BALANCED (was 25)
      defense: 15,
      speed: 1.0,
      targetX: roleXPositions[playerRole] || 200,
      actualRole: playerRole
    });
    
    // Create Partner character
    this.partner = new CombatCharacter({
      id: 'partner',
      type: 'partner',
      role: partnerRole.toLowerCase() as 'tank' | 'carry',
      partnerId: this.config.partnerId,
      x: startX,
      y: partnerY,
      lane: 0,
      maxHealth: 200, // PHASE 2 (was 150)
      attackPower: 30, // BALANCED (was 25)
      defense: 15,
      speed: 1.0,
      targetX: roleXPositions[partnerRole] || 100,
      actualRole: partnerRole
    });
    
    // Set up attack callbacks
    if (this.player) {
      this.player.onRangedAttack = (attacker, target) => this.createProjectile(attacker, target);
      this.player.onMeleeAttack = (attacker, target) => this.createMeleeHit(attacker, target);
    }
    if (this.partner) {
      this.partner.onRangedAttack = (attacker, target) => this.createProjectile(attacker, target);
      this.partner.onMeleeAttack = (attacker, target) => this.createMeleeHit(attacker, target);
    }
    
    // Store base stats AFTER role modifiers are applied (for draft calculations)
    if (this.player) {
      this.playerBaseStats = {
        maxHealth: this.player.maxHealth,
        attackPower: this.player.attackPower,
        defense: this.player.defense
      };
    }
    if (this.partner) {
      this.partnerBaseStats = {
        maxHealth: this.partner.maxHealth,
        attackPower: this.partner.attackPower,
        defense: this.partner.defense
      };
    }
    
    // Apply loadout passives to stat modifiers
    this.applyLoadoutPassives();
    
    console.log('[CombatScene] Characters initialized:', {
      player: { role: playerRole, x: roleXPositions[playerRole], y: playerY, baseStats: this.playerBaseStats },
      partner: { role: partnerRole, x: roleXPositions[partnerRole], y: partnerY, baseStats: this.partnerBaseStats }
    });
  }
  
  /**
   * Apply initial loadout passives to stat modifiers
   */
  private applyLoadoutPassives(): void {
    console.log('[CombatScene] Applying loadout passives:', this.config.passiveIds);
    
    for (const passiveId of this.config.passiveIds) {
      const passive = getAbilityById(passiveId);
      if (!passive) {
        console.warn(`[CombatScene] Passive not found: ${passiveId}`);
        continue;
      }
      
      // Apply primary stat
      if (passive.primaryStat && passive.primaryStatMod) {
        const statName = passive.primaryStat.toLowerCase().replace(/_/g, '');
        // Map stat names to combat stat keys
        const statMap: { [key: string]: string } = {
          'damage': 'damage',
          'damagereduction': 'defense',
          'health': 'health',
          'speed': 'speed',
          'manageneration': 'mana'
        };
        const mappedStat = statMap[statName];
        if (mappedStat) {
          // Apply to both UI tracking and character statMods
          this.partnerStatMods[mappedStat] += passive.primaryStatMod * 100;
          if (this.partner) {
            this.partner.statMods[mappedStat] += passive.primaryStatMod * 100;
          }
          console.log(`[CombatScene] Applied ${passive.name} primary stat: ${mappedStat} +${passive.primaryStatMod * 100}%`);
        }
      }
      
      // Apply secondary stat
      if (passive.secondaryStat && passive.secondaryStatMod) {
        const statName = passive.secondaryStat.toLowerCase().replace(/_/g, '');
        const statMap: { [key: string]: string } = {
          'damage': 'damage',
          'damagereduction': 'defense',
          'health': 'health',
          'speed': 'speed',
          'manageneration': 'mana'
        };
        const mappedStat = statMap[statName];
        if (mappedStat) {
          // Apply to both UI tracking and character statMods
          this.partnerStatMods[mappedStat] += passive.secondaryStatMod * 100;
          if (this.partner) {
            this.partner.statMods[mappedStat] += passive.secondaryStatMod * 100;
          }
          console.log(`[CombatScene] Applied ${passive.name} secondary stat: ${mappedStat} +${passive.secondaryStatMod * 100}%`);
        }
      }
    }
    
    console.log('[CombatScene] Final stat mods:', {
      player: this.playerStatMods,
      partner: this.partnerStatMods,
      partnerCharacterMods: this.partner?.statMods
    });
  }
  
  /**
   * Play battle intro animation
   * - Spawn 30% of minions offscreen right
   * - Player/Partner start just inside screen left, run to positions
   * - Minions turn and charge
   * - Remaining 70% spawn and charge (horde effect)
   */
  private async playBattleIntro(): Promise<void> {
    console.log(`[CombatScene] Playing battle intro sequence for wave ${this.currentWave}...`);
    this.battleIntroComplete = false;
    
    // Reset camera position
    this.cameraX = 0;
    this.cameraY = 0;
    
    // Reset hasSpawnedFirstWave flag if needed
    if (this.currentWave > 1 && !this.hasSpawnedFirstWave) {
      console.log('[CombatScene] Resetting hasSpawnedFirstWave to true');
      this.hasSpawnedFirstWave = true;
    }
    
    // Spawn 30% of enemies just offscreen to the right
    const initialEnemyX = this.canvas.width + 100; // Just offscreen right
    this.spawnWaveStatic(initialEnemyX, 0.3); // 30% of wave
    
    // Set character starting positions (just inside screen left)
    const startX = 80; // Just inside left edge
    if (this.player) {
      this.player.x = startX;
    }
    if (this.partner) {
      this.partner.x = startX;
    }
    
    // PHASE 1: Characters run right to their positions (~30% into screen)
    console.log('[CombatScene] Intro Phase 1: Characters run to positions');
    const duration1 = 1000;
    const startTime1 = Date.now();
    
    await new Promise<void>(resolve => {
      const animateRunIn = () => {
        const elapsed = Date.now() - startTime1;
        const progress = Math.min(elapsed / duration1, 1.0);
        const eased = this.easeInOutCubic(progress);
        
        // Move characters to their target positions
        if (this.player && this.player.targetX) {
          this.player.x = startX + (this.player.targetX - startX) * eased;
        }
        if (this.partner && this.partner.targetX) {
          this.partner.x = startX + (this.partner.targetX - startX) * eased;
        }
        
        if (progress < 1.0) {
          requestAnimationFrame(animateRunIn);
        } else {
          resolve();
        }
      };
      animateRunIn();
    });
    
    // PHASE 2: Enemies turn, show !, then charge
    console.log('[CombatScene] Intro Phase 2: Enemies turn and charge');
    
    // Enemies turn to face left and show exclamation
    this.enemies.forEach(enemy => {
      enemy.turnToFaceLeft();
      enemy.showExclamation();
    });
    
    // Wait for exclamation
    await this.wait(500);
    
    // Activate first wave of enemies
    this.enemies.forEach(enemy => {
      enemy.startMoving();
    });
    
    // Spawn remaining 70% of enemies offscreen right (horde effect)
    this.spawnWaveHorde(0.7);
    
    // Mark intro as complete and wave spawning as done
    this.battleIntroComplete = true;
    this.waveSpawning = false;
    console.log(`[CombatScene] Battle intro complete for wave ${this.currentWave}! Enemies: ${this.enemies.length}, waveSpawning: ${this.waveSpawning}`);
  }
  
  /**
   * Create a projectile for ranged attack
   */
  private createProjectile(attacker: CombatCharacter, target: any): void {
    const projectile: Projectile = {
      x: attacker.x,
      y: attacker.y,
      targetX: target.x,
      targetY: target.y,
      speed: 16, // 2x faster (was 8)
      damage: attacker.attackPower,
      target: target
    };
    this.projectiles.push(projectile);
  }
  
  /**
   * Create a melee hit effect
   */
  private createMeleeHit(attacker: CombatCharacter, target: any): void {
    const effect: MeleeHitEffect = {
      x: target.x,
      y: target.y,
      endTime: Date.now() + 200, // 200ms shake
      intensity: 5
    };
    this.effects.push(effect);
  }
  
  /**
   * Stop combat and clean up
   */
  public stop(): void {
    console.log('[CombatScene] Stopping combat');
    this.isActive = false;
    
    if (this.container && this.container.parentNode) {
      this.container.parentNode.removeChild(this.container);
    }
  }
  
  /**
   * Create canvas for rendering combat
   */
  private createCanvas(): void {
    this.container = document.createElement('div');
    this.container.id = 'combat-scene-container';
    this.container.className = 'combat-scene-container';
    
    this.canvas = document.createElement('canvas');
    this.canvas.id = 'combat-canvas';
    this.canvas.className = 'combat-canvas';
    
    // Set canvas size
    this.resizeCanvas();
    window.addEventListener('resize', () => this.resizeCanvas());
    
    this.ctx = this.canvas.getContext('2d')!;
    
    this.container.appendChild(this.canvas);
    document.body.appendChild(this.container);
  }
  
  /**
   * Resize canvas to fit screen
   */
  private resizeCanvas(): void {
    if (!this.canvas) return;
    
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }
  
  /**
   * Create combat UI (top bar, bottom bar with ultimates/passives)
   */
  private createUI(): void {
    const uiContainer = document.createElement('div');
    uiContainer.className = 'combat-ui-container';
    uiContainer.innerHTML = `
      <!-- Top Bar (Minimal) -->
      <div class="combat-top-bar">
        <div class="combat-wave-info">Wave ${this.currentWave}/${this.config.maxWaves || '∞'}</div>
        <div class="combat-settings-btn">
          <span class="material-icons">settings</span>
        </div>
      </div>
      
      <!-- Bottom Bar (Thumb Zone) - Redesigned -->
      <div class="combat-bottom-bar">
        <!-- Player Box -->
        <div class="combat-character-box" data-character="player">
          <div class="combat-character-header">
            <img src="./player_profile_placeholder.png" alt="YOU" class="combat-character-portrait" />
            <div class="combat-character-info">
              <div class="combat-character-name">YOU</div>
              <div class="combat-character-ultimate">
                <div class="combat-ultimate-icon">
                  <span class="material-icons">auto_awesome</span>
                </div>
                <div class="combat-ultimate-details">
                  <div class="combat-ultimate-name">Ultimate</div>
                  <div class="combat-ultimate-progress">
                    <div class="combat-ultimate-fill" style="width: 0%"></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div class="combat-stat-modifiers">
            ${this.renderStatModifiers('player')}
          </div>
        </div>
        
        <!-- Partner Box -->
        <div class="combat-character-box" data-character="partner">
          <div class="combat-character-header">
            <img src="${this.getPartnerHeadshot()}" alt="${this.getPartnerName()}" class="combat-character-portrait" />
            <div class="combat-character-info">
              <div class="combat-character-name">${this.getPartnerName()}</div>
              <div class="combat-character-ultimate">
                <div class="combat-ultimate-icon">
                  <img src="${this.getPartnerUltimateIcon()}" alt="${this.getPartnerUltimateName()}" />
                </div>
                <div class="combat-ultimate-details">
                  <div class="combat-ultimate-name">${this.getPartnerUltimateName()}</div>
                  <div class="combat-ultimate-progress">
                    <div class="combat-ultimate-fill" style="width: 0%"></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div class="combat-stat-modifiers">
            ${this.renderStatModifiers('partner')}
          </div>
        </div>
      </div>
    `;
    
    this.container.appendChild(uiContainer);
    
    // Attach event listeners
    this.attachUIListeners(uiContainer);
  }
  
  /**
   * Get partner headshot image
   */
  private getPartnerHeadshot(): string {
    const partnerId = this.config.partnerId;
    return `./characters/${partnerId}_profile_headshot.png`;
  }
  
  /**
   * Get partner name
   */
  private getPartnerName(): string {
    const partnerNames: Record<string, string> = {
      'zephyr': 'Zephyr',
      'kai': 'Kai',
      'n': 'N'
    };
    return partnerNames[this.config.partnerId] || 'Partner';
  }
  
  /**
   * Get partner ultimate icon
   */
  private getPartnerUltimateIcon(): string {
    const ultimateId = this.config.ultimateId;
    const ultimate = getAbilityById(ultimateId);
    if (ultimate && ultimate.icon) {
      return `./memories/${ultimate.icon}`;
    }
    return './memories/placeholder_icon.png';
  }
  
  /**
   * Get partner ultimate name
   */
  private getPartnerUltimateName(): string {
    const ultimateId = this.config.ultimateId;
    const ultimate = getAbilityById(ultimateId);
    if (ultimate && ultimate.name) {
      return ultimate.name;
    }
    return 'Ultimate';
  }
  
  /**
   * Render stat modifiers (5 icons with +X% badges)
   */
  private renderStatModifiers(character: 'player' | 'partner'): string {
    const stats = [
      { icon: 'swords', label: 'DMG', value: this.calculateStatMod('damage', character) },
      { icon: 'shield', label: 'DEF', value: this.calculateStatMod('defense', character) },
      { icon: 'favorite', label: 'HP', value: this.calculateStatMod('health', character) },
      { icon: 'directions_run', label: 'SPD', value: this.calculateStatMod('speed', character) },
      { icon: 'bolt', label: 'MANA', value: this.calculateStatMod('mana', character) }
    ];
    
    return stats.map(stat => `
      <div class="combat-stat-mod">
        <span class="material-symbols-outlined">${stat.icon}</span>
        <div class="combat-stat-badge">${stat.value > 0 ? `+${stat.value}%` : '+0%'}</div>
      </div>
    `).join('');
  }
  
  /**
   * Calculate stat modifier percentage
   */
  private calculateStatMod(stat: string, character: string): number {
    if (character === 'player') {
      return this.playerStatMods[stat] || 0;
    } else {
      return this.partnerStatMods[stat] || 0;
    }
  }
  
  /**
   * Attach event listeners to UI elements
   */
  private attachUIListeners(uiContainer: HTMLElement): void {
    // Character boxes (clickable for ultimates)
    const characterBoxes = uiContainer.querySelectorAll('.combat-character-box');
    characterBoxes.forEach(box => {
      box.addEventListener('click', () => {
        const character = box.getAttribute('data-character');
        this.triggerUltimate(character as 'player' | 'partner');
      });
    });
  }
  
  /**
   * Trigger ultimate ability
   */
  private async triggerUltimate(character: 'player' | 'partner'): Promise<void> {
    if (this.ultimateActive) return; // Already playing an ultimate
    
    const activeCharacter = character === 'player' ? this.player : this.partner;
    if (!activeCharacter || activeCharacter.mana < activeCharacter.maxMana) return;
    
    console.log(`[CombatScene] Triggering ultimate for ${character}`);
    this.ultimateActive = true;
    this.eventSystem.emit('combat:ultimate_triggered', { character });
    
    // Pause combat
    this.pause();
    
    // Play cutscene
    await this.playUltimateCutscene(activeCharacter);
    
    // Execute ultimate effect
    this.executeUltimate(activeCharacter);
    
    // Resume combat
    this.ultimateActive = false;
    this.resume();
  }
  
  /**
   * Play ultimate cutscene (zoom, pause, dialogue)
   */
  private async playUltimateCutscene(character: CombatCharacter): Promise<void> {
    // Dim screen
    const overlay = document.createElement('div');
    overlay.className = 'combat-ultimate-overlay';
    overlay.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0, 0, 0, 0.5);
      z-index: 9999;
      animation: fadeIn 0.2s ease;
    `;
    document.body.appendChild(overlay);
    
    // Zoom camera on character
    const targetZoom = 1.5;
    const zoomDuration = 300;
    const startZoom = this.cameraZoom;
    const startTime = Date.now();
    
    await new Promise<void>(resolve => {
      const animateZoom = () => {
        const elapsed = Date.now() - startTime;
        const progress = Math.min(elapsed / zoomDuration, 1.0);
        const eased = this.easeInOutCubic(progress);
        
        this.cameraZoom = startZoom + (targetZoom - startZoom) * eased;
        
        // Center on character
        this.cameraX = character.x - this.canvas.width / 2 / this.cameraZoom;
        this.cameraY = character.y - this.canvas.height / 2 / this.cameraZoom;
        
        if (progress < 1.0) {
          requestAnimationFrame(animateZoom);
        } else {
          resolve();
        }
      };
      animateZoom();
    });
    
    // Show "ULTIMATE!" text
    const ultimateText = document.createElement('div');
    ultimateText.className = 'combat-ultimate-text';
    ultimateText.textContent = 'ULTIMATE!';
    ultimateText.style.cssText = `
      position: fixed;
      top: 30%;
      left: 50%;
      transform: translateX(-50%);
      font-size: 64px;
      font-weight: 900;
      color: #FFD700;
      text-shadow: 0 0 30px rgba(255, 215, 0, 0.8);
      z-index: 10000;
      animation: ultimatePulse 0.5s ease;
    `;
    document.body.appendChild(ultimateText);
    
    // Wait for effect
    await this.wait(800);
    
    // Clean up
    ultimateText.remove();
    overlay.remove();
    
    // Zoom back out
    await new Promise<void>(resolve => {
      const startTime2 = Date.now();
      const animateZoomOut = () => {
        const elapsed = Date.now() - startTime2;
        const progress = Math.min(elapsed / 200, 1.0);
        const eased = this.easeInOutCubic(progress);
        
        this.cameraZoom = targetZoom + (1.0 - targetZoom) * eased;
        this.cameraX = 0;
        this.cameraY = 0;
        
        if (progress < 1.0) {
          requestAnimationFrame(animateZoomOut);
        } else {
          resolve();
        }
      };
      animateZoomOut();
    });
  }
  
  /**
   * Execute ultimate effect (damage enemies)
   */
  private executeUltimate(character: CombatCharacter): void {
    // Reset mana
    character.useUltimate();
    
    // Damage all enemies with AOE
    const baseDamage = character.attackPower * 3;
    this.enemies.forEach(enemy => {
      const damage = baseDamage + Math.random() * baseDamage * 0.5;
      enemy.takeDamage(damage);
    });
    
    // Screen shake effect
    this.screenShake(15, 500);
    
    // Flash effect
    const flash = document.createElement('div');
    flash.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(255, 255, 255, 0.8);
      z-index: 9998;
      pointer-events: none;
      animation: flashFade 0.3s ease;
    `;
    document.body.appendChild(flash);
    setTimeout(() => flash.remove(), 300);
  }
  
  /**
   * Screen shake effect
   */
  private screenShake(intensity: number, duration: number): void {
    const startTime = Date.now();
    const originalX = this.cameraX;
    const originalY = this.cameraY;
    
    const shake = () => {
      const elapsed = Date.now() - startTime;
      if (elapsed > duration) {
        this.cameraX = originalX;
        this.cameraY = originalY;
        return;
      }
      
      const progress = elapsed / duration;
      const currentIntensity = intensity * (1 - progress);
      
      this.cameraX = originalX + (Math.random() - 0.5) * currentIntensity;
      this.cameraY = originalY + (Math.random() - 0.5) * currentIntensity;
      
      requestAnimationFrame(shake);
    };
    
    shake();
  }
  
  /**
   * Easing function for smooth animations
   */
  private easeInOutCubic(t: number): number {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }
  
  /**
   * Wait helper
   */
  private wait(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
  
  /**
   * Toggle combat setting
   */
  private toggleSetting(setting: 'auto' | 'speed'): void {
    console.log(`[CombatScene] Toggling setting: ${setting}`);
    // TODO: Implement settings
  }
  
  /**
   * Main game loop
   */
  private gameLoop = (): void => {
    if (!this.isActive) return;
    
    const currentTime = performance.now();
    const deltaTime = (currentTime - this.lastFrameTime) * this.timeScale;
    this.lastFrameTime = currentTime;
    
    // Debug: Log occasionally
    if (Math.random() < 0.005) { // ~0.5% chance
      console.log(`[CombatScene] gameLoop - isPaused: ${this.isPaused}, battleIntroComplete: ${this.battleIntroComplete}, deltaTime: ${deltaTime.toFixed(2)}ms`);
    }
    
    if (!this.isPaused) {
      this.update(deltaTime);
    } else {
      console.log(`[CombatScene] Game loop paused`);
    }
    
    this.render();
    
    requestAnimationFrame(this.gameLoop);
  }
  
  /**
   * Update game state
   */
  private update(deltaTime: number): void {
    // Debug: Log update cycle occasionally
    if (Math.random() < 0.01) { // 1% chance = ~1 log per second at 60fps
      console.log(`[CombatScene] update() - Player: ${this.player ? `HP ${this.player.health.toFixed(0)}/${this.player.maxHealth}, dead:${this.player.isDead}` : 'null'}, Partner: ${this.partner ? `HP ${this.partner.health.toFixed(0)}/${this.partner.maxHealth}, dead:${this.partner.isDead}` : 'null'}, Enemies: ${this.enemies.length}`);
    }
    
    // Update characters
    if (this.player && !this.player.isDead) {
      this.player.update(deltaTime, this.enemies);
    } else if (this.player && this.player.isDead) {
      // Only log once when player dies
      if (Math.random() < 0.01) {
        console.log(`[CombatScene] Player is dead`);
      }
    } else {
      console.error(`[CombatScene] Player is NULL!`);
    }
    
    if (this.partner && !this.partner.isDead) {
      this.partner.update(deltaTime, this.enemies);
    } else if (this.partner && this.partner.isDead) {
      // Only log once when partner dies
      if (Math.random() < 0.01) {
        console.log(`[CombatScene] Partner is dead`);
      }
    } else {
      console.error(`[CombatScene] Partner is NULL!`);
    }
    
    // Update UI (mana bars)
    this.updateUIBars();
    
    // Update enemies
    const aliveEnemiesBefore = this.enemies.length;
    this.enemies = this.enemies.filter(enemy => {
      if (enemy.isDead) return false;
      enemy.update(deltaTime, this.player, this.partner);
      return true;
    });
    
    // Log enemy count changes
    if (this.enemies.length !== aliveEnemiesBefore && this.enemies.length < 5) {
      console.log(`[CombatScene] Enemies alive: ${this.enemies.length} (was ${aliveEnemiesBefore})`);
    }
    
    // Update passives (demo: trigger randomly)
    this.updatePassives();
    
    // Update projectiles
    this.projectiles = this.projectiles.filter(projectile => {
      // Remove if target is dead
      if (projectile.target && projectile.target.isDead) {
        return false;
      }
      
      // Move projectile towards target
      const dx = projectile.targetX - projectile.x;
      const dy = projectile.targetY - projectile.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      
      if (dist < projectile.speed) {
        // Hit target - create impact VFX and deal damage simultaneously
        if (projectile.target && !projectile.target.isDead) {
          // Create impact effect at target location
          this.projectileImpacts.push({
            x: projectile.target.x,
            y: projectile.target.y,
            endTime: Date.now() + 200, // 200ms impact effect
            radius: 20
          });
          
          // Deal damage
          projectile.target.takeDamage(projectile.damage);
          
          // Update UI bars immediately
          this.updateUIBars();
        }
        return false; // Remove projectile on hit
      }
      
      // Move projectile
      projectile.x += (dx / dist) * projectile.speed;
      projectile.y += (dy / dist) * projectile.speed;
      
      return true; // Keep projectile
    });
    
    // Clean up expired effects
    this.effects = this.effects.filter(effect => Date.now() < effect.endTime);
    this.projectileImpacts = this.projectileImpacts.filter(impact => Date.now() < impact.endTime);
    
    // Check wave completion (only after first wave has started)
    if (this.hasSpawnedFirstWave && this.enemies.length === 0 && !this.waveSpawning) {
      console.log(`[CombatScene] Wave ${this.currentWave} complete - all enemies defeated!`);
      this.handleWaveComplete();
    }
    
    // Check for game over
    if (this.player?.isDead && this.partner?.isDead) {
      this.handleDefeat();
    }
  }
  
  /**
   * Update passive abilities (proc effects)
   */
  private updatePassives(): void {
    // Demo: Trigger passive procs randomly every few seconds
    const now = Date.now();
    if (now - this.lastPassiveProcTime > 5000) {
      // Random chance to proc a passive
      if (Math.random() < 0.3 && this.config.passiveIds.length > 0) {
        const randomIndex = Math.floor(Math.random() * Math.min(5, this.config.passiveIds.length));
        const passiveId = this.config.passiveIds[randomIndex];
        
        if (passiveId) {
          this.triggerPassiveProc(randomIndex);
          this.lastPassiveProcTime = now;
        }
      }
    }
  }
  
  /**
   * Trigger a passive proc visual effect
   */
  private triggerPassiveProc(slotIndex: number): void {
    const container = this.container?.querySelector('.combat-ui-container');
    if (!container) return;
    
    const slot = container.querySelector(`.combat-passive-slot[data-slot="${slotIndex}"]`);
    if (slot) {
      // Add proc animation class
      slot.classList.add('combat-passive-slot-proc');
      
      // Remove after animation completes
      setTimeout(() => {
        slot.classList.remove('combat-passive-slot-proc');
      }, 500);
      
      console.log(`[CombatScene] Passive ${slotIndex} proc!`);
    }
  }
  
  /**
   * Update UI bars (mana, health)
   */
  private updateUIBars(): void {
    const container = this.container?.querySelector('.combat-ui-container');
    if (!container) {
      console.warn('[CombatScene] updateUIBars: combat-ui-container not found');
      return;
    }
    
    // Update player ultimate progress
    if (this.player) {
      const playerBox = container.querySelector('[data-character="player"]');
      if (playerBox) {
        const fill = playerBox.querySelector('.combat-ultimate-fill') as HTMLElement;
        const progress = (this.player.mana / this.player.maxMana) * 100;
        if (fill) {
          fill.style.width = `${progress}%`;
          // Debug log (only when there's actual progress)
          if (progress > 0 && Math.floor(progress) % 10 === 0) {
            console.log(`[CombatScene] Player mana bar updated: ${progress.toFixed(1)}%`);
          }
        } else {
          console.warn('[CombatScene] updateUIBars: player .combat-ultimate-fill not found');
        }
        
        // Add "ready" class if ultimate is ready
        if (this.player.mana >= this.player.maxMana) {
          playerBox.classList.add('combat-character-box-ready');
        } else {
          playerBox.classList.remove('combat-character-box-ready');
        }
      } else {
        console.warn('[CombatScene] updateUIBars: player character box not found');
      }
    }
    
    // Update partner ultimate progress
    if (this.partner) {
      const partnerBox = container.querySelector('[data-character="partner"]');
      if (partnerBox) {
        const fill = partnerBox.querySelector('.combat-ultimate-fill') as HTMLElement;
        const progress = (this.partner.mana / this.partner.maxMana) * 100;
        if (fill) {
          fill.style.width = `${progress}%`;
          // Debug log (only when there's actual progress)
          if (progress > 0 && Math.floor(progress) % 10 === 0) {
            console.log(`[CombatScene] Partner mana bar updated: ${progress.toFixed(1)}%`);
          }
        } else {
          console.warn('[CombatScene] updateUIBars: partner .combat-ultimate-fill not found');
        }
        
        // Add "ready" class if ultimate is ready
        if (this.partner.mana >= this.partner.maxMana) {
          partnerBox.classList.add('combat-character-box-ready');
        } else {
          partnerBox.classList.remove('combat-character-box-ready');
        }
      } else {
        console.warn('[CombatScene] updateUIBars: partner character box not found');
      }
    }
  }
  
  /**
   * Spawn wave enemies in static formation (for intro)
   */
  private spawnWaveStatic(startX: number, percentage: number): void {
    console.log(`[CombatScene] Spawning ${percentage * 100}% of wave ${this.currentWave} in static formation`);
    // Don't set waveSpawning here - it's set in selectDraftCard or start()
    this.hasSpawnedFirstWave = true;
    
    // Update UI
    const waveInfo = this.container?.querySelector('.combat-wave-info');
    if (waveInfo) {
      waveInfo.textContent = `Wave ${this.currentWave}/${this.config.maxWaves || '∞'}`;
    }
    
    // Calculate enemy count
    const baseCount = 8;
    const waveMultiplier = 1 + (this.currentWave - 1) * 0.25; // PHASE 2 (was 0.3)
    const totalEnemyCount = Math.floor(baseCount * waveMultiplier);
    const enemyCount = Math.floor(totalEnemyCount * percentage);
    
    // Spawn enemies in single lane with depth variation
    const centerY = this.canvas.height * this.centerLaneY;
    
    for (let i = 0; i < enemyCount; i++) {
      // Vary Y position for depth effect (±80px from center)
      const depthOffset = (Math.random() - 0.5) * 160;
      const enemyY = centerY + depthOffset;
      
      // Vary X position for formation
      const offsetX = Math.random() * 150;
      
      // Determine enemy type
      let type: 'grunt' | 'elite' | 'boss' = 'grunt';
      const rand = Math.random();
      if (rand < 0.1 && this.currentWave >= 3) {
        type = 'boss';
      } else if (rand < 0.3) {
        type = 'elite';
      }
      
      const enemy = new Enemy({
        type,
        wave: this.currentWave,
        x: startX + offsetX,
        y: enemyY,
        lane: 0
      });
      
      // Mark as static (not moving yet) and facing right
      enemy.isStatic = true;
      enemy.facingLeft = false; // Facing right during intro
      
      this.enemies.push(enemy);
    }
    
    // Don't set waveSpawning to false here - let playBattleIntro handle it
    console.log(`[CombatScene] Spawned ${enemyCount} static enemies at X=${startX}`);
  }
  
  /**
   * Spawn remaining enemies offscreen as horde
   */
  private spawnWaveHorde(percentage: number): void {
    console.log(`[CombatScene] Spawning ${percentage * 100}% of wave ${this.currentWave} as horde`);
    
    // Calculate enemy count
    const baseCount = 8;
    const waveMultiplier = 1 + (this.currentWave - 1) * 0.25; // PHASE 2 (was 0.3)
    const totalEnemyCount = Math.floor(baseCount * waveMultiplier);
    const enemyCount = Math.floor(totalEnemyCount * percentage);
    
    // Spawn enemies in single lane with staggered timing
    const centerY = this.canvas.height * this.centerLaneY;
    const spawnX = this.canvas.width + 200; // Spawn offscreen right
    let spawnDelay = 0;
    
    console.log(`[CombatScene] Spawning ${enemyCount} horde enemies`);
    
    for (let i = 0; i < enemyCount; i++) {
      setTimeout(() => {
        // Vary Y position for depth effect
        const depthOffset = (Math.random() - 0.5) * 160;
        const enemyY = centerY + depthOffset;
        
        // Vary X position
        const offsetX = Math.random() * 200;
        
        // Determine enemy type
        let type: 'grunt' | 'elite' | 'boss' = 'grunt';
        const rand = Math.random();
        if (rand < 0.1 && this.currentWave >= 3) {
          type = 'boss';
        } else if (rand < 0.3) {
          type = 'elite';
        }
        
        const enemy = new Enemy({
          type,
          wave: this.currentWave,
          x: spawnX + offsetX,
          y: enemyY,
          lane: 0
        });
        
        this.enemies.push(enemy);
      }, spawnDelay);
      
      spawnDelay += 200 + Math.random() * 300; // Random stagger for horde effect
    }
  }
  
  /**
   * Spawn a wave of enemies (for subsequent waves after intro)
   */
  private spawnWave(): void {
    console.log(`[CombatScene] spawnWave() called. Current wave: ${this.currentWave}, waveSpawning: ${this.waveSpawning}`);
    
    if (this.waveSpawning) {
      console.log('[CombatScene] Already spawning a wave, returning');
      return;
    }
    
    console.log(`[CombatScene] Spawning wave ${this.currentWave}`);
    this.waveSpawning = true;
    this.waveStartTime = Date.now();
    
    // Update UI
    const waveInfo = this.container?.querySelector('.combat-wave-info');
    if (waveInfo) {
      waveInfo.textContent = `Wave ${this.currentWave}/${this.config.maxWaves || '∞'}`;
    }
    
    // Calculate enemy count
    const baseCount = 8;
    const waveMultiplier = 1 + (this.currentWave - 1) * 0.25; // PHASE 2 (was 0.3)
    const enemyCount = Math.floor(baseCount * waveMultiplier);
    
    // Spawn enemies in single lane with staggered timing
    const centerY = this.canvas.height * this.centerLaneY;
    const spawnX = this.canvas.width + 200; // Spawn offscreen right
    let spawnDelay = 0;
    
    console.log(`[CombatScene] Spawning ${enemyCount} enemies`);
    
    for (let i = 0; i < enemyCount; i++) {
      setTimeout(() => {
        // Vary Y position for depth effect
        const depthOffset = (Math.random() - 0.5) * 160;
        const enemyY = centerY + depthOffset;
        
        // Vary X position
        const offsetX = Math.random() * 100;
        
        // Determine enemy type
        let type: 'grunt' | 'elite' | 'boss' = 'grunt';
        const rand = Math.random();
        if (rand < 0.1 && this.currentWave >= 3) {
          type = 'boss';
        } else if (rand < 0.3) {
          type = 'elite';
        }
        
        const enemy = new Enemy({
          type,
          wave: this.currentWave,
          x: spawnX + offsetX,
          y: enemyY,
          lane: 0
        });
        
        this.enemies.push(enemy);
        
        // Mark wave spawning as complete after last enemy
        if (i === enemyCount - 1) {
          this.waveSpawning = false;
        }
      }, spawnDelay);
      
      spawnDelay += 300 + Math.random() * 200;
    }
  }
  
  /**
   * Handle wave completion
   */
  private async handleWaveComplete(): Promise<void> {
    console.log(`[CombatScene] Wave ${this.currentWave} complete!`);
    console.log(`[CombatScene] battleIntroComplete: ${this.battleIntroComplete}, hasSpawnedFirstWave: ${this.hasSpawnedFirstWave}`);
    console.log(`[CombatScene] Enemies left: ${this.enemies.length}, waveSpawning: ${this.waveSpawning}`);
    
    // Check mid-combat dialogue triggers (must await!)
    await this.checkMidCombatDialogue();
    
    // Check if we've reached max waves (victory)
    if (this.config.maxWaves && this.currentWave >= this.config.maxWaves) {
      this.handleVictory();
      return;
    }
    
    // Show draft screen for upgrades
    this.pause();
    console.log('[CombatScene] Showing draft screen');
    this.showDraftScreen();
  }
  
  /**
   * Show draft screen for selecting upgrades
   */
  private showDraftScreen(): void {
    const draftOverlay = document.createElement('div');
    draftOverlay.className = 'combat-draft-overlay';
    draftOverlay.innerHTML = `
      <div class="combat-draft-container">
        <div class="combat-draft-title">CHOOSE YOUR UPGRADE</div>
        <div class="combat-draft-subtitle">Wave ${this.currentWave} Complete!</div>
        
        <div class="combat-draft-cards" id="combat-draft-cards">
          ${this.generateDraftCards()}
        </div>
      </div>
    `;
    
    document.body.appendChild(draftOverlay);
    
    // Attach event listeners to cards
    const cards = draftOverlay.querySelectorAll('.combat-draft-card');
    cards.forEach((card) => {
      card.addEventListener('click', () => {
        this.selectDraftCard(card as HTMLElement);
        draftOverlay.remove();
      });
    });
  }
  
  /**
   * Generate draft card HTML (stat upgrades only)
   */
  private generateDraftCards(): string {
    // Generate 3 random upgrade cards
    const cards: string[] = [];
    
    // Randomly determine card types (0 = Partner x2, 1 = Player x2, 2 = Combo)
    const cardTypes = [
      Math.floor(Math.random() * 3),
      Math.floor(Math.random() * 3),
      Math.floor(Math.random() * 3)
    ];
    
    const statUpgrades = [
      { name: 'Health Boost', desc: '+30% HP', icon: 'favorite', stat: 'health', value: 30 },
      { name: 'Damage Up', desc: '+25% DMG', icon: 'swords', stat: 'damage', value: 25 },
      { name: 'Defense Up', desc: '+20% DEF', icon: 'shield', stat: 'defense', value: 20 },
      { name: 'Speed Boost', desc: '+30% SPD', icon: 'directions_run', stat: 'speed', value: 30 },
      { name: 'Mana Surge', desc: '+50% MANA', icon: 'bolt', stat: 'mana', value: 50 }
    ];
    
    cardTypes.forEach(type => {
      // Randomly select stats for this card
      const stat1 = statUpgrades[Math.floor(Math.random() * statUpgrades.length)];
      const stat2 = statUpgrades[Math.floor(Math.random() * statUpgrades.length)];
      
      let cardHTML = '';
      
      if (type === 0) {
        // Partner stat upgrades x2
        cardHTML = `
          <div class="combat-draft-card" data-type="partner" data-stat1="${stat1.stat}" data-value1="${stat1.value}" data-stat2="${stat2.stat}" data-value2="${stat2.value}">
            <div class="combat-draft-card-header partner-card">Partner Stats</div>
            <div class="combat-draft-card-body">
              <div class="combat-draft-upgrade">
                <span class="material-symbols-outlined">${stat1.icon}</span>
                <div>
                  <div class="combat-upgrade-name">${stat1.name}</div>
                  <div class="combat-upgrade-desc">${stat1.desc}</div>
                </div>
              </div>
              <div class="combat-draft-upgrade">
                <span class="material-symbols-outlined">${stat2.icon}</span>
                <div>
                  <div class="combat-upgrade-name">${stat2.name}</div>
                  <div class="combat-upgrade-desc">${stat2.desc}</div>
                </div>
              </div>
            </div>
            <div class="combat-draft-card-footer">Partner Power Up!</div>
          </div>
        `;
      } else if (type === 1) {
        // Player stat upgrades x2
        cardHTML = `
          <div class="combat-draft-card" data-type="player" data-stat1="${stat1.stat}" data-value1="${stat1.value}" data-stat2="${stat2.stat}" data-value2="${stat2.value}">
            <div class="combat-draft-card-header player-card">Player Stats</div>
            <div class="combat-draft-card-body">
              <div class="combat-draft-upgrade">
                <span class="material-symbols-outlined">${stat1.icon}</span>
                <div>
                  <div class="combat-upgrade-name">${stat1.name}</div>
                  <div class="combat-upgrade-desc">${stat1.desc}</div>
                </div>
              </div>
              <div class="combat-draft-upgrade">
                <span class="material-symbols-outlined">${stat2.icon}</span>
                <div>
                  <div class="combat-upgrade-name">${stat2.name}</div>
                  <div class="combat-upgrade-desc">${stat2.desc}</div>
                </div>
              </div>
            </div>
            <div class="combat-draft-card-footer">Player Power Up!</div>
          </div>
        `;
      } else {
        // Combo: Player stat + Partner stat
        cardHTML = `
          <div class="combat-draft-card" data-type="combo" data-player-stat="${stat1.stat}" data-player-value="${stat1.value}" data-partner-stat="${stat2.stat}" data-partner-value="${stat2.value}">
            <div class="combat-draft-card-header combo-card">Combo Stats</div>
            <div class="combat-draft-card-body">
              <div class="combat-draft-upgrade">
                <span class="material-symbols-outlined">${stat1.icon}</span>
                <div>
                  <div class="combat-upgrade-name">Player: ${stat1.name}</div>
                  <div class="combat-upgrade-desc">${stat1.desc}</div>
                </div>
              </div>
              <div class="combat-draft-upgrade">
                <span class="material-symbols-outlined">${stat2.icon}</span>
                <div>
                  <div class="combat-upgrade-name">Partner: ${stat2.name}</div>
                  <div class="combat-upgrade-desc">${stat2.desc}</div>
                </div>
              </div>
            </div>
            <div class="combat-draft-card-footer">Balanced Boost!</div>
          </div>
        `;
      }
      
      cards.push(cardHTML);
    });
    
    return cards.join('');
  }
  
  /**
   * Select a draft card and apply upgrades
   */
  private selectDraftCard(cardElement: HTMLElement): void {
    console.log(`[CombatScene] Selected draft card`);
    
    const cardType = cardElement.getAttribute('data-type');
    
    if (cardType === 'partner') {
      // Partner x2 upgrades
      const stat1 = cardElement.getAttribute('data-stat1');
      const value1 = parseInt(cardElement.getAttribute('data-value1') || '0');
      const stat2 = cardElement.getAttribute('data-stat2');
      const value2 = parseInt(cardElement.getAttribute('data-value2') || '0');
      
      if (stat1) this.partnerStatMods[stat1] += value1;
      if (stat2) this.partnerStatMods[stat2] += value2;
    } else if (cardType === 'player') {
      // Player x2 upgrades
      const stat1 = cardElement.getAttribute('data-stat1');
      const value1 = parseInt(cardElement.getAttribute('data-value1') || '0');
      const stat2 = cardElement.getAttribute('data-stat2');
      const value2 = parseInt(cardElement.getAttribute('data-value2') || '0');
      
      if (stat1) this.playerStatMods[stat1] += value1;
      if (stat2) this.playerStatMods[stat2] += value2;
    } else if (cardType === 'combo') {
      // Combo: Player + Partner
      const playerStat = cardElement.getAttribute('data-player-stat');
      const playerValue = parseInt(cardElement.getAttribute('data-player-value') || '0');
      const partnerStat = cardElement.getAttribute('data-partner-stat');
      const partnerValue = parseInt(cardElement.getAttribute('data-partner-value') || '0');
      
      if (playerStat) this.playerStatMods[playerStat] += playerValue;
      if (partnerStat) this.partnerStatMods[partnerStat] += partnerValue;
    }
    
    // Apply stat boosts to characters
    this.applyStatBoosts();
    
    // Update UI to show new stat modifiers
    this.updateUIStatModifiers();
    
    // Increment wave
    this.currentWave++;
    console.log(`[CombatScene] Draft complete. Starting wave ${this.currentWave}`);
    
    // Set flags to prevent premature wave completion
    this.waveSpawning = true;
    this.battleIntroComplete = false;
    
    // Resume game loop
    this.resume();
    
    // Play battle intro for next wave after brief delay (for visual transition)
    setTimeout(() => {
      console.log(`[CombatScene] Calling playBattleIntro for wave ${this.currentWave}`);
      this.playBattleIntro();
    }, 500);
  }
  
  /**
   * Apply stat boosts to characters (FIXED: uses base stats for proper additive stacking)
   */
  private applyStatBoosts(): void {
    // Apply to player
    if (this.player) {
      const healthMod = 1 + (this.playerStatMods.health / 100);
      const damageMod = 1 + (this.playerStatMods.damage / 100);
      const defenseMod = 1 + (this.playerStatMods.defense / 100);
      
      // Calculate from BASE stats (not current) for proper additive stacking
      this.player.maxHealth = this.playerBaseStats.maxHealth * healthMod;
      this.player.health = this.player.maxHealth; // Heal to full
      this.player.attackPower = this.playerBaseStats.attackPower * damageMod;
      this.player.defense = this.playerBaseStats.defense * defenseMod;
      
      console.log(`[CombatScene] Player stats after boost: HP ${this.player.maxHealth.toFixed(0)}, ATK ${this.player.attackPower.toFixed(1)}, Mods: ${JSON.stringify(this.playerStatMods)}`);
    }
    
    // Apply to partner
    if (this.partner) {
      const healthMod = 1 + (this.partnerStatMods.health / 100);
      const damageMod = 1 + (this.partnerStatMods.damage / 100);
      const defenseMod = 1 + (this.partnerStatMods.defense / 100);
      
      // Calculate from BASE stats (not current) for proper additive stacking
      this.partner.maxHealth = this.partnerBaseStats.maxHealth * healthMod;
      this.partner.health = this.partner.maxHealth; // Heal to full
      this.partner.attackPower = this.partnerBaseStats.attackPower * damageMod;
      this.partner.defense = this.partnerBaseStats.defense * defenseMod;
      
      console.log(`[CombatScene] Partner stats after boost: HP ${this.partner.maxHealth.toFixed(0)}, ATK ${this.partner.attackPower.toFixed(1)}, Mods: ${JSON.stringify(this.partnerStatMods)}`);
    }
  }
  
  /**
   * Update UI stat modifier badges
   */
  private updateUIStatModifiers(): void {
    const container = this.container?.querySelector('.combat-ui-container');
    if (!container) return;
    
    // Update player stat modifiers
    const playerBox = container.querySelector('[data-character="player"] .combat-stat-modifiers');
    if (playerBox) {
      playerBox.innerHTML = this.renderStatModifiers('player');
    }
    
    // Update partner stat modifiers
    const partnerBox = container.querySelector('[data-character="partner"] .combat-stat-modifiers');
    if (partnerBox) {
      partnerBox.innerHTML = this.renderStatModifiers('partner');
    }
  }
  
  /**
   * Handle victory (all waves complete)
   */
  private async handleVictory(): Promise<void> {
    // Prevent double-triggering
    if (!this.isActive) {
      console.log('[CombatScene] Victory already processed, ignoring');
      return;
    }
    
    console.log('[CombatScene] VICTORY!');
    this.isActive = false; // Mark as processed
    this.pause();
    
    // Play post-combat dialogue before result screen
    if (this.config.postCombatDialogue && this.config.postCombatDialogue.length > 0) {
      await this.playPostCombatDialogue(this.config.postCombatDialogue);
    }
    
    this.showResultScreen('victory');
  }
  
  /**
   * Handle defeat (both characters dead)
   */
  private handleDefeat(): void {
    // Prevent double-triggering
    if (!this.isActive) {
      console.log('[CombatScene] Defeat already processed, ignoring');
      return;
    }
    
    console.log('[CombatScene] DEFEAT!');
    this.isActive = false; // Mark as processed
    this.pause();
    this.showResultScreen('defeat');
  }
  
  /**
   * Show victory or defeat result screen
   */
  private showResultScreen(result: 'victory' | 'defeat'): void {
    const isVictory = result === 'victory';
    
    const resultOverlay = document.createElement('div');
    resultOverlay.className = 'combat-result-overlay';
    resultOverlay.innerHTML = `
      <div class="combat-result-container ${isVictory ? 'victory' : 'defeat'}">
        <div class="combat-result-title">${isVictory ? 'VICTORY!' : 'DEFEATED'}</div>
        <div class="combat-result-subtitle">
          ${isVictory ? `Cleared ${this.currentWave} waves!` : `Survived ${this.currentWave - 1} waves`}
        </div>
        
        ${isVictory ? `
          <div class="combat-result-rewards">
            <div class="combat-reward-item">
              <span class="material-icons">monetization_on</span>
              <span class="combat-reward-value">+${this.currentWave * 100} Gold</span>
            </div>
            <div class="combat-reward-item">
              <span class="material-icons">auto_awesome</span>
              <span class="combat-reward-value">+${this.currentWave * 10} XP</span>
            </div>
          </div>
        ` : ''}
        
        <div class="combat-result-stats">
          <div class="combat-stat-item">
            <span class="combat-stat-label">Waves</span>
            <span class="combat-stat-value">${isVictory ? this.currentWave : this.currentWave - 1}</span>
          </div>
          <div class="combat-stat-item">
            <span class="combat-stat-label">Mode</span>
            <span class="combat-stat-value">${this.config.mode === 'campaign' ? 'Campaign' : 'Endless'}</span>
          </div>
        </div>
        
        <div class="combat-result-actions">
          <button class="combat-result-btn primary" id="combat-continue-btn">
            ${isVictory ? 'Continue' : 'Return'}
          </button>
        </div>
      </div>
    `;
    
    document.body.appendChild(resultOverlay);
    
    // Attach event listener to continue button
    const continueBtn = resultOverlay.querySelector('#combat-continue-btn');
    continueBtn?.addEventListener('click', () => {
      resultOverlay.remove();
      this.stop();
      
      // Emit appropriate event
      if (isVictory) {
        this.eventSystem.emit('combat:victory', {
          wave: this.currentWave,
          mode: this.config.mode,
          nodeId: this.config.nodeId
        });
      } else {
        this.eventSystem.emit('combat:defeat', {
          wave: this.currentWave,
          mode: this.config.mode,
          nodeId: this.config.nodeId
        });
      }
    });
  }
  
  /**
   * Render everything
   */
  private render(): void {
    if (!this.ctx) return;
    
    const ctx = this.ctx;
    const width = this.canvas.width;
    const height = this.canvas.height;
    
    // Apply camera transform
    ctx.save();
    ctx.scale(this.cameraZoom, this.cameraZoom);
    ctx.translate(-this.cameraX, -this.cameraY);
    
    // Clear background
    ctx.fillStyle = '#0a0a0a';
    ctx.fillRect(0, 0, width, height);
    
    // Render background
    this.renderBackground(ctx, width, height);
    
    // Render in layered order (back to front):
    // 1. Player (upscreen, behind)
    // 2. Partner (downscreen, in front)
    // 3. Enemies (sorted by Y for depth)
    
    if (this.player) {
      this.player.render(ctx);
    }
    
    if (this.partner) {
      this.partner.render(ctx);
    }
    
    // Render enemies sorted by Y (farther enemies render first for depth)
    const sortedEnemies = [...this.enemies].sort((a, b) => a.y - b.y);
    sortedEnemies.forEach(enemy => {
      enemy.render(ctx);
    });
    
    // Render projectiles
    this.projectiles.forEach(projectile => {
      ctx.fillStyle = '#00ffff';
      ctx.shadowBlur = 10;
      ctx.shadowColor = '#00ffff';
      ctx.beginPath();
      ctx.arc(projectile.x, projectile.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    });
    
    // Render melee hit effects (shake)
    this.effects.forEach(effect => {
      const timeLeft = effect.endTime - Date.now();
      const alpha = timeLeft / 200; // Fade out
      
      ctx.strokeStyle = `rgba(255, 100, 0, ${alpha})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(effect.x, effect.y, 30, 0, Math.PI * 2);
      ctx.stroke();
      
      ctx.beginPath();
      ctx.arc(effect.x, effect.y, 40, 0, Math.PI * 2);
      ctx.stroke();
    });
    
    // Render projectile impact effects
    this.projectileImpacts.forEach(impact => {
      const timeLeft = impact.endTime - Date.now();
      const progress = 1 - (timeLeft / 200); // 0 to 1
      const alpha = 1 - progress; // Fade out
      const radius = impact.radius + (progress * 20); // Expand from 20 to 40
      
      // Cyan flash effect
      ctx.fillStyle = `rgba(0, 255, 255, ${alpha * 0.6})`;
      ctx.shadowBlur = 15;
      ctx.shadowColor = 'rgba(0, 255, 255, 0.8)';
      ctx.beginPath();
      ctx.arc(impact.x, impact.y, radius, 0, Math.PI * 2);
      ctx.fill();
      
      // Outer ring
      ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(impact.x, impact.y, radius + 5, 0, Math.PI * 2);
      ctx.stroke();
      
      ctx.shadowBlur = 0;
    });
    
    ctx.restore();
  }
  
  /**
   * Render background
   */
  private renderBackground(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    // Alternate background images based on wave number (odd = bg1, even = bg2)
    const bgIndex = (this.currentWave % 2 === 1) ? 0 : 1;
    const bgImage = this.backgroundImages[bgIndex];
    
    if (bgImage && this.backgroundsLoaded) {
      // Scale to 125% of screen height
      const scaledHeight = height * 1.25;
      const scaledWidth = (bgImage.width / bgImage.height) * scaledHeight;
      
      // Center the image
      const offsetX = (width - scaledWidth) / 2;
      const offsetY = (height - scaledHeight) / 2;
      
      ctx.drawImage(bgImage, offsetX, offsetY, scaledWidth, scaledHeight);
    } else {
      // Fallback gradient background if images not loaded
      const gradient = ctx.createLinearGradient(0, 0, width, height);
      gradient.addColorStop(0, '#1a1a2e');
      gradient.addColorStop(1, '#16213e');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);
    }
    
  }
  
  
  /**
   * Pause combat
   */
  public pause(): void {
    this.isPaused = true;
  }
  
  /**
   * Resume combat
   */
  public resume(): void {
    this.isPaused = false;
  }
  
  /**
   * Get center lane Y position (for single-lane combat with depth)
   */
  public getCenterY(): number {
    return this.canvas.height * this.centerLaneY;
  }
  
  /**
   * Play pre-combat dialogue
   */
  private async playPreCombatDialogue(dialogueLines: DialogueLine[]): Promise<void> {
    console.log('[CombatScene] Playing pre-combat dialogue...');
    this.isPaused = true;
    
    if (this.container) {
      await CombatDialogue.showSequence(
        dialogueLines,
        this.container,
        (paused: boolean) => {
          this.isPaused = paused;
        },
        this.config.partnerId
      );
    }
    
    this.isPaused = false;
    console.log('[CombatScene] Pre-combat dialogue complete');
  }
  
  /**
   * Check and show mid-combat dialogue based on triggers
   */
  private async checkMidCombatDialogue(): Promise<void> {
    if (!this.config.midCombatDialogue) {
      console.log('[CombatScene] No mid-combat dialogue configured');
      return;
    }
    
    console.log('[CombatScene] Checking mid-combat dialogue triggers...', {
      currentWave: this.currentWave,
      enemiesRemaining: this.enemies.length
    });
    
    for (const dialogue of this.config.midCombatDialogue) {
      if (dialogue.shown) {
        console.log('[CombatScene] Dialogue already shown:', dialogue);
        continue;
      }
      
      let shouldShow = false;
      
      switch (dialogue.trigger) {
        case 'wave_start':
          shouldShow = this.currentWave === dialogue.triggerValue;
          break;
        case 'wave_end':
          shouldShow = this.currentWave === dialogue.triggerValue && this.enemies.length === 0;
          console.log('[CombatScene] wave_end check:', {
            currentWave: this.currentWave,
            triggerValue: dialogue.triggerValue,
            enemiesLength: this.enemies.length,
            shouldShow
          });
          break;
        case 'health_threshold':
          const playerHealthPercent = this.player ? (this.player.currentHealth / this.player.maxHealth) * 100 : 100;
          shouldShow = playerHealthPercent <= (dialogue.triggerValue || 50);
          break;
      }
      
      if (shouldShow) {
        console.log('[CombatScene] Showing mid-combat dialogue:', dialogue);
        dialogue.shown = true;
        await this.showMidCombatDialogue(dialogue.dialogue);
      }
    }
  }
  
  /**
   * Show a single mid-combat dialogue (VN-style)
   */
  private async showMidCombatDialogue(dialogue: DialogueLine): Promise<void> {
    if (!this.container) return;
    
    const wasPaused = this.isPaused;
    
    if (dialogue.pauseCombat) {
      this.isPaused = true;
    }
    
    // Use VN-style presentation for mid-combat dialogue too
    await CombatDialogue.showSequence(
      [dialogue],
      this.container,
      undefined,
      this.config.partnerId
    );
    
    if (dialogue.pauseCombat) {
      this.isPaused = wasPaused;
    }
  }
  
  /**
   * Play post-combat dialogue
   */
  private async playPostCombatDialogue(dialogueLines: DialogueLine[]): Promise<void> {
    console.log('[CombatScene] Playing post-combat dialogue...');
    this.isPaused = true;
    
    if (this.container) {
      await CombatDialogue.showSequence(
        dialogueLines,
        this.container,
        (paused: boolean) => {
          this.isPaused = paused;
        },
        this.config.partnerId
      );
    }
    
    this.isPaused = false;
    console.log('[CombatScene] Post-combat dialogue complete');
  }
}


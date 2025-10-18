// Enemy - Approaching from off-screen right in formation
// Features: Off-screen spawning, march in formation, attack heroes, horde feeling

export interface EnemyConfig {
  type: 'grunt' | 'elite' | 'boss';
  wave: number;
  x: number;
  y: number;
  lane: number; // 0, 1, or 2
}

export class Enemy {
  // Identity
  public id: string;
  public type: 'grunt' | 'elite' | 'boss';
  public wave: number;
  
  // Position
  public x: number;
  public y: number;
  public lane: number;
  public targetX: number = 200; // Stop position (where they start attacking)
  
  // Dimensions
  public width: number;
  public height: number;
  
  // Stats
  public maxHealth: number;
  public health: number;
  public attackPower: number;
  public speed: number;
  public lastAttackTime: number = 0;
  
  // State
  public isDead: boolean = false;
  public state: 'approaching' | 'attacking' = 'approaching';
  public isStatic: boolean = false; // For intro sequence
  public exclamationVisible: boolean = false;
  public exclamationEndTime: number = 0;
  public facingLeft: boolean = true; // Direction enemy is facing
  
  // Color (for placeholder rendering)
  private color: string;
  
  // Sprite
  private spriteImage: HTMLImageElement | null = null;
  private spriteLoaded: boolean = false;
  
  // Bounce animation
  private bounceTime: number = 0;
  private bounceOffset: number = 0;
  
  constructor(config: EnemyConfig) {
    this.id = `enemy-${Date.now()}-${Math.random()}`;
    this.type = config.type;
    this.wave = config.wave;
    this.x = config.x;
    this.y = config.y;
    this.lane = config.lane;
    
    // Set stats based on type
    switch (this.type) {
      case 'grunt':
        this.maxHealth = 40; // BALANCED (was 50)
        this.attackPower = 8; // PHASE 2 (was 10)
        this.speed = 2.0; // 2x faster
        this.width = 60; // 50% bigger (was 40)
        this.height = 60; // 50% bigger (was 40)
        this.color = '#ff4444';
        break;
      case 'elite':
        this.maxHealth = 120;
        this.attackPower = 16; // PHASE 2 (was 20)
        this.speed = 1.6; // 2x faster
        this.width = 90; // 50% bigger (was 60)
        this.height = 90; // 50% bigger (was 60)
        this.color = '#ff8800';
        break;
      case 'boss':
        this.maxHealth = 300;
        this.attackPower = 35;
        this.speed = 1.0; // 2x faster
        this.width = 120; // 50% bigger (was 80)
        this.height = 120; // 50% bigger (was 80)
        this.color = '#ff0000';
        break;
    }
    
    this.health = this.maxHealth;
    
    // Scale stats by wave (PHASE 2: 0.15 instead of 0.2)
    const waveMultiplier = 1 + (config.wave - 1) * 0.15;
    this.maxHealth *= waveMultiplier;
    this.health = this.maxHealth;
    this.attackPower *= waveMultiplier;
    
    // Load sprite
    this.loadSprite();
  }
  
  /**
   * Load enemy sprite
   */
  private loadSprite(): void {
    // Use melee sprite for idle/attacking state
    const spritePath = './characters/combat/enemy_melee.png';
    
    const img = new Image();
    img.src = spritePath;
    img.onload = () => {
      this.spriteImage = img;
      this.spriteLoaded = true;
      console.log(`[Enemy] Loaded sprite: ${spritePath}`);
    };
    img.onerror = () => {
      console.error(`[Enemy] Failed to load sprite: ${spritePath}`);
      this.spriteLoaded = false;
    };
  }
  
  /**
   * Update enemy state
   */
  public update(deltaTime: number, player: any, partner: any): void {
    if (this.isDead) return;
    
    // Don't move if static (intro sequence)
    if (this.isStatic) return;
    
    // Update exclamation visibility
    if (this.exclamationVisible && Date.now() > this.exclamationEndTime) {
      this.exclamationVisible = false;
    }
    
    // Update bounce animation
    this.bounceTime += deltaTime;
    this.bounceOffset = Math.sin(this.bounceTime * 0.002) * 5; // 5px bounce amplitude
    
    if (this.state === 'approaching') {
      // Check if in attack range of either hero (100px for enemies)
      const distToPlayer = player ? Math.sqrt(Math.pow(this.x - player.x, 2) + Math.pow(this.y - player.y, 2)) : Infinity;
      const distToPartner = partner ? Math.sqrt(Math.pow(this.x - partner.x, 2) + Math.pow(this.y - partner.y, 2)) : Infinity;
      const minDist = Math.min(distToPlayer, distToPartner);
      
      if (minDist <= 100) {
        // In attack range - stop and attack
        this.state = 'attacking';
      } else if (this.x > this.targetX) {
        // Keep moving left - movement speed directly tied to speed stat
        const baseMoveSpeed = 100; // Base pixels per second (2x faster)
        const moveSpeed = baseMoveSpeed * this.speed; // Scale by speed stat
        const moveAmount = (moveSpeed * deltaTime) / 1000;
        this.x -= moveAmount;
      } else {
        // Reached target X but not in range yet, keep checking
        this.state = 'attacking';
      }
    } else if (this.state === 'attacking') {
      // Attack nearby heroes
      this.attackHeroes(player, partner);
    }
  }
  
  /**
   * Attack heroes in range (prioritize TANK, then closest)
   */
  private attackHeroes(player: any, partner: any): void {
    // Attack cooldown scales with speed stat
    const baseAttackCooldown = 2000; // Base cooldown in ms
    const attackCooldown = baseAttackCooldown / this.speed;
    if (Date.now() - this.lastAttackTime < attackCooldown) return;
    
    const targets = [player, partner].filter(t => t && !t.isDead);
    if (targets.length === 0) return;
    
    // Find tank (highest X position = forward position)
    const tank = targets.reduce((a, b) => a.x > b.x ? a : b);
    const carry = targets.find(t => t !== tank);
    
    // Melee enemies (grunts, elites, bosses) prioritize tank
    // Only attack carry if tank is dead or enemy is past tank
    let target = null;
    
    if (tank && !tank.isDead) {
      // Check if we're in range of tank
      const tankDist = Math.abs(this.x - tank.x);
      if (tankDist < 150) {
        // In melee range - attack tank
        target = tank;
      } else if (carry && !carry.isDead && this.x < carry.x + 50) {
        // We got past the tank somehow - can hit carry
        target = carry;
      } else if (tankDist < 400) {
        // Not in melee but in aggro range - still target tank
        target = tank;
      }
    } else if (carry && !carry.isDead) {
      // Tank is dead, attack carry
      const carryDist = Math.abs(this.x - carry.x);
      if (carryDist < 400) {
        target = carry;
      }
    }
    
    // Attack if we have a target
    if (target) {
      target.takeDamage(this.attackPower);
      this.lastAttackTime = Date.now();
      console.log(`[Enemy] ${this.type} attacked ${target.type === 'player' ? 'Player' : 'Partner'} (${target.role})`);
    }
  }
  
  /**
   * Take damage
   */
  public takeDamage(damage: number): boolean {
    if (this.isDead) return false;
    
    this.health -= damage;
    
    if (this.health <= 0) {
      this.health = 0;
      this.isDead = true;
      return true; // Enemy died
    }
    
    return false;
  }
  
  /**
   * Show exclamation mark (intro sequence)
   */
  public showExclamation(): void {
    this.exclamationVisible = true;
    this.exclamationEndTime = Date.now() + 1000; // Show for 1 second
  }
  
  /**
   * Turn to face left (intro sequence)
   */
  public turnToFaceLeft(): void {
    this.facingLeft = true;
  }
  
  /**
   * Start moving (after intro sequence)
   */
  public startMoving(): void {
    this.isStatic = false;
    this.state = 'approaching';
  }
  
  /**
   * Render enemy
   */
  public render(ctx: CanvasRenderingContext2D): void {
    if (this.isDead) return;
    
    ctx.save();
    
    // Apply bounce offset to Y position
    const renderY = this.y + this.bounceOffset;
    
    // Draw enemy sprite or placeholder
    if (this.spriteImage && this.spriteLoaded) {
      // Add white glow for visibility
      ctx.shadowColor = 'rgba(255, 255, 255, 0.6)';
      ctx.shadowBlur = 15;
      
      // Flip sprite horizontally to face left (towards heroes)
      ctx.save();
      ctx.translate(this.x, renderY);
      ctx.scale(-1, 1); // Flip horizontally
      ctx.drawImage(
        this.spriteImage,
        -this.width / 2,
        -this.height / 2,
        this.width,
        this.height
      );
      ctx.restore();
      
      // Reset shadow
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
    } else {
      // Draw placeholder shape
      ctx.fillStyle = this.color;
      ctx.fillRect(
        this.x - this.width / 2,
        renderY - this.height / 2,
        this.width,
        this.height
      );
      
      // Draw type label
      ctx.font = 'bold 10px Arial';
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.fillText(
        this.type.toUpperCase(),
        this.x,
        renderY - 5
      );
      
      // Draw direction indicator (arrow)
      ctx.font = 'bold 14px Arial';
      ctx.fillStyle = '#fff';
      ctx.fillText(
        this.facingLeft ? '←' : '→',
        this.x,
        renderY + 8
      );
    }
    
    // Draw health bar
    this.renderHealthBar(ctx, renderY);
    
    // Draw exclamation mark if visible
    if (this.exclamationVisible) {
      ctx.font = 'bold 24px Arial';
      ctx.fillStyle = '#ffff00';
      ctx.strokeStyle = '#ff0000';
      ctx.lineWidth = 2;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      const exclamationX = this.x;
      const exclamationY = renderY - this.height / 2 - 20;
      ctx.strokeText('!', exclamationX, exclamationY);
      ctx.fillText('!', exclamationX, exclamationY);
    }
    
    ctx.restore();
  }
  
  /**
   * Render health bar over enemy
   */
  private renderHealthBar(ctx: CanvasRenderingContext2D, renderY: number): void {
    const barWidth = this.width * 0.8;
    const barHeight = 4;
    const barX = this.x - barWidth / 2;
    const barY = renderY - this.height / 2 - 8;
    
    // Background
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(barX, barY, barWidth, barHeight);
    
    // Health fill
    const healthPercent = this.health / this.maxHealth;
    ctx.fillStyle = '#ff4444';
    ctx.fillRect(barX, barY, barWidth * healthPercent, barHeight);
    
    // Border
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 1;
    ctx.strokeRect(barX, barY, barWidth, barHeight);
  }
  
  /**
   * Get center position
   */
  public getCenter(): { x: number; y: number } {
    return { x: this.x, y: this.y };
  }
}


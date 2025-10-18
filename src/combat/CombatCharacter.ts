// Combat Character - Player and Partner characters in combat
// Features: Layered sprites, HP bars, mana charging, role-based behavior

export interface CombatCharacterConfig {
  id: string;
  type: 'player' | 'partner';
  role: 'tank' | 'carry';
  partnerId?: string; // For partner characters (zephyr, kai, n)
  x: number;
  y: number;
  lane: number;
  targetX?: number; // Target X position for intro animation
  actualRole?: string; // Actual role string ('tank', 'ranged', 'melee')
  
  // Stats
  maxHealth: number;
  attackPower: number;
  defense: number;
  speed: number;
}

export class CombatCharacter {
  // Identity
  public id: string;
  public type: 'player' | 'partner';
  public role: 'tank' | 'carry';
  public partnerId?: string;
  public actualRole?: string; // Actual role string ('tank', 'ranged', 'melee')
  
  // Position
  public x: number;
  public y: number;
  public lane: number;
  public targetX?: number; // Target position for intro animation
  public spawnX: number;
  public spawnY: number;
  
  // Dimensions
  public width: number = 150;
  public height: number = 200;
  
  // Stats
  public maxHealth: number;
  public health: number;
  public maxMana: number = 100;
  public mana: number = 0;
  public attackPower: number;
  public defense: number;
  public speed: number;
  public attackRange: number = 100; // Default melee/tank range
  
  // Stat modifiers (%)
  public statMods: { [key: string]: number } = {
    damage: 0,
    defense: 0,
    health: 0,
    speed: 0,
    mana: 0
  };
  
  // State
  public isDead: boolean = false;
  public isInvincible: boolean = false;
  public invincibilityEnd: number = 0;
  public ultimateActive: boolean = false;
  public ultimateEnd: number = 0;
  public lastAttackTime: number = 0;
  public lastManaTickTime: number = 0;
  
  // Visual
  public glowIntensity: number = 0;
  public currentAnimation: string = 'idle';
  public animationFrame: number = 0;
  public facingRight: boolean = true;
  
  // Sprite
  private spriteImage: HTMLImageElement | null = null;
  private spriteLoaded: boolean = false;
  
  // Bounce animation
  private bounceTime: number = 0;
  private bounceOffset: number = 0;
  
  constructor(config: CombatCharacterConfig) {
    this.id = config.id;
    this.type = config.type;
    this.role = config.role;
    this.partnerId = config.partnerId;
    this.actualRole = config.actualRole;
    
    this.x = config.x;
    this.y = config.y;
    this.lane = config.lane;
    this.targetX = config.targetX;
    this.spawnX = config.x;
    this.spawnY = config.y;
    
    this.maxHealth = config.maxHealth;
    this.health = this.maxHealth;
    this.attackPower = config.attackPower;
    this.defense = config.defense;
    this.speed = config.speed;
    
    // Role-based adjustments
    if (this.role === 'tank') {
      this.maxHealth *= 1.5; // Tanks have 50% more HP
      this.health = this.maxHealth;
      this.defense *= 1.3; // Tanks have 30% more defense
    } else {
      this.attackPower *= 1.3; // Carries have 30% more attack
    }
    
    // Set attack range based on actual role (lowercase)
    if (this.actualRole === 'ranged') {
      this.attackRange = 9999; // Infinite range
    } else if (this.actualRole === 'melee' || this.actualRole === 'tank') {
      this.attackRange = 100; // Close range
    }
    
    // TODO: Load sprite based on partnerId or player
    this.loadSprite();
  }
  
  /**
   * Load character sprite based on role and character type
   */
  private loadSprite(): void {
    let spritePath = '';
    
    if (this.type === 'player') {
      // Use player_tank for all player roles for now
      spritePath = './characters/combat/player_tank.png';
    } else if (this.type === 'partner') {
      // Use partner-specific sprite based on partnerId
      const partnerId = this.partnerId || 'zephyr';
      
      // Determine sprite based on partner and role
      if (partnerId === 'zephyr') {
        // Zephyr only has ranged sprite
        spritePath = './characters/combat/zephyr_ranged.png';
      } else if (partnerId === 'kai') {
        // Kai uses melee sprite for all roles
        spritePath = './characters/combat/kai_melee.png';
      } else if (partnerId === 'n') {
        // N uses melee sprite for all roles
        spritePath = './characters/combat/n_melee.png';
      } else {
        // Default to zephyr if unknown
        spritePath = './characters/combat/zephyr_ranged.png';
      }
      
      console.log(`[CombatCharacter] Loading partner sprite for ${partnerId}: ${spritePath}`);
    }
    
    if (spritePath) {
      const img = new Image();
      img.src = spritePath;
      img.onload = () => {
        this.spriteImage = img;
        this.spriteLoaded = true;
        console.log(`[CombatCharacter] Loaded sprite: ${spritePath}`);
      };
      img.onerror = () => {
        console.error(`[CombatCharacter] Failed to load sprite: ${spritePath}`);
        this.spriteLoaded = false;
      };
    }
  }
  
  /**
   * Update character state
   */
  public update(deltaTime: number, enemies: any[]): void {
    if (this.isDead) {
      console.log(`[${this.type}] Update skipped - character is dead`);
      return;
    }
    
    // Debug: Log update occasionally
    if (Math.random() < 0.01) { // ~1% chance
      console.log(`[${this.type}] update() - mana: ${this.mana.toFixed(1)}, enemies: ${enemies.length}, role: ${this.actualRole}`);
    }
    
    // Update invincibility
    if (this.isInvincible && Date.now() > this.invincibilityEnd) {
      this.isInvincible = false;
    }
    
    // Update ultimate
    if (this.ultimateActive && Date.now() > this.ultimateEnd) {
      this.ultimateActive = false;
    }
    
    // Update glow intensity for ultimate charging
    if (this.mana >= this.maxMana) {
      this.glowIntensity = 0.5 + Math.sin(Date.now() / 300) * 0.5;
    } else if (this.mana > 80) {
      this.glowIntensity = (this.mana - 80) / 20 * 0.5;
    } else {
      this.glowIntensity = 0;
    }
    
    // Update bounce animation (light subtle bounce)
    this.bounceTime += deltaTime;
    this.bounceOffset = Math.sin(this.bounceTime * 0.002) * 5; // 5px bounce amplitude
    
    // Passive mana generation (per second)
    this.generatePassiveMana();
    
    // Move towards enemies (Melee/Tank only)
    this.moveTowardsEnemies(deltaTime, enemies);
    
    // Attack enemies
    this.attack(deltaTime, enemies);
  }
  
  /**
   * Move towards enemies (Melee/Tank only)
   */
  private moveTowardsEnemies(deltaTime: number, enemies: any[]): void {
    // Only Melee and Tank move forward
    if (this.actualRole === 'ranged') return;
    
    // Find nearest enemy
    let nearestEnemy: any = null;
    let nearestDist = Infinity;
    
    for (const enemy of enemies) {
      if (enemy.isDead) continue;
      const dx = enemy.x - this.x;
      const dist = Math.abs(dx);
      
      if (dist < nearestDist) {
        nearestEnemy = enemy;
        nearestDist = dist;
      }
    }
    
    // Move towards nearest enemy if not in attack range
    if (nearestEnemy && nearestDist > this.attackRange) {
      // Movement speed directly tied to speed stat
      const baseMoveSpeed = 100; // Base pixels per second (2x for Melee/Tank)
      const moveSpeed = baseMoveSpeed * this.speed; // Scale by speed stat
      const moveAmount = (moveSpeed * deltaTime) / 1000;
      
      this.x += moveAmount; // Move right
    }
  }
  
  /**
   * Generate passive mana based on role
   */
  private generatePassiveMana(): void {
    const now = Date.now();
    const timeSinceLastTick = now - this.lastManaTickTime;
    
    // Generate mana every 100ms (10 ticks per second)
    if (timeSinceLastTick >= 100) {
      let manaPerSecond = 0;
      
      if (this.actualRole === 'ranged') {
        manaPerSecond = 10; // 10% per second
      } else if (this.actualRole === 'melee') {
        manaPerSecond = 5; // 5% per second
      }
      // Tank gets 0% passive mana (only from being hit)
      
      if (manaPerSecond > 0) {
        const manaGain = (manaPerSecond / 10); // Divide by 10 since we tick 10x per second
        this.gainMana(manaGain);
      }
      
      this.lastManaTickTime = now;
    }
  }
  
  /**
   * Attack nearby enemies
   */
  private attack(deltaTime: number, enemies: any[]): void {
    const baseAttackCooldown = 2000; // Base cooldown in ms
    const attackCooldown = baseAttackCooldown / this.speed; // Scales with speed stat
    if (Date.now() - this.lastAttackTime < attackCooldown) return;
    
    // Find nearest enemy in range
    let nearestEnemy: any = null;
    let nearestDist = Infinity;
    
    for (const enemy of enemies) {
      if (enemy.isDead) continue;
      const dx = enemy.x - this.x;
      const dy = enemy.y - this.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      
      if (dist <= this.attackRange && dist < nearestDist) {
        nearestEnemy = enemy;
        nearestDist = dist;
      }
    }
    
    if (nearestEnemy) {
      // Auto attack performed
      this.lastAttackTime = Date.now();
      
      if (this.actualRole === 'ranged') {
        // Ranged attack - create projectile (handled in CombatScene)
        this.onRangedAttack?.(this, nearestEnemy);
      } else {
        // Melee/Tank attack - direct damage with visual effect
        this.onMeleeAttack?.(this, nearestEnemy);
        nearestEnemy.takeDamage(this.attackPower);
      }
      
      // Charge mana on auto-attack (role-specific)
      if (this.actualRole === 'ranged') {
        this.gainMana(5); // Ranged: 5% per auto-attack (+ 10% per second passive)
      } else if (this.actualRole === 'melee') {
        this.gainMana(10); // Melee: 10% per auto-attack (+ 5% per second passive)
      } else if (this.actualRole === 'tank') {
        this.gainMana(5); // Tank: 5% per auto-attack (+ 10% per hit taken)
      }
    }
  }
  
  // Attack callbacks (set by CombatScene)
  public onRangedAttack?: (attacker: CombatCharacter, target: any) => void;
  public onMeleeAttack?: (attacker: CombatCharacter, target: any) => void;
  
  /**
   * Take damage
   */
  public takeDamage(damage: number): boolean {
    if (this.isInvincible || this.isDead) return false;
    
    const actualDamage = Math.max(1, damage * (1 - this.defense / 100));
    this.health -= actualDamage;
    
    // Charge mana for Tanks (10% per enemy hit)
    if (this.actualRole === 'tank') {
      this.gainMana(10);
    }
    
    if (this.health <= 0) {
      this.health = 0;
      this.isDead = true;
      return true; // Character died
    }
    
    return false;
  }
  
  /**
   * Gain mana (with stat modifier applied)
   */
  public gainMana(amount: number): void {
    if (this.mana >= this.maxMana) return;
    // Apply mana generation stat modifier
    const modifiedAmount = amount * (1 + this.statMods.mana / 100);
    const oldMana = this.mana;
    this.mana = Math.min(this.maxMana, this.mana + modifiedAmount);
    
    // Debug log (only log every 20% gained to avoid spam)
    if (Math.floor(oldMana / 20) !== Math.floor(this.mana / 20)) {
      console.log(`[${this.type}] Mana: ${oldMana.toFixed(1)} → ${this.mana.toFixed(1)} (+${modifiedAmount.toFixed(2)}, mod: ${this.statMods.mana}%)`);
    }
  }
  
  /**
   * Use ultimate (resets mana)
   */
  public useUltimate(): void {
    if (this.mana < this.maxMana) return;
    
    this.mana = 0;
    this.ultimateActive = true;
    this.ultimateEnd = Date.now() + 6000; // 6 second duration
    
    // TODO: Trigger ultimate effects based on ability
  }
  
  /**
   * Render character
   */
  public render(ctx: CanvasRenderingContext2D): void {
    if (this.isDead) return;
    
    ctx.save();
    
    // Apply bounce offset to Y position
    const renderY = this.y + this.bounceOffset;
    
    // Draw glow if charging ultimate
    if (this.glowIntensity > 0) {
      ctx.globalAlpha = this.glowIntensity;
      ctx.shadowColor = '#FFD700';
      ctx.shadowBlur = 30;
      ctx.fillStyle = '#FFD700';
      ctx.beginPath();
      ctx.arc(this.x, renderY, this.width / 2 + 10, 0, Math.PI * 2);
      ctx.fill();
    }
    
    ctx.globalAlpha = 1.0;
    ctx.shadowBlur = 0;
    
    // Draw character sprite or placeholder
    if (this.spriteImage && this.spriteLoaded) {
      // Add white glow for visibility
      ctx.shadowColor = 'rgba(255, 255, 255, 0.6)';
      ctx.shadowBlur = 15;
      
      // Draw sprite (right-facing, no flip)
      ctx.drawImage(
        this.spriteImage,
        this.x - this.width / 2,
        renderY - this.height / 2,
        this.width,
        this.height
      );
      
      // Reset shadow
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
    } else {
      // Draw placeholder shape
      this.renderPlaceholder(ctx, renderY);
    }
    
    // Draw HP bar over character
    this.renderHealthBar(ctx, renderY);
    
    // Draw "READY" text if ultimate ready
    if (this.mana >= this.maxMana) {
      ctx.font = 'bold 16px Arial';
      ctx.fillStyle = '#FFD700';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 3;
      ctx.strokeText('READY', this.x, renderY - this.height / 2 - 30);
      ctx.fillText('READY', this.x, renderY - this.height / 2 - 30);
    }
    
    ctx.restore();
  }
  
  /**
   * Render placeholder shape (until we have sprites)
   */
  private renderPlaceholder(ctx: CanvasRenderingContext2D, renderY: number): void {
    // Draw character body
    const color = this.type === 'player' ? '#4fd1c5' : '#9333ea';
    const roleColor = this.role === 'tank' ? '#4caf50' : '#2196f3';
    
    // Main body
    ctx.fillStyle = color;
    ctx.fillRect(
      this.x - this.width / 2,
      renderY - this.height / 2,
      this.width,
      this.height
    );
    
    // Role indicator stripe
    ctx.fillStyle = roleColor;
    ctx.fillRect(
      this.x - this.width / 2,
      renderY + this.height / 2 - 20,
      this.width,
      20
    );
    
    // Label
    ctx.font = 'bold 14px Arial';
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.fillText(
      this.type === 'player' ? 'PLAYER' : this.partnerId?.toUpperCase() || 'PARTNER',
      this.x,
      renderY
    );
    ctx.font = '12px Arial';
    ctx.fillText(
      this.role.toUpperCase(),
      this.x,
      renderY + 20
    );
  }
  
  /**
   * Render health bar over character
   */
  private renderHealthBar(ctx: CanvasRenderingContext2D, renderY: number): void {
    const barWidth = this.width * 0.8;
    const barHeight = 6;
    const barX = this.x - barWidth / 2;
    const barY = renderY - this.height / 2 - 15;
    
    // Background
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(barX, barY, barWidth, barHeight);
    
    // Health fill
    const healthPercent = this.health / this.maxHealth;
    const healthColor = healthPercent > 0.5 ? '#4caf50' : healthPercent > 0.25 ? '#ff9800' : '#f44336';
    ctx.fillStyle = healthColor;
    ctx.fillRect(barX, barY, barWidth * healthPercent, barHeight);
    
    // Border
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 1;
    ctx.strokeRect(barX, barY, barWidth, barHeight);
  }
  
  /**
   * Get character center position
   */
  public getCenter(): { x: number; y: number } {
    return { x: this.x, y: this.y };
  }
  
  /**
   * Check if point is within character bounds
   */
  public containsPoint(x: number, y: number): boolean {
    return (
      x >= this.x - this.width / 2 &&
      x <= this.x + this.width / 2 &&
      y >= this.y - this.height / 2 &&
      y <= this.y + this.height / 2
    );
  }
}


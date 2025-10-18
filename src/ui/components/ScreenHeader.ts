// Stub file for backwards compatibility - replaced by PersistentHeader
// TODO: Refactor screens to use PersistentHeader instead

import { EventSystem } from '../../systems/EventSystem';

export interface ScreenHeaderConfig {
  title?: string;
  leftAction?: {
    label: string;
    handler: () => void;
  };
  rightContent?: 'none' | 'tickets' | 'diamonds' | 'both';
}

export class ScreenHeader {
  private element: HTMLElement;
  
  constructor(eventSystem: EventSystem, config: ScreenHeaderConfig) {
    // Stub implementation - screens should use PersistentHeader instead
    // console.warn('[ScreenHeader] This component has been deprecated - use PersistentHeader instead');
    this.element = document.createElement('div');
    this.element.classList.add('screen-header-stub');
    this.element.style.display = 'none'; // Hide the stub
  }

  createElement(): HTMLElement {
    return this.element;
  }

  getElement(): HTMLElement {
    return this.element;
  }

  updateConfig(config: ScreenHeaderConfig): void {
    // Stub
  }

  destroy(): void {
    // Stub
  }
}


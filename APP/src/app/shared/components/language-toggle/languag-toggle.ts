import { Component, ElementRef, HostListener, inject, signal } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';

const STORAGE_KEY = 'k3rnel-lang';

@Component({
  selector: 'app-language-toggle',
  standalone: true,
  template: `
    <div class="lang-dropdown" [class.open]="open()">
      <button
        type="button"
        class="lang-trigger"
        (click)="toggle()">
        <span class="lang-code">{{ translocoService.getActiveLang() }}</span>
        <svg class="arrow-icon" viewBox="0 0 24 24" width="12" height="12">
          <path d="M7 10l5 5 5-5z" fill="currentColor"/>
        </svg>
      </button>

      <div class="lang-menu">
        @for (lang of translocoService.getAvailableLangs(); track lang) {
          <button
            type="button"
            class="lang-item"
            [class.active]="lang === translocoService.getActiveLang()"
            (click)="setLang(lang.toString())">
            <span class="lang-item-code">[{{ lang }}]</span>
            <span class="lang-item-name">{{ langName(lang.toString()) }}</span>
            @if (lang === translocoService.getActiveLang()) {
              <span class="lang-dot"></span>
            }
          </button>
        }
      </div>
    </div>
  `,
  styles: [`
    .lang-dropdown {
      position: relative;
      display: inline-flex;
      align-items: center;
    }

    .lang-trigger {
      display: flex;
      align-items: center;
      gap: 6px;
      background: transparent;
      border: 1px solid var(--border);
      padding: 6px 10px;
      font-family: 'Share Tech Mono', monospace;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: var(--muted);
      cursor: pointer;
      transition: color 0.2s ease, border-color 0.2s ease, box-shadow 0.25s ease;
      clip-path: polygon(0 0, calc(100% - 6px) 0, 100% 6px, 100% 100%, 6px 100%, 0 calc(100% - 6px));
    }

    .lang-code {
      color: var(--primary);
    }

    .arrow-icon {
      transition: transform 0.3s ease;
      fill: currentColor;
    }

    .lang-dropdown:hover .lang-trigger,
    .lang-dropdown.open .lang-trigger {
      color: var(--white);
      border-color: var(--primary);
      box-shadow: 0 0 14px rgba(200, 255, 23, 0.2);
    }

    .lang-dropdown.open .arrow-icon {
      transform: rotate(180deg);
    }

    /* Menú flotante, mismo lenguaje visual que .dropdown-menu del header */
    .lang-menu {
      position: absolute;
      top: calc(100% + 12px);
      right: 0;
      min-width: 150px;
      background: rgba(8, 9, 11, 0.96);
      backdrop-filter: blur(12px);
      border: 1px solid var(--border);
      border-top: 2px solid var(--primary);
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.8), 0 0 15px rgba(200, 255, 23, 0.08);
      padding: 6px 0;
      opacity: 0;
      visibility: hidden;
      transform: translateY(-8px);
      transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);
      z-index: 110;
      clip-path: polygon(0 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%);
    }

    .lang-dropdown.open .lang-menu {
      opacity: 1;
      visibility: visible;
      transform: translateY(0);
    }

    .lang-item {
      display: flex;
      align-items: center;
      gap: 8px;
      width: 100%;
      padding: 9px 16px;
      background: transparent;
      border: none;
      border-left: 2px solid transparent;
      font-family: 'Share Tech Mono', monospace;
      font-size: 12px;
      letter-spacing: 0.08em;
      color: var(--muted);
      cursor: pointer;
      transition: all 0.2s ease;
      text-align: left;
    }

    .lang-item:hover {
      background: rgba(200, 255, 23, 0.06);
      color: var(--white);
      border-left-color: var(--primary);
      padding-left: 20px;
    }

    .lang-item.active {
      color: var(--primary);
    }

    .lang-item-code {
      font-size: 10px;
      opacity: 0.7;
    }

    .lang-item-name {
      flex: 1;
    }

    .lang-dot {
      width: 5px;
      height: 5px;
      border-radius: 50%;
      background: var(--primary);
      box-shadow: 0 0 6px rgba(200, 255, 23, 0.8);
    }
  `],
})
export class LanguageToggle {
  protected readonly translocoService = inject(TranslocoService);
  private readonly elementRef = inject(ElementRef);

  protected readonly open = signal(false);

  toggle(): void {
    this.open.update(v => !v);
  }

  setLang(lang: string): void {
    this.translocoService.setActiveLang(lang);
    localStorage.setItem(STORAGE_KEY, lang);
    this.open.set(false);
  }

  protected langName(lang: string): string {
    const names: Record<string, string> = { es: 'Español', en: 'English' };
    return names[lang] ?? lang.toUpperCase();
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.elementRef.nativeElement.contains(event.target)) {
      this.open.set(false);
    }
  }
}
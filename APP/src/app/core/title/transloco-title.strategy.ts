import { inject, Injectable } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { filter } from 'rxjs';
import { TranslocoService } from '@jsverse/transloco';

/** Language used as a last-resort fallback when a title key is missing. */
const FALLBACK_LANG = 'es';

/**
 * Resolves each route's `title` property as an i18n key (e.g. `pageTitles.home`)
 * against the active language and applies the translated value to the document.
 *
 * Dictionary values contain the full string including the "K3RNEL - " prefix,
 * so each language fully controls the rendered tab title.
 *
 * NOTE: this class must NOT inject Router — the Router depends on TitleStrategy,
 * so injecting Router here creates a constructor-time cycle (NG0200). The latest
 * RouterStateSnapshot is captured from updateTitle() instead.
 */
@Injectable({ providedIn: 'root' })
export class TranslocoTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);
  private readonly transloco = inject(TranslocoService);

  /** Snapshot of the last resolved navigation, reused on language changes. */
  private lastSnapshot: RouterStateSnapshot | null = null;

  constructor() {
    super();
    // Re-resolve immediately when the user toggles language at runtime.
    this.transloco.langChanges$
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.refreshTitle());
    // Also refresh once a dictionary finishes loading: the router's first
    // navigation can race the async HTTP loader and resolve before translations arrive.
    this.transloco.events$
      .pipe(
        filter((event) => event.type === 'translationLoadSuccess'),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.refreshTitle());
  }

  override updateTitle(snapshot: RouterStateSnapshot): void {
    this.lastSnapshot = snapshot;
    const routeKey = this.buildTitle(snapshot);
    if (!routeKey) {
      return;
    }
    this.title.setTitle(this.translateTitle(routeKey));
  }

  /** Re-applies the current route's title without waiting for a navigation. */
  private refreshTitle(): void {
    if (!this.lastSnapshot) {
      return;
    }
    const routeKey = this.buildTitle(this.lastSnapshot);
    if (!routeKey) {
      return;
    }
    this.title.setTitle(this.translateTitle(routeKey));
  }

  /**
   * Translates the route title key against the active language. If the key is
   * missing there, retries with the base language; as a final resort returns
   * the raw value. Never throws and never renders an empty or broken title.
   */
  private translateTitle(key: string): string {
    const active = this.transloco.translate(key);
    if (active !== key) {
      return active;
    }
    const fallback = this.transloco.translate(key, {}, FALLBACK_LANG);
    return fallback !== key ? fallback : key;
  }
}

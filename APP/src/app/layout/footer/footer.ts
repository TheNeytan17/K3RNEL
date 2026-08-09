import { AfterViewInit, Component, OnDestroy } from '@angular/core';
import { TranslocoModule } from '@jsverse/transloco';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [TranslocoModule],
  templateUrl: './footer.html',
  styleUrl: './footer.css',
})
export class Footer implements AfterViewInit, OnDestroy {
  private clockTimer?: ReturnType<typeof setInterval>;
  year = new Date().getFullYear();

  ngAfterViewInit(): void {
    this.startClock();
  }

  ngOnDestroy(): void {
    if (this.clockTimer) {
      clearInterval(this.clockTimer);
    }
  }

  private startClock(): void {
    const updateClock = (): void => {
      const now = new Date();
      const hours = String(now.getHours()).padStart(2, '0');
      const minutes = String(now.getMinutes()).padStart(2, '0');
      const seconds = String(now.getSeconds()).padStart(2, '0');

      document.querySelectorAll('.status-clock').forEach((element) => {
        element.innerHTML = `${hours}:${minutes}:${seconds}<span class="clock-cursor">_</span>`;
      });
    };

    updateClock();
    this.clockTimer = setInterval(updateClock, 1000);
  }
}

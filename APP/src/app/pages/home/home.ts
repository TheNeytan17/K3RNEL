import { AfterViewInit, Component, OnDestroy, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { TranslocoModule } from '@jsverse/transloco';
interface ContentCard {
  title: string;
  description: string;
  icon: string;
}
@Component({
  selector: 'app-home',
  imports: [MatCardModule, MatIconModule, MatButtonModule, TranslocoModule],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home implements AfterViewInit, OnDestroy {
  private observer?: IntersectionObserver;
  private glitchTimer?: ReturnType<typeof setTimeout>;

  cards = signal<ContentCard[]>([
    {
      title: 'Profesionales',
      description: 'Red de operadores certificados listos para tu próxima augmentación.',
      icon: 'engineering',
    },
    {
      title: 'Servicios',
      description: 'Catálogo de procedimientos cybernéticos con duración y precio estimados.',
      icon: 'precision_manufacturing',
    },
    {
      title: 'Citas',
      description: 'Reserva, seguimiento y control de estados de cada sesión.',
      icon: 'event_available',
    },
  ]);

  ngAfterViewInit(): void {
    this.startRevealObserver();
    this.startGlitchLoop();
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();

    if (this.glitchTimer) {
      clearTimeout(this.glitchTimer);
    }
  }

  private startRevealObserver(): void {
    this.observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
          }
        });
      },
      { threshold: 0.1 },
    );

    document.querySelectorAll('.reveal').forEach((element) => {
      this.observer?.observe(element);
    });
  }

  private startGlitchLoop(): void {
    const triggerGlitch = (): void => {
      document.querySelectorAll('.glitch-wrap').forEach((element) => {
        const htmlElement = element as HTMLElement;
        htmlElement.style.animation = 'none';
        void htmlElement.offsetWidth;
        htmlElement.style.animation = '';
      });

      this.glitchTimer = setTimeout(triggerGlitch, 3000 + Math.random() * 4000);
    };

    triggerGlitch();
  }
}

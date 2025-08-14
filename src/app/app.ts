import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import { HearderMenu } from './menu/hearder-menu/hearder-menu';
import { LeftMenu } from './menu/left-menu/left-menu';
import { MatSidenavModule } from '@angular/material/sidenav';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatSidenavModule,
    HearderMenu,
    LeftMenu,
  ],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  isMenuOpen = true;

  toggleMenu(): void {
    this.isMenuOpen = !this.isMenuOpen;
  }
}

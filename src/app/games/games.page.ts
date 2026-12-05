import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonContent, IonIcon } from '@ionic/angular';

import { illustrationFor } from '../data/illustrations';

import { MOTT_GAMES, type MottGame } from './games';

@Component({
  selector: 'app-games',
  templateUrl: 'games.page.html',
  imports: [IonContent, IonIcon, RouterLink],
})
export class GamesPage {
  readonly games = MOTT_GAMES;

  pictures(game: MottGame): readonly string[] {
    return game.covers.flatMap((id) => {
      const src = illustrationFor(id);
      return src ? [src] : [];
    });
  }
}

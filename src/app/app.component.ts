import { Component } from '@angular/core';
import { IonApp, IonRouterOutlet } from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  albums,
  arrowBack,
  bookOutline,
  bookmark,
  bookmarkOutline,
  checkmark,
  chevronForward,
  closeOutline,
  gameControllerOutline,
  gridOutline,
  heart,
  heartOutline,
  homeOutline,
  informationCircleOutline,
  personOutline,
  schoolOutline,
  searchOutline,
  shareOutline,
  sparkles,
  volumeHighOutline,
} from 'ionicons/icons';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  imports: [IonApp, IonRouterOutlet],
})
export class AppComponent {
  constructor() {
    addIcons({
      albums,
      arrowBack,
      bookOutline,
      bookmark,
      bookmarkOutline,
      checkmark,
      chevronForward,
      closeOutline,
      gameControllerOutline,
      gridOutline,
      heart,
      heartOutline,
      homeOutline,
      informationCircleOutline,
      personOutline,
      schoolOutline,
      searchOutline,
      shareOutline,
      sparkles,
      volumeHighOutline,
    });
  }
}

import { markAiPhotos, tagAiPhotos } from './ai-photos';
import { startChips } from './chips';
import { startCounts } from './counts';
import { startFiche } from './fiche';
import { startFiltersBar } from './filters-bar';
import { formatDates, formatNumbers } from './format';
import { startHeroRotators } from './hero-rotator';
import { moveCurrency, startI18n } from './i18n';
import { startKeys } from './keys';
import { startMaps } from './map';
import { startMobileMap } from './mobile-map';
import { startPriceGuard } from './price-guard';

// English pages: swap interface text now, before Webflow's ready hook, so French doesn't flash.
startI18n();

window.Webflow ||= [];
window.Webflow.push(() => {
  // Modules start here, each keyed on a data attribute and a no-op when it is absent.
  startPriceGuard(); // raw CMS numbers, so before formatNumbers
  formatNumbers();
  moveCurrency(); // after formatNumbers, so the $ lands in front of the grouped number
  formatDates();
  startKeys(); // filter keys first, so Finsweet sees them
  startCounts(); // before the map, so pins find their data-count on first read
  markAiPhotos(); // « (IA) » alt marks, before the fiches copy photos and alts
  startFiche(); // building, unit and commercial fiches; after counts, which sets the unit badge
  moveCurrency('[data-cf="from-num"],[data-cf-rate],[data-cf-money]'); // the fiche's rates, now read
  startMaps();
  startFiltersBar();
  startMobileMap();
  startChips(); // chip labels from the option text, after i18n has localized it
  startHeroRotators();
  tagAiPhotos(); // after the fiches built their tiles and galleries
});

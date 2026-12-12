/**
 * **The Harmony One's own words in Dutch**, `OneWords`, the second language a document of the family may state,
 * `ONE_LANGUAGES`.
 *
 * **Where each word comes from.** Logitech compiled a Dutch configuration for the Harmony One, one of the nineteen
 * compiles `reference/architectures/harmony-one/compiler.md` reads, and a person who owns a Dutch One knows its
 * words, as the English file takes the words of the English compiles. So a word that compile draws is its word here,
 * spelled as it draws it, the English it leaves in place among them: "System Message", "AM" and "PM", and the
 * key names "Activities" and "Off" in the tour's text, which name the keys as printed on the remote. A word of ours
 * the compile draws no Dutch for is written in plain Dutch: the working screen's favourites key, which the compile
 * leaves English, the power off help's screen with nothing to do, a state's questions, and USB Connected's notice.
 *
 * **Where the compile's lines do not fit our places.** A screen that draws its words in lines at fixed places takes a
 * tuple of exactly as many lines, `OneWords`, and Logitech's Dutch often breaks a sentence over more lines than the
 * English has places for. Such a sentence is said again in plain Dutch in as many lines as there are places, keeping
 * the compile's words where they fit: the welcome tour's screens, the charging problem's four lines, and a sensitivity
 * confirmation, which the compile draws with the level inside its second line and ours draws the level alone below.
 * The blocks a screen centres, the help's paragraphs and the Remote Assistant's, take any number of lines and are
 * the compile's own, but where a line of it is wider than the screen in our letters, which moves its last word down.
 *
 * Every word is in Latin letters; the accented ones, `é` and `ë`, are drawn by our letters as any other, the font table
 * spelling every letter the language's words hold, `drawnLetters`.
 */
import type { OneWords } from './words.ts';

export const ONE_DUTCH: OneWords = {
  activitiesKey: 'Activiteiten',
  currentActivityKey: ['Huidige', 'activiteit'],
  optionsKey: 'Opties',
  devicesKey: 'Apparaten',
  favouritesKey: 'Favorieten',
  back: 'Vorige',
  ok: 'OK',
  yes: 'Ja',
  no: 'Nee',
  exit: 'Afsluiten',
  activityMenuTitle: 'Mijn activiteiten',
  deviceListTitle: 'Apparaten',
  pages: 'pagina\'s',
  starting: 'Bezig met starten',
  startupLines: ['Houd de afstandsbediening', 'op uw systeem gericht.'],
  optionsTitle: 'Opties',
  dateAndTime: 'Datum en tijd',
  screenSoundsOff: 'Schermgeluiden uitzetten',
  screenSoundsOn: 'Schermgeluiden aanzetten',
  screenSensitivity: 'Schermgevoeligheid',
  // The compile draws "Assistent voor afstandsbediening" over "aanzetten" in three lines, and our row has two places.
  remoteAssistant: 'Assistent',
  on: 'aanzetten',
  off: 'uitzetten',
  tutorial: 'Studieles',
  sensitivityTitle: 'Schermgevoeligheid',
  yearTitle: 'Jaar',
  monthTitle: 'Maand',
  dayTitle: 'Dag',
  hourTitle: 'Uur',
  minuteTitle: 'Minuut',
  timeOfDayTitle: 'Tijd van de dag',
  // The compile draws "Schermgevoeligheid is" over "ingesteld op 'Laag'"; ours draws the level alone on the second line.
  sensitivitySet: 'Gevoeligheid ingesteld op',
  sensitivityLevels: ['Heel laag', 'Laag', 'Gemiddeld', 'Hoog', 'Heel hoog'],
  months: [
    'januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november',
    'december',
  ],
  am: 'AM',
  pm: 'PM',
  days: ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'],
  statusTitle: (code) => `System Message: ${code}`,
  statusLines: [
    ['Ga naar website', 'om instellingen te updaten'],
    ['USB-', 'initialisatie'],
    ['Bootloader', 'vergrendeld'],
    ['Realtime-klok'],
    ['Infrarood-LED\'s', 'en', 'lichtgevoelige diode'],
    ['FLASH-geheugen', 'ID'],
    ['FLASH-geheugen', 'wissen'],
    ['FLASH-geheugen', 'schrijven'],
    ['FLASH-geheugen', 'weghalen'],
    ['LCD-module', 'mislukt'],
    ['PLL-fout'],
    ['Opstart-RAM', 'afgebroken'],
    ['Veilige modus'],
    ['Veilige modus', 'vereist'],
    ['Laag batterijvermogen'],
    ['Batterij snel', 'opladen'],
    ['Batterij langzaam', 'opladen'],
    ['Batterij', 'opgeladen'],
    ['Infrarood verzenden'],
    ['Ongeldige', 'configuratie'],
    ['Bootloader', 'Ongeldig beeld'],
    ['Bootloader', 'Upgrade mislukt'],
    ['Batterij-ADC', 'niet gekalibreerd'],
    ['LightSense-ADC', 'niet gekalibreerd'],
    ['Revisie-ADC', 'niet gekalibreerd'],
    ['Toepassing', 'beëindigd'],
    ['Configuratie', 'beschadigd'],
    ['Ontbrekende', 'licentie'],
    ['USB verbonden'],
    ['Moet ingesteld', 'worden.', 'Batterij', 'opladen'],
  ],
  lowBatteryMessage: 'De batterijen zijn bijna leeg!',
  usbConnected: 'USB verbonden',
  usbNotice: ['Pas loskoppelen als', 'de app dat zegt.'],
  updateSuccessful: 'Update voltooid',
  upgradeSuccess: 'Upgrade voltooid',
  updateInProgress: 'Update in voortgang',
  learning: 'Bezig met leren...',
  // The compile draws "Firmware-upgrade in" over "voortgang", and the screen draws one line, too narrow for both.
  firmwareUpgrade: 'Firmware-upgrade bezig',
  // The compile draws "Neem contact op met de" over "klantenondersteuning." and cuts the address short in one line.
  chargingProblem: ['Probleem met opladen.', 'Neem contact op via:', 'http://supportinfo.', 'harmonyremote.com'],
  helpTitle: 'Uitzetten',
  helpAttemptLine: 'Er wordt geprobeerd het probleem te verhelpen...',
  helpNothing: 'Niets te doen',
  helpAttempt: 'Houd de afstandsbediening op uw systeem gericht.',
  helpFixed: 'Is het probleem hiermee verholpen?',
  helpIfNot: 'Zo niet, dan stelt de afstandsbediening u vragen om het probleem op te lossen.',
  helpIsOff: (device) => `Staat uw ${device} uit?`,
  helpNowOff: (device) => `Staat uw ${device} nu uit?`,
  helpIsOn: (device) => `Staat uw ${device} aan?`,
  helpNowOn: (device) => `Staat uw ${device} nu aan?`,
  helpIsSet: (device, input) => `Is uw ${device} ingesteld op ingang ${input}?`,
  helpNowSet: (device, input) => `Is uw ${device} nu ingesteld op ingang ${input}?`,
  helpIsAt: (device, value) => `Is uw ${device} ingesteld op ${value}?`,
  helpNowAt: (device, value) => `Is uw ${device} nu ingesteld op ${value}?`,
  helpEnsureOn: (device) => `Zorg ervoor dat uw ${device} aanstaat.`,
  tourAnotherActivity: [
    'Druk op de knop Activities', 'om een andere activiteit', 'te kiezen.', 'Druk op de rechterpijl om', 'verder te gaan.',
  ],
  tourHelpButton: ['Gebruik de knop Help als', 'uw activiteit niet goed', 'wordt gestart.', 'Druk nu op \'Help\'.'],
  tourSelectingWatchTv: [
    'Wanneer u de activiteit Tv', 'kijken selecteert, wordt de', 'apparatuur aangezet die u', 'gebruikt om tv te kijken.',
    'Druk op de rechterpijl om', 'verder te gaan.',
  ],
  tourDisplay: [
    'Op het scherm staan', 'functies die niet op de', 'knoppen zitten.', 'Druk op de rechterpijl om', 'verder te gaan.',
  ],
  tourDisplayButtons: ['Display', 'Aspect'],
  tourHelpAsks: ['Help stelt u vragen om', 'uw activiteit te herstellen.', 'Druk op de rechterpijl', 'om verder te gaan.'],
  tourHelpQuestion: 'Staat de tv aan?',
  tourActivities: [
    'De Harmony gebruikt', 'activiteiten, zodat u uw', 'entertainmentsysteem met', 'één druk op een knop', 'bedient.',
    'Druk nu op de knop', '"Activities".',
  ],
  tourWatchTv: [
    'Een activiteit is hetgeen', 'wat u met uw', 'entertainmentsysteem', 'doet, zoals tv kijken of', 'naar muziek luisteren.',
    'Raak nu \'Tv kijken\' aan.',
  ],
  tourWatchTvButton: 'TV Kijken',
  tourWelcomeTitle: 'Welkom!',
  tourWelcome: ['Welkom bij uw Harmony', 'One met touchscreen.', 'Raak het scherm aan', 'voor meer', 'informatie.'],
  tourArrows: ['Met de pijltjes naast dit', 'scherm bladert u door de', 'pagina\'s.', 'Druk nu op de rechterpijl.'],
  tourOffButton: [
    'Druk op de knop Off om uw', 'entertainmentsysteem uit', 'te zetten.', 'Druk op de knop Off om', 'verder te gaan.',
  ],
  tourEasy: [
    'Makkelijker kan het niet!', 'U kunt nu met één druk de', 'activiteiten op uw', 'entertainmentsysteem', 'bedienen.',
    'Klik nu op \'Afsluiten\'.',
  ],
  assistantTitle: 'Uitzetten:',
  // The compile draws "Assistent voor" over "afstandsbediening:", and every assistant screen draws its head in one line.
  assistantHead: 'Assistent:',
  assistantHideQuestion: ['Wilt u de Assistent voor', 'afstandsbediening', 'verbergen?'],
  assistantHidden: [
    'Als u de Assistent voor', 'afstandsbediening wilt', 'verbergen, werkt u de', 'weergave-instellingen voor',
    'uw afstandsbediening bij via', 'uw software.',
  ],
  assistantWelcome: ['Welkom bij uw', 'afstandsbediening.'],
  // The compile's third line, "nog apparaten aanstaan, drukt", is 177 pixels in our letters, one past the screen, so
  // its last word goes on to the fourth line; the lines a block centres are free, and every word is the compile's.
  assistantDevicesOff: ['Zorg ervoor dat al uw', 'apparaten uitstaan.  Als er', 'nog apparaten aanstaan,', 'drukt u nu op \'Help\'.'],
  assistantSetUp: ['De afstandsbediening heeft', 'uw systeem nu voor deze', 'activiteit ingesteld.'],
  assistantHelpNow: ['Als sommige apparaten niet', 'goed ingesteld zijn, drukt u nu', 'op \'Help\'.'],
};

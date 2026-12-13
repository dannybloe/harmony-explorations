/**
 * **The Harmony 600, 650, 665 and 700's own words in Dutch**, `FourSlotWords`, the second language a document of the
 * family may state, `FOUR_SLOT_LANGUAGES`.
 *
 * **Where each word comes from.** Logitech compiled Dutch configurations for this family, and two are in the lab: the
 * Harmony 665's as it came, and a Harmony 700's of skin 69 read off a remote. A person who owns a Dutch remote of
 * these models knows their words, as the English file takes the words of the English compiles. So a word those
 * compiles draw is its word here, spelled as they draw it: the menus' titles and bottom words, the start up and Off
 * screens, the firmware's own screens, Help's questions and its keys, the Remote Assistant, the delay screens' short
 * words and sentences, and All Off's offer to fix a device. The two compiles draw the same Dutch wherever both draw a
 * screen; "Laad uw afstandsbediening op" is the Harmony 700's alone, since only it charges.
 *
 * **A word of ours the compiles draw no Dutch for is written in plain Dutch**: the delay fixing menu's title and its
 * question, which open from Help held on our configurations alone, the screen saying a device's delays are back to
 * their defaults as one sentence, and the three screens about stopping All Off's offer, whose sentences are ours in
 * English too. A delay's value is written with a decimal comma, as Dutch writes a number.
 *
 * **Where the compiles' lines do not fit our places.** A screen that draws its words in lines at fixed places takes a
 * tuple of exactly as many lines, `FourSlotWords`, and Logitech's Dutch breaks a sentence over more lines than the
 * English has places for: the two "add Activities" placeholders draw six and five lines where ours have four and three,
 * and "Ready to learn" five where ours has three. Such a sentence is said again in plain Dutch in as many lines as there
 * are places, keeping the compiles' words, as the Harmony One's Dutch does, `families/harmony-one/dutch.ts`.
 *
 * **Every text lies on the screen**, 128 pixels wide, in our letters, which a document built in Dutch is held to,
 * `test/families/harmony-600-650-700/dutch.test.ts`: the screens and fonts differ from the One's, so the One's Dutch is
 * no measure of these.
 *
 * Every word is in Latin letters; the accented one, the `ë` of "beëindigen", is drawn by our letters as any other, the
 * font table spelling every letter the language's words hold, `drawnLetters`.
 */
import type { FourSlotWords } from './words.ts';

/** A delay in tenths of a second as Dutch writes it, with a decimal comma. */
function dutchDelay(tenths: number): string {
  return `${Math.floor(tenths / 10)},${tenths % 10} s`;
}

export const FOUR_SLOT_DUTCH: FourSlotWords = {
  startupTitle: (activity) => `${activity} wordt gestart`,
  startupLines: ['Houd de', 'afstandsbediening op', 'uw systeem gericht'],
  offTitle: 'Systeem wordt uitgeschakeld',
  workingScreenBottom: 'Apparaten',
  devicePageBottom: 'Vorige',
  deviceListTitle: 'Apparaten',
  activityMenuTitle: 'Activiteiten',
  idleDeviceListBottom: 'Activiteiten',
  activityDeviceListBottom: 'Activiteit',
  activityMenuBottom: 'Apparaten',
  firmwareExit: 'Afsluiten',
  // The compiles draw "Gebruik de software voor de Harmony-setup om een activiteit aan deze knop toe te voegen." in six
  // lines, and the placeholder has four places.
  addActivityHere: ['Voeg een activiteit', 'aan deze knop toe', 'met de', 'Harmony-setup.'],
  // The same sentence for activities in general, five lines in the compiles, three places here.
  addActivities: ['Voeg activiteiten', 'toe met de', 'Harmony-setup.'],
  usbConnected: 'USB verbonden',
  lowBattery: 'Laag batterijniveau',
  pleaseCharge: ['Laad uw', 'afstandsbediening op'],
  insertBatteries: 'Batterijen plaatsen',
  unableToCharge: ['Kan batterijen niet', 'opladen'],
  updateSuccessful: 'Update voltooid',
  // The compiles draw "Upgrade voltooid" on one line, and the screen has two places.
  upgradeSuccessful: ['Upgrade', 'voltooid'],
  // "Gereed om opdracht van andere afstandsbediening te leren." in five lines in the compiles, three places here.
  readyToLearn: ['Gereed om te leren', 'van een andere', 'afstandsbediening.'],
  commandReceived: ['Opdracht', 'ontvangen'],
  terminateEntry: 'Invoer beëindigen',
  helpAttempt: 'Poging het probleem te verhelpen...',
  helpFixed: 'Is het probleem hiermee opgelost?',
  helpIsOn: (device) => `Staat uw ${device} aan?`,
  helpNowOn: (device) => `Staat uw ${device} nu aan?`,
  helpIsSet: (device, input) => `Is uw ${device} ingesteld op ingang ${input}?`,
  helpNowSet: (device, input) => `Is uw ${device} nu ingesteld op ingang ${input}?`,
  helpIsOff: (device) => `Staat uw ${device} uit?`,
  helpNowOff: (device) => `Staat uw ${device} nu uit?`,
  helpNo: 'Nee',
  helpYes: 'Ja',
  helpExit: 'Help afsluiten',
  delayFixingTitle: 'Vertragingen',
  delayFixingAsk: 'Wijzigen hoe lang de afstandsbediening op een apparaat wacht?',
  delayPickerTitle: 'Apparaat selecteren',
  delayExit: 'Afsluiten',
  delaySetToDefault: 'Op standaard',
  delayChange: 'Wijzigen',
  delayBack: 'Vorige',
  delayPowerOn: 'Bij aanzetten',
  delayInterDevice: 'Tussen apparaten',
  delayPowerOnTitle: 'Vertraging bij aanzetten',
  delayInterDeviceTitle: 'Interapparaatvertraging',
  delaySetPowerOn: (device) => `Stel vertraging in voor aanzetten ${device}.`,
  // The compiles' "Stel de interapparaatvertraging in voor": the long word is wider than a question line in our letters.
  delaySetInterDevice: (device) => `Stel de vertraging tussen apparaten in voor ${device}.`,
  delayLess: '-',
  delayMore: '+',
  delayDone: 'Gereed',
  delayValue: dutchDelay,
  delayDefaulted: (device) => `Vertragingen van ${device} staan op standaard.`,
  delayOk: 'OK',
  // The compiles' "lijkt niet goed in te schakelen in activiteiten" and "lijkt niet goed te schakelen tussen ingangen in
  // activiteiten" take four and five lines with a device's name, where the offer has three.
  fixOfferPower: (device) => `${device} gaat niet altijd goed aan in activiteiten.`,
  fixOfferInput: (device) => `${device} schakelt niet altijd goed van ingang.`,
  fixNow: 'Nu repareren',
  fixTurnOff: 'Wilt u uw systeem nu uitschakelen?',
  fixPrompts: 'Niet meer aanbieden om vertragingen te herstellen bij Off?',
  fixPromptsOff: 'Stoppen',
  fixNoMore: 'Off biedt niet meer aan om vertragingen te herstellen.',
  assistantTitle: 'Assistent',
  // The compiles' "Als sommige apparaten niet goed ingesteld zijn, drukt u nu op 'Help'." takes four lines, where the
  // screen has three.
  assistantActivity: 'Als apparaten niet goed ingesteld zijn, druk dan nu op \'Help\'.',
  assistantOff: 'Staan sommige apparaten nog Aan, druk dan nu op \'Help\'.',
  assistantTurnOff: ['Assistent', 'uitschakelen'],
  assistantExit: 'Afsluiten',
};

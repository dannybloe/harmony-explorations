/**
 * **The Harmony 600, 650 and 700's own words in English**, `FourSlotWords`: the words every English compile of
 * Logitech's draws on these screens, measured on 22 compiles (sections 336, 356 and 357), so a configuration of ours
 * draws what a person who owns one of these remotes knows. The delay fixing menu's short words are those its screens
 * show; its sentences are ours.
 *
 * @privateRemarks
 * R94; decision 49.
 */
import type { FourSlotWords } from './words.ts';

export const FOUR_SLOT_ENGLISH: FourSlotWords = {
  startupTitle: (activity) => `Starting ${activity}`,
  startupLines: ['Please keep the', 'remote pointed at', 'your system'],
  offTitle: 'Turning system off',
  workingScreenBottom: 'Devices',
  devicePageBottom: 'Back',
  deviceListTitle: 'Devices',
  activityMenuTitle: 'Activities',
  idleDeviceListBottom: 'Activities',
  activityDeviceListBottom: 'Activity',
  activityMenuBottom: 'Devices',
  firmwareExit: 'Exit',
  addActivityHere: ['Use the Harmony', 'setup software to', 'add an Activity on', 'this button.'],
  addActivities: ['Use the Harmony', 'setup software to', 'add Activities.'],
  usbConnected: 'USB Connected',
  lowBattery: 'Low Battery',
  pleaseCharge: ['Please charge your', 'remote'],
  insertBatteries: 'Insert batteries',
  unableToCharge: ['Unable to charge', 'batteries'],
  updateSuccessful: 'Update Successful',
  upgradeSuccessful: ['Upgrade', 'Successful'],
  readyToLearn: ['Ready to learn', 'command from', 'other remote.'],
  commandReceived: ['Command', 'Received'],
  terminateEntry: 'Terminate Entry',
  helpAttempt: 'Attempting to fix the problem...',
  helpFixed: 'Did that fix the problem?',
  helpIsOn: (device) => `Is the ${device} on?`,
  helpNowOn: (device) => `Now is the ${device} on?`,
  helpIsSet: (device, input) => `Is the ${device} set to the ${input} input?`,
  helpNowSet: (device, input) => `Now is the ${device} set to the ${input} input?`,
  helpIsOff: (device) => `Is the ${device} off?`,
  helpNowOff: (device) => `Now is the ${device} off?`,
  helpNo: 'No',
  helpYes: 'Yes',
  helpExit: 'Exit Help',
  delayFixingTitle: 'Delay Fixing',
  delayFixingAsk: 'Change how long the remote waits for a device?',
  delayPickerTitle: 'Select device',
  delayExit: 'Exit',
  delaySetToDefault: 'Set to default',
  delayChange: 'Change Delay',
  delayBack: 'Back',
  delayPowerOn: 'Power On Delay',
  delayInterDevice: 'Inter-device Delay',
  delayPowerOnTitle: 'Power On delay',
  delayInterDeviceTitle: 'Inter-device delay',
  delaySetPowerOn: (device) => `How long the ${device} needs after it is switched on`,
  delaySetInterDevice: (device) => `How long the ${device} needs between two commands`,
  delayLess: '-',
  delayMore: '+',
  delayDone: 'Done',
  delayValue: (tenths) => `${Math.floor(tenths / 10)}.${tenths % 10} s`,
  delayDefaulted: (device) => `The ${device}'s delays are back to their defaults.`,
  delayOk: 'OK',
};

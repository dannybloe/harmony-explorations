/**
 * **The Harmony 600, 650 and 700's own words in English**, `FourSlotWords`: the words every English compile of
 * Logitech's draws on these screens, measured on 22 compiles (sections 336, 356 and 357), so a configuration of ours
 * draws what a person who owns one of these remotes knows.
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
  subscreenBack: 'Commands',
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
};

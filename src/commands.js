/**
 * webOS SSAP endpoint registry.
 *
 * Sourcing:
 *  [README]  = documented in the lgtv2 README
 *  [GO]      = confirmed in kaperys/go-webos commands.go
 *  [KNOWN]   = widely used across webOS libs (pywebostv, homebridge-webos-tv)
 *              but NOT in the lgtv2 README — verify against your firmware.
 *
 * Response shapes vary by webOS version, so helpers that read state should be
 * treated as "log the raw response first" until confirmed on your TV.
 */
export const SSAP = {
  // --- Audio ---
  getVolume: 'ssap://audio/getVolume', // [README][GO]
  setVolume: 'ssap://audio/setVolume', // [README][GO]  payload: { volume }
  volumeUp: 'ssap://audio/volumeUp', // [README][GO]
  volumeDown: 'ssap://audio/volumeDown', // [README][GO]
  setMute: 'ssap://audio/setMute', // [README][GO]  payload: { mute }
  getAudioStatus: 'ssap://audio/getStatus', // [README]
  getSoundOutput: 'ssap://audio/getSoundOutput', // [KNOWN]
  changeSoundOutput: 'ssap://audio/changeSoundOutput', // [KNOWN] payload: { output }

  // --- Power / system ---
  turnOff: 'ssap://system/turnOff', // [README][GO]
  getSwInfo: 'ssap://com.webos.service.update/getCurrentSWInformation', // [README]
  getSystemInfo: 'ssap://system/getSystemInfo', // [KNOWN]

  // --- Notifications ---
  createToast: 'ssap://system.notifications/createToast', // [README][GO] payload: { message }
  createAlert: 'ssap://system.notifications/createAlert', // [KNOWN]

  // --- Apps ---
  listApps: 'ssap://com.webos.applicationManager/listLaunchPoints', // [README]
  getForegroundApp: 'ssap://com.webos.applicationManager/getForegroundAppInfo', // [README][GO]
  launchApp: 'ssap://com.webos.applicationManager/launch', // [README] payload: { id, params }
  launcherLaunch: 'ssap://system.launcher/launch', // [README][GO] payload: { id }
  closeApp: 'ssap://system.launcher/close', // [README][GO]
  getAppState: 'ssap://system.launcher/getAppState', // [README][GO]
  openUrl: 'ssap://system.launcher/open', // [README][GO] payload: { target }

  // --- Media controls ---
  play: 'ssap://media.controls/play', // [README][GO]
  pause: 'ssap://media.controls/pause', // [README][GO]
  stop: 'ssap://media.controls/stop', // [README][GO]
  rewind: 'ssap://media.controls/rewind', // [README][GO]
  fastForward: 'ssap://media.controls/fastForward', // [README][GO]

  // --- TV / channels / inputs ---
  channelUp: 'ssap://tv/channelUp', // [README][GO]
  channelDown: 'ssap://tv/channelDown', // [README][GO]
  openChannel: 'ssap://tv/openChannel', // [README] payload: { channelNumber }
  getChannelList: 'ssap://tv/getChannelList', // [README][GO]
  getCurrentChannel: 'ssap://tv/getCurrentChannel', // [README][GO]
  getChannelProgramInfo: 'ssap://tv/getChannelProgramInfo', // [README][GO]
  listInputs: 'ssap://tv/getExternalInputList', // [README]
  switchInput: 'ssap://tv/switchInput', // [README] payload: { inputId }

  // --- Text entry (IME) ---
  insertText: 'ssap://com.webos.service.ime/insertText', // [KNOWN] payload: { text, replace }
  sendEnterKey: 'ssap://com.webos.service.ime/sendEnterKey', // [README][GO]
  deleteCharacters: 'ssap://com.webos.service.ime/deleteCharacters', // [README] payload: { count }

  // --- Misc ---
  getServiceList: 'ssap://api/getServiceList', // [README][GO]
  getPointerInputSocket: 'ssap://com.webos.service.networkinput/getPointerInputSocket', // [README][GO]
};

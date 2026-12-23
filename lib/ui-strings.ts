// The words the site's own code writes, in every language the site serves.
// Page copy lives in content/*.json; a client tool receives uiStringsFor(language).

/** Every string the site's code uses, in the primary language. */
const primary = {
  menuLabel: "Menu",
  skipToContent: "Skip to content",
  footerSmallTitle: "Video File Size Budget Calculator",
  toolLabel: "Video bitrate calculator",
  limitLabel: "Upload limit",
  limitCustom: "Custom",
  presetSource: "Common values, not confirmed. Check the limit in the app.",
  limitValueLabel: "Limit size",
  limitUnitLabel: "Unit",
  unitNoteMB: "1 MB = 1,000,000 bytes",
  unitNoteMiB: "1 MiB = 1,048,576 bytes",
  unitMB: "MB",
  unitMiB: "MiB",
  durationLabel: "Duration",
  hoursLabel: "Hours",
  minutesLabel: "Minutes",
  secondsLabel: "Seconds",
  hourShort: "hour",
  minuteShort: "minute",
  secondShort: "second",
  audioLabel: "Audio bitrate",
  spareLabel: "Spare share",
  resolutionLabel: "Resolution",
  moreOptions: "More options",
  presetNone: "Type your own",
  resultTitle: "Video bitrate",
  resultAria: "Video bitrate to export at",
  kbps: "kbps",
  mbps: "Mbps",
  fileEstimate: "About {size} after {duration}",
  qualityOk: "Enough for {res} with H.264.",
  qualityLow: "Low for {res}. Lower the resolution or a shorter clip helps.",
  qualityNone: "Choose a resolution in More options for a quality hint.",
  copyBitrate: "Copy bitrate",
  copied: "Copied",
  copyFailed: "Copy failed. Select the number and copy it.",
  emptyTitle: "Enter a limit and a length",
  emptyBody: "The video bitrate appears here as you type.",
  errorTitle: "No room for video",
  errorBody: "Audio alone fills the {limit} limit over {duration}. Lower the audio bitrate, shorten the clip or raise the limit.",
  invalidLimit: "Enter a limit above zero.",
  invalidDuration: "Enter a length above zero.",
  invalidAudio: "Enter an audio bitrate of zero or more.",
  invalidField: "Enter a number.",
  budgetAria: "Budget: audio {audio}, video {video}, spare {spare} of the {limit} limit",
  capAudio: "Audio",
  capVideo: "Video",
  capSpare: "Spare",
  legendAudio: "Audio",
  legendVideo: "Video",
  legendSpare: "Spare",
  contactName: "Name (optional)",
  contactEmail: "Email for the reply",
  contactMessage: "Message",
  contactSend: "Send message",
  contactSending: "Sending…",
  contactSent: "Your message was stored. Thank you.",
  contactFailed: "The message was not stored. Check the fields and try again.",
  contactRetention: "Messages are kept for 90 days, then deleted.",
  contactEmailInvalid: "Enter an email address the reply can go to.",
  contactMessageShort: "The message needs at least 10 characters.",
  closingAction: "Work out my bitrate",
  faqTitle: "Questions",
  onThisPage: "On this page",
  privacyUpdated: "Last updated",
  termsUpdated: "Last updated",
  fileSizeToolLabel: "Video file size calculator",
  videoBitrateLabel: "Video bitrate",
  sizeResultTitle: "File size",
  copySize: "Copy size",
  emptySizeBody: "The file size appears here in MB and MiB as you type.",
  invalidBitrate: "Enter a bitrate above zero.",
  sizeBreakdown: "Video {video}, audio {audio}, spare {spare}.",
  fileSizeClosingAction: "Work out my file size",
  fileSizeNext: "Starting from an upload limit instead?",
  backToToolTitle: "Back to the calculator",
  backToToolBody: "The policy is written for a tool that runs in your browser and stores no file. Type a limit and a length to get your video bitrate.",
  aboutBackBody: "Both calculators run in your browser, take figures rather than files, and give a planning figure to set before you export. The file size calculator starts from the bitrate your export will use.",
} satisfies Record<string, string>;

export type UiStringKey = keyof typeof primary;
export type UiStrings = Record<UiStringKey, string>;

const translations: Record<string, Partial<UiStrings>> = {};

export function uiStringsFor(language: string): UiStrings {
  const code = (language || "").trim().toLowerCase();
  const own = translations[code] ?? translations[code.split("-")[0]] ?? {};
  return { ...primary, ...own } as UiStrings;
}

export function formatMessage(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (slot, name: string) => (name in values ? String(values[name]) : slot));
}

export function formatNumber(value: number, language: string, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(language || "en", options).format(value);
}

export function formatPrice(amount: number, currency: string, language: string): string {
  return new Intl.NumberFormat(language || "en", { style: "currency", currency }).format(amount);
}

// The Chrome Web Store build's js/updater.js (the release workflow swaps it in). The store updates
// Horizon Tab itself, so this build has no code that downloads or installs anything.
export const JUST_UPDATED = 'upd:just';
export const canUpdateInPlace = () => false;
export const forgetFolder = async () => {};
export const folderName = async () => '';
export async function installUpdate() { throw new Error('The Chrome Web Store keeps Horizon Tab up to date.'); }

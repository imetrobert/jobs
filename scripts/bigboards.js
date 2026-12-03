// Keeps this app focused on jobs NOT on LinkedIn or Indeed (he already searches those himself).
// A posting whose apply link points at one of these sites is dropped before it is stored or scored.
// Turn the filter off for one run with the environment value SKIP_BIG_BOARDS=off.
const BIG_BOARD_NAMES = ['linkedin', 'indeed', 'glassdoor', 'ziprecruiter', 'monster', 'workopolis', 'simplyhired']

export function isBigBoardUrl(url) {
  let host
  try { host = new URL(String(url)).hostname.toLowerCase() } catch { return false }
  return host.split('.').some(part => BIG_BOARD_NAMES.includes(part))
}

/** A stable client-side preview bucket for a flag and an account ID. */
export function rolloutBucket(flag, account) {
  let hash = 0x811c9dc5;
  for (const character of JSON.stringify([flag, account])) {
    hash = Math.imul(hash ^ character.codePointAt(0), 0x01000193);
  }
  return (hash >>> 0) % 100;
}

export function isInRollout({ enabled, percentage, flag, account }) {
  return enabled && Boolean(account) && rolloutBucket(flag, account) < percentage;
}

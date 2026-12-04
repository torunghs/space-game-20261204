// LUMEN DRIFT — the discovery log.
// One job: the ship's journal of what was found, newest first, kept short
// enough to read at a glance.

export const LOG_KINDS = {
  info: '#8fa8cc',
  discovery: '#ffe9a8',
  warning: '#ff8a7a',
  good: '#7be495',
};

/** An empty log with room for the last few entries. */
export function createLog(limit = 7) {
  return { entries: [], limit };
}

/** Add one line to the log, stamping it with the mission clock. */
export function addLogEntry(log, text, kind, clockSeconds) {
  const minutes = Math.floor(clockSeconds / 60);
  const seconds = Math.floor(clockSeconds % 60);
  const stamp = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  log.entries.unshift({ text, kind: kind || 'info', stamp });
  if (log.entries.length > log.limit) log.entries.length = log.limit;
  return log.entries[0];
}

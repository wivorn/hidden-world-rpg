// Things to do a moment from now, on game time: schedule(1.5, () => npcSay(mom, '...')). Unlike setTimeout they
// wait while the game isn't running (a hidden tab, a crash), so a line or a sound never lands out of its moment. For
// what happens in the game; page timing (toasts, notices) still uses setTimeout.

const SCHEDULED = [];

export function schedule(seconds, fn) {
  SCHEDULED.push({ t: seconds, fn });
}

// Called every frame by update().
export function updateSchedule(dt) {
  const due = [];
  for (let i = SCHEDULED.length - 1; i >= 0; i--) {
    if ((SCHEDULED[i].t -= dt) <= 0) due.push(...SCHEDULED.splice(i, 1));
  }
  // in the order they were scheduled; anything they schedule waits for the next frame
  for (const s of due.reverse()) s.fn();
}

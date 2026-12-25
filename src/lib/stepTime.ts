// A number with nothing in front that would change it: in "1 1/2 hours" the 2 is not the time.
const TIME = /(?<![\d./])(\d+(?:\.\d+)?)\s*(?:(?:h|hrs?|hours?)\b(?:\s*(?:and\s*)?(\d+)\s*min(?:ute)?s?\b)?|(min(?:ute)?s?)\b)/i;

/** Seconds of the first time named in a step: "bake 12 min" is 720. 0 when there is none. */
export function secondsIn(step: string): number {
  const [, amount, extraMinutes, inMinutes] = step.match(TIME) ?? [];
  if (!amount) return 0;
  return inMinutes ? Number(amount) * 60 : Number(amount) * 3600 + Number(extraMinutes ?? 0) * 60;
}

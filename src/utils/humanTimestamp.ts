import { unpack } from 'liepoch';

// 12 for the timestamp and 3 for the logical labels
// (assuming #99 is the maximum label even though it can go to 65535)
export const HUMAN_TIMESTAMP_LENGTH = 15;

/**
 * Render the timestamp from the liepoch string as a short, readable label
 * @param timestamp Timestamp from liepoch
 * @returns human readable timestamp
 */
export const humanTimestamp = (timestamp: string) => {
  // unpack gives the real Date + logical counter
  const { date, logical } = unpack(timestamp);
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  const ms = String(date.getMilliseconds()).padStart(3, '0');
  const label = `${hh}:${mm}:${ss}.${ms}`;
  // Logical label in case multiple events happen in the same ms
  const suffix = logical > 0 ? `#${logical}` : '';
  return (label + suffix).padEnd(label.length + 3, ' ');
};

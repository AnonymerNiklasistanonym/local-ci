import { unpack } from 'liepoch';

export const HUMAN_TIMESTAMP_LABEL_LENGTH = 12;

/**
 * Render the timestamp from the liepoch string as a short, readable label
 * @param timestamp Timestamp from liepoch
 * @returns human readable timestamp
 */
export const humanTimestamp = (timestamp: string) => {
  const { date, logical } = unpack(timestamp);
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  const ms = String(date.getMilliseconds()).padStart(3, '0');
  const label = `${hh}:${mm}:${ss}.${ms}`;
  const suffix = logical > 0 ? `#${logical}` : '';
  return label + suffix;
};

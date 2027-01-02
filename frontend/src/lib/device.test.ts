import { expect, it } from 'vitest';
import { deviceName } from './device';
import { timeAgo } from './timeAgo';

it('names the browser and the system', () => {
  const chrome = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130.0 Safari/537.36';
  expect(deviceName(chrome)).toBe('Chrome · Windows');
  expect(deviceName(`${chrome} Edg/130.0`)).toBe('Edge · Windows');
  expect(
    deviceName('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Version/18.0 Safari/604.1'),
  ).toBe('Safari · iPhone');
  expect(deviceName('curl/8.0')).toBe('Unknown device');
  expect(deviceName(null)).toBe('Unknown device');
});

it('says how long ago something was', () => {
  const now = Date.parse('2027-01-02T12:00:00Z');
  expect(timeAgo('2027-01-02T11:59:40Z', now)).toBe('Just now');
  expect(timeAgo('2027-01-02T11:59:00Z', now)).toBe('1 minute ago');
  expect(timeAgo('2027-01-02T09:30:00Z', now)).toBe('2 hours ago');
  expect(timeAgo('2026-12-27T12:00:00Z', now)).toBe('6 days ago');
});

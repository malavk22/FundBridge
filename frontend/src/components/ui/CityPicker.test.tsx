// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, expect, it } from 'vitest';
import { CityPicker } from './CityPicker';

afterEach(cleanup);

const locations = [
  { id: 'b', state: 'Gujarat', city: 'Surat' },
  { id: 'c', state: 'Maharashtra', city: 'Pune' },
  { id: 'a', state: 'Uttar Pradesh', city: 'Agra' },
];
function Form() {
  const [id, setId] = useState('b');
  return (
    <>
      <CityPicker id="city" aria-label="City" locations={locations} value={id} onChange={setId} />
      <output>{id}</output>
    </>
  );
}
const input = () => screen.getByLabelText('City') as HTMLInputElement;
const type = (value: string) => fireEvent.change(input(), { target: { value } });
const chosen = () => screen.getByRole('status').textContent;

it('lists the cities A to Z by city, as "City, State"', () => {
  render(<Form />);
  const options = [...document.querySelectorAll('option')].map((option) => option.value);
  expect(options).toEqual(['Agra, Uttar Pradesh', 'Pune, Maharashtra', 'Surat, Gujarat']);
  expect(input().value).toBe('Surat, Gujarat');
});

it('chooses a city from the list, and clears it with an empty text', () => {
  render(<Form />);
  type('pune, maharashtra');
  expect(chosen()).toBe('c');
  expect(input().value).toBe('Pune, Maharashtra');
  type('');
  expect(chosen()).toBe('');
});

it('goes back to the last choice when the text is not a city', () => {
  render(<Form />);
  type('Pu');
  expect(input().value).toBe('Pu');
  fireEvent.blur(input());
  expect(input().value).toBe('Surat, Gujarat');
  expect(chosen()).toBe('b');
});

it('Enter takes the first city that starts with the text', () => {
  render(<Form />);
  type('ag');
  fireEvent.keyDown(input(), { key: 'Enter' });
  expect(chosen()).toBe('a');
  expect(input().value).toBe('Agra, Uttar Pradesh');
});

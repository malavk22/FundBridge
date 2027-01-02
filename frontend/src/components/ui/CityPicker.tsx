import { useState, type KeyboardEvent } from 'react';
import type { Location } from '../../api/lookups';
import { Input } from './Input';

type CityPickerProps = {
  id: string;
  locations: Location[];
  value: string; // the id of the chosen city, or ''
  onChange: (id: string) => void;
  'aria-label'?: string;
};

export const cityName = (place: Location) => `${place.city}, ${place.state}`;

// A text input with the browser's own suggestion list: typing filters the cities, sorted A to Z.
// Only a city from the list counts. Other text goes back to the last choice when the input is left.
export function CityPicker({ id, locations, value, onChange, ...rest }: CityPickerProps) {
  const [typed, setTyped] = useState<string | null>(null); // null: not typing now
  const cities = [...locations].sort((a, b) => cityName(a).localeCompare(cityName(b)));
  const chosen = cities.find((place) => place.id === value);

  function change(text: string) {
    const match = cities.find((place) => cityName(place).toLowerCase() === text.toLowerCase());
    setTyped(match ? null : text);
    if (match) onChange(match.id);
    else if (!text) onChange('');
  }

  // Enter takes the first city that starts with the text, instead of sending the form half typed
  function pickFirst(event: KeyboardEvent) {
    if (event.key !== 'Enter' || !typed) return;
    event.preventDefault();
    const first = cities.find((place) =>
      cityName(place).toLowerCase().startsWith(typed.toLowerCase()),
    );
    if (first) change(cityName(first));
  }

  return (
    <>
      <Input
        id={id}
        list={`${id}-list`}
        autoComplete="off"
        placeholder="Type to search a city"
        value={typed ?? (chosen ? cityName(chosen) : '')}
        onChange={(event) => change(event.target.value)}
        onKeyDown={pickFirst}
        onFocus={(event) => event.target.select()}
        onBlur={() => setTyped(null)}
        {...rest}
      />
      <datalist id={`${id}-list`}>
        {cities.map((place) => (
          <option key={place.id} value={cityName(place)} />
        ))}
      </datalist>
    </>
  );
}

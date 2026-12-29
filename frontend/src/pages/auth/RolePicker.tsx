import type { UseFormRegisterReturn } from 'react-hook-form';

const roles = [
  { value: 'FOUNDER', title: 'Founder', text: 'I am raising money for my startup.' },
  { value: 'INVESTOR', title: 'Investor', text: 'I invest as an angel, network or fund.' },
] as const;

type RolePickerProps = { selected: string; field: UseFormRegisterReturn };

// Two radio cards. The real radio inputs are hidden but still work with the keyboard.
export function RolePicker({ selected, field }: RolePickerProps) {
  return (
    <fieldset className="mb-[18px]">
      <legend className="mb-2 text-[13px] font-medium text-ink">I am a</legend>
      <div className="flex gap-2.5">
        {roles.map((role) => {
          const isSelected = selected === role.value;
          return (
            <label
              key={role.value}
              className={`flex-1 cursor-pointer rounded-xl p-4 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink ${
                isSelected ? 'border-2 border-ink p-[15px]' : 'border border-field'
              }`}
            >
              <input type="radio" value={role.value} className="sr-only" {...field} />
              <span className="flex items-center justify-between">
                <span className="text-base font-semibold text-ink">{role.title}</span>
                <span
                  aria-hidden="true"
                  className={`h-4 w-4 rounded-full ${isSelected ? 'border-[5px] border-ink' : 'border border-field'}`}
                />
              </span>
              <span className="mt-1.5 block text-[13px] leading-[1.5]">{role.text}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

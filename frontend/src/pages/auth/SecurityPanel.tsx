import { CheckPoints } from '../landing/CheckPoints';

const points = [
  { title: 'Watermarked documents', text: 'Every file carries the viewer’s email.' },
  { title: 'Two-factor login', text: 'Add an authenticator app to your account.' },
  { title: 'Every view logged', text: 'A tamper-proof record of who opened what.' },
];

// Smaller right-hand panel for the account pages (verify email, forgot and reset password)
export function SecurityPanel() {
  return (
    <div className="w-[360px] max-w-full">
      <p className="font-mono text-label uppercase tracking-[0.08em] text-green-ink">
        Built for trust
      </p>
      <h2 className="mb-4 mt-3 text-[28px] font-normal leading-[1.15] tracking-[-0.03em] text-ink">
        Your account stays protected
      </h2>
      <CheckPoints points={points} />
    </div>
  );
}

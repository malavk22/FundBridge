import { AudienceSection } from './AudienceSection';
import { BuiltForStrip } from './BuiltForStrip';
import { DataRoomSection } from './DataRoomSection';
import { HeroSection } from './HeroSection';
import { HowItWorksSection } from './HowItWorksSection';
import { MatchScoreSection } from './MatchScoreSection';
import { VerificationSection } from './VerificationSection';

// The sections are added one by one, in the order of docs/12-design.md section 7.
export default function LandingPage() {
  return (
    <>
      <HeroSection />
      <BuiltForStrip />
      <AudienceSection />
      <MatchScoreSection />
      <VerificationSection />
      <HowItWorksSection />
      <DataRoomSection />
    </>
  );
}

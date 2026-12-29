import { AudienceSection } from './AudienceSection';
import { BuiltForStrip } from './BuiltForStrip';
import { HeroSection } from './HeroSection';
import { MatchScoreSection } from './MatchScoreSection';

// The sections are added one by one, in the order of docs/12-design.md section 7.
export default function LandingPage() {
  return (
    <>
      <HeroSection />
      <BuiltForStrip />
      <AudienceSection />
      <MatchScoreSection />
    </>
  );
}

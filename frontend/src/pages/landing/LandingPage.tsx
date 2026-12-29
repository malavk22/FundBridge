import { AudienceSection } from './AudienceSection';
import { BuiltForStrip } from './BuiltForStrip';
import { DataRoomSection } from './DataRoomSection';
import { FaqSection } from './FaqSection';
import { FinalCta } from './FinalCta';
import { HeroSection } from './HeroSection';
import { HowItWorksSection } from './HowItWorksSection';
import { MatchScoreSection } from './MatchScoreSection';
import { PipelineSection } from './PipelineSection';
import { StatsBand } from './StatsBand';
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
      <PipelineSection />
      <StatsBand />
      <FaqSection />
      <FinalCta />
    </>
  );
}

import LandingCta from './landing-cta'
import LandingFaq from './landing-faq'
import LandingFeatures from './landing-features'
import LandingHero from './landing-hero'
import LandingPlans from './landing-plans'
import LandingSteps from './landing-steps'

const HomePage = () => (
  <main className="page landing">
    <LandingHero />
    <LandingFeatures />
    <LandingSteps />
    <LandingPlans />
    <LandingFaq />
    <LandingCta />
  </main>
)

export default HomePage

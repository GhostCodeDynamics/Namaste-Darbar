import { useEffect } from 'react';
import { About } from '../components/About';
import { PageLayout } from '../components/PageLayout';
import { WhyChooseUs } from '../components/WhyChooseUs';

export function AboutPage() {
  useEffect(() => {
    document.title = 'About Us · Namaste Darbar';
  }, []);

  return (
    <PageLayout
      eyebrow="Namaste Darbar · Tarapur"
      title="About Us"
      subtitle="A complete family & fast food restaurant in Tarapur Main Market serving authentic Indian flavors and warm hospitality."
    >
      <About />
      <WhyChooseUs />
    </PageLayout>
  );
}

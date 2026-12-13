import { useEffect } from 'react';
import { PageLayout } from '../components/PageLayout';
import { Reviews } from '../components/Reviews';

export function ReviewsPage() {
  useEffect(() => {
    document.title = 'Guest Reviews · Namaste Darbar';
  }, []);

  return (
    <PageLayout
      eyebrow="Namaste Darbar · 4.8 / 5 on Google"
      title="Guest Reviews"
      subtitle="Trusted by families across Tarapur and Munger for flavorful food, generous portions, and warm hospitality."
    >
      <Reviews />
    </PageLayout>
  );
}

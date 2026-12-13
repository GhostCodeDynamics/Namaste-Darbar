import { useEffect } from 'react';
import { Gallery } from '../components/Gallery';
import { PageLayout } from '../components/PageLayout';

export function GalleryPage() {
  useEffect(() => {
    document.title = 'Gallery · Namaste Darbar';
  }, []);

  return (
    <PageLayout
      eyebrow="Namaste Darbar · Tarapur"
      title="Photo Gallery"
      subtitle="Real food, family dining moments, and restaurant photographs from Namaste Darbar in Tarapur."
    >
      <Gallery />
    </PageLayout>
  );
}

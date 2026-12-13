import { useEffect } from 'react';
import { PageLayout } from '../components/PageLayout';
import { Reservation } from '../components/Reservation';

export function ReservationPage() {
  useEffect(() => {
    document.title = 'Reserve a Table · Namaste Darbar';
  }, []);

  return (
    <PageLayout
      eyebrow="Namaste Darbar · Tarapur"
      title="Reserve a Table"
      subtitle="Book a family table or group gathering — your enquiry is saved in our restaurant desk and ready to confirm on WhatsApp."
    >
      <Reservation />
    </PageLayout>
  );
}

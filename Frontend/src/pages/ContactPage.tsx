import { useEffect } from 'react';
import { Contact } from '../components/Contact';
import { PageLayout } from '../components/PageLayout';
import { VisitUs } from '../components/VisitUs';

export function ContactPage() {
  useEffect(() => {
    document.title = 'Contact & Location · Namaste Darbar';
  }, []);

  return (
    <PageLayout
      eyebrow="Tarapur Main Market · In Front of Shiv Market"
      title="Visit & Contact Us"
      subtitle="Open daily 10:00 AM – 10:00 PM for family dining, takeaway parcels, and local delivery enquiries."
    >
      <VisitUs />
      <Contact />
    </PageLayout>
  );
}

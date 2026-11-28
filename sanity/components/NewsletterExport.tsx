// sanity/components/NewsletterExport.tsx
// Studio pane (Newsletter subscribers): how many people have subscribed, and a
// CSV download in the format Brevo's "Import contacts" expects (EMAIL column).

import { useEffect, useState } from 'react';
import { Box, Button, Card, Flex, Heading, Spinner, Stack, Text } from '@sanity/ui';
import { useClient } from 'sanity';

type Subscriber = { email?: string; subscribedAt?: string };

export default function NewsletterExport() {
  const client = useClient({ apiVersion: '2025-01-01' });
  const [subscribers, setSubscribers] = useState<Subscriber[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    client
      .fetch<Subscriber[]>('*[_type == "newsletterSubscriber" && !(_id in path("drafts.**"))] | order(subscribedAt desc){ email, subscribedAt }')
      .then(setSubscribers)
      .catch((err) => setError(String(err)));
  }, [client]);

  function download() {
    if (!subscribers) return;
    const seen = new Set<string>();
    const rows = subscribers
      .map((s) => ({ email: (s.email || '').trim().toLowerCase(), date: (s.subscribedAt || '').slice(0, 10) }))
      .filter((s) => s.email && !seen.has(s.email) && seen.add(s.email));
    const csv = ['EMAIL,SUBSCRIBED_ON', ...rows.map((r) => `${r.email},${r.date}`)].join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `cairlab-newsletter-subscribers-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <Box padding={4}>
      <Card padding={4} radius={3} shadow={1}>
        <Stack gap={4}>
          <Heading size={2}>Newsletter subscribers</Heading>
          {error && <Text size={1} style={{ color: '#B91C1C' }}>{error}</Text>}
          {!subscribers && !error && <Flex><Spinner /></Flex>}
          {subscribers && (
            <>
              <Text size={2}><strong>{subscribers.length}</strong> people have subscribed on the website.</Text>
              <Text size={1} muted>
                The file has an EMAIL column, ready for Brevo: Contacts → Import contacts → Upload a file. Duplicates are removed.
              </Text>
              <Button text="Download subscribers (CSV)" tone="primary" disabled={!subscribers.length} onClick={download} />
            </>
          )}
        </Stack>
      </Card>
    </Box>
  );
}

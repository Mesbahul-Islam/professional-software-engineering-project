// Mock sign-in (Sprint 3): pick a role instead of entering credentials.
// Frame from the Astryx "login-card" template (centered card on the page background);
// the role choice uses SelectableCard (from the SelectableCardShowcase block).
// There is no real authentication: the role is kept in the URL (?role=cio|pm|sec).
import { useState } from 'react';
import { ShieldCheckIcon } from '@heroicons/react/24/outline';
import { VStack } from '@astryxdesign/core/Layout';
import { Center } from '@astryxdesign/core/Center';
import { Text, Heading } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Icon } from '@astryxdesign/core/Icon';
import { SelectableCard } from '@astryxdesign/core/SelectableCard';
import { D } from './model.js';

export const ROLE_IDS = ['cio', 'pm', 'sec'];

// Standalone sign-in page paints its own background (no app shell), as in the template.
const pageStyle = { minHeight: '100%', backgroundColor: 'var(--color-background-body)' };
const contentStyle = { width: '100%', maxWidth: 480 };

export default function SignIn({ onSignIn }) {
  const [role, setRole] = useState(null);
  return (
    <Center role="main" axis="both" padding={6} style={pageStyle}>
      <VStack gap={4} hAlign="center" style={contentStyle}>
        <VStack gap={2} hAlign="center">
          <Icon icon={ShieldCheckIcon} size="lg" />
          <Text type="body" weight="bold" size="lg">PQC Monitor · {D.meta.organisation}</Text>
        </VStack>
        <Card padding={8} width="100%">
          <VStack gap={4} hAlign="stretch">
            <VStack gap={1} hAlign="center">
              <Heading level={2} accessibilityLevel={1}>Sign in</Heading>
              <Text type="body" color="secondary" size="sm">Choose your role. Each role sees its own dashboard.</Text>
            </VStack>
            <VStack gap={2} hAlign="stretch">
              {ROLE_IDS.map((id) => {
                const r = D.roles[id];
                return (
                  <SelectableCard key={id} label={`${r.section} (${r.label})`} isSelected={role === id} onChange={() => setRole(id)}>
                    <VStack gap={1}>
                      <Heading level={4}>{r.section}</Heading>
                      <Text type="supporting" color="secondary">{r.label} · {r.question}</Text>
                    </VStack>
                  </SelectableCard>
                );
              })}
            </VStack>
            <Button
              label={role ? `Continue to ${D.roles[role].section}` : 'Choose a role to continue'}
              variant="primary"
              size="lg"
              isDisabled={!role}
              onClick={() => onSignIn(role)}
            />
            <Text type="supporting" color="secondary">Mock sign-in for the course demo: no password, no real access control. All data is synthetic.</Text>
          </VStack>
        </Card>
      </VStack>
    </Center>
  );
}

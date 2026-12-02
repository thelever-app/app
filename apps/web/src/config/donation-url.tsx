import { createContext, useContext, type ReactNode } from 'react';

interface Donations {
  readonly donationUrl: string | undefined;
}

const DonationUrlContext = createContext<Donations | undefined>(undefined);

/**
 * Gives every screen below the donation page of TheLever, from the config of the environment; none
 * inside the app of Google Play, whose rules on payments leave donations outside it in doubt.
 */
export function DonationUrlProvider({
  donationUrl,
  children,
}: {
  readonly donationUrl: string | undefined;
  readonly children: ReactNode;
}) {
  return <DonationUrlContext value={{ donationUrl }}>{children}</DonationUrlContext>;
}

/** The donation page of TheLever, if the web shows donations; only below DonationUrlProvider. */
export function useDonationUrl(): string | undefined {
  const donations = useContext(DonationUrlContext);
  if (!donations) throw new Error('The donation page needs a DonationUrlProvider above it');
  return donations.donationUrl;
}

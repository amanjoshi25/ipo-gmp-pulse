import type { IpoRecord } from '@/types/ipo';

export const SAMPLE_SVATANTRA_ID = 'sample-svatantra-microfin';

export function createSampleIpos(): IpoRecord[] {
  const now = new Date();
  const hoursAgo = (h: number) =>
    new Date(now.getTime() - h * 60 * 60 * 1000).toISOString();

  return [
    {
      id: SAMPLE_SVATANTRA_ID,
      name: 'Svatantra Microfin',
      category: 'Mainboard',
      status: 'Upcoming',
      issuePrice: 110,
      lotSize: 136,
      currentGmp: 1,
      valuation: {
        bookValue: 57.89,
        postIssuePB: 1.9,
        peerAvgPB: 1.15,
        roe: 15.63,
        gnpa: 1.42,
      },
      subscription: {
        qib: 0,
        nii: 0,
        retail: 0,
        total: 0,
      },
      source: 'manual',
      lastUpdated: hoursAgo(0),
      isSample: true,
      gmpHistory: [
        { timestamp: hoursAgo(72), gmp: 4, source: 'manual' },
        { timestamp: hoursAgo(48), gmp: 3, source: 'manual' },
        { timestamp: hoursAgo(24), gmp: 2, source: 'manual' },
        { timestamp: hoursAgo(0), gmp: 1, source: 'manual' },
      ],
    },
  ];
}

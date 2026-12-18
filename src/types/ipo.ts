export type IpoCategory = 'Mainboard' | 'SME';

export type IpoStatus = 'Upcoming' | 'Open' | 'Closed' | 'Listed';

export type DataSource = 'manual' | 'scraper';

export interface GmpSnapshot {
  timestamp: string;
  gmp: number;
  source: DataSource;
}

export interface IpoValuation {
  bookValue?: number;
  postIssuePB?: number;
  peerAvgPB?: number;
  roe?: number;
  gnpa?: number;
}

export interface IpoSubscription {
  qib?: number;
  nii?: number;
  retail?: number;
  total?: number;
}

export interface IpoDates {
  openDate?: string;
  closeDate?: string;
  allotmentDate?: string;
  listingDate?: string;
}

export interface IpoRecord {
  id: string;
  slug?: string;
  name: string;
  category: IpoCategory;
  status: IpoStatus;
  issuePrice: number;
  lotSize: number;
  currentGmp: number;
  valuation: IpoValuation;
  subscription?: IpoSubscription;
  dates?: IpoDates;
  ipoSize?: string;
  peRatio?: number;
  registrarName?: string;
  allotmentUrl?: string;
  rhpUrl?: string;
  gmpUpdatedLabel?: string;
  source: DataSource;
  lastUpdated: string;
  gmpHistory: GmpSnapshot[];
  isSample?: boolean;
}

export type StorageMode = 'local' | 'firebase';

export interface LiveSyncResult {
  syncedAt: string;
  activeCount: number;
  removedListedNames: string[];
  records: IpoRecord[];
}

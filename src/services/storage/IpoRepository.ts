import type { DataSource, IpoRecord } from '@/types/ipo';

export interface IpoRepository {
  getAll(): Promise<IpoRecord[]>;
  save(ipo: IpoRecord): Promise<IpoRecord>;
  delete(id: string): Promise<void>;
  appendGmpSnapshot(
    id: string,
    gmp: number,
    source?: DataSource,
  ): Promise<IpoRecord>;
  exportJson(): Promise<string>;
  importJson(rawJson: string): Promise<IpoRecord[]>;
}

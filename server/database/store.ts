import fs from 'fs';
import path from 'path';
import {
  DEFAULT_STATION_CONFIG,
  PREDEFINED_SCENARIOS,
  REPRESENTATIVE_VEHICLES,
} from '../../shared/constants/stationDefaults';
import type { StationConfig } from '../../shared/types/station';

const LOCAL_DATA_DIR = path.resolve(process.cwd(), 'server', 'data');
const LOCAL_DB_FILE = path.join(LOCAL_DATA_DIR, 'local-db.json');

interface LocalDbData {
  config: StationConfig;
  vehicles: typeof REPRESENTATIVE_VEHICLES;
  scenarios: typeof PREDEFINED_SCENARIOS;
  updatedAt: string;
}

export class PersistenceStore {
  private usePostgres = false;
  private dbUrl: string | undefined = process.env.DATABASE_URL;

  public async init(): Promise<{ mode: 'postgres' | 'local-json'; detail: string }> {
    if (this.dbUrl) {
      try {
        const { Pool } = await import('pg');
        const pool = new Pool({ connectionString: this.dbUrl, connectionTimeoutMillis: 2500 });
        await pool.query('SELECT 1');
        await pool.end();
        this.usePostgres = true;
        return { mode: 'postgres', detail: 'Connected to PostgreSQL via DATABASE_URL' };
      } catch (err) {
        this.usePostgres = false;
        this.ensureLocalFile();
        return {
          mode: 'local-json',
          detail: `PostgreSQL unreachable (${(err as Error).message}); using local JSON fallback.`,
        };
      }
    }

    this.ensureLocalFile();
    return {
      mode: 'local-json',
      detail: 'DATABASE_URL not set; using local JSON persistence fallback (server/data/local-db.json).',
    };
  }

  private ensureLocalFile(): void {
    if (!fs.existsSync(LOCAL_DATA_DIR)) {
      fs.mkdirSync(LOCAL_DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(LOCAL_DB_FILE)) {
      const initial: LocalDbData = {
        config: DEFAULT_STATION_CONFIG,
        vehicles: REPRESENTATIVE_VEHICLES,
        scenarios: PREDEFINED_SCENARIOS,
        updatedAt: new Date().toISOString(),
      };
      fs.writeFileSync(LOCAL_DB_FILE, JSON.stringify(initial, null, 2), 'utf-8');
    }
  }

  public getStatus(): { mode: 'postgres' | 'local-json' } {
    return { mode: this.usePostgres ? 'postgres' : 'local-json' };
  }

  public loadConfig(): StationConfig {
    try {
      this.ensureLocalFile();
      const raw = fs.readFileSync(LOCAL_DB_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as LocalDbData;
      return { ...DEFAULT_STATION_CONFIG, ...parsed.config };
    } catch {
      return { ...DEFAULT_STATION_CONFIG };
    }
  }

  public saveConfig(config: StationConfig): void {
    this.ensureLocalFile();
    const raw = fs.readFileSync(LOCAL_DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as LocalDbData;
    parsed.config = config;
    parsed.updatedAt = new Date().toISOString();
    fs.writeFileSync(LOCAL_DB_FILE, JSON.stringify(parsed, null, 2), 'utf-8');
  }
}

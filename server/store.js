import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { v4 as uuid } from 'uuid';
import { seedData } from './data/seed.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const defaultFile = path.join(__dirname, 'data', 'sentinel-db.json');

export class JsonStore {
  constructor(filePath = process.env.SENTINEL_DATA_FILE || defaultFile) {
    this.filePath = path.resolve(filePath);
    this.data = null;
    this.memoryOnly = process.env.VERCEL === '1' || process.env.SENTINEL_MEMORY_STORE === '1';
  }

  async init() {
    if (globalThis.__sentinelData && this.memoryOnly) {
      this.data = globalThis.__sentinelData;
      return;
    }

    if (this.memoryOnly) {
      this.data = {
        ...structuredClone(seedData),
        events: [
          this.event('system', 'Vercel runtime initialized', 'Serverless API loaded seeded operational data for this deployment instance.', 'info')
        ]
      };
      globalThis.__sentinelData = this.data;
      return;
    }

    await fs.mkdir(path.dirname(this.filePath), { recursive: true });
    try {
      const raw = await fs.readFile(this.filePath, 'utf8');
      this.data = JSON.parse(raw);
      let changed = false;
      for (const [collection, records] of Object.entries(seedData)) {
        if (!Array.isArray(records)) continue;
        if (!Array.isArray(this.data[collection])) {
          this.data[collection] = [];
          changed = true;
        }
        for (const record of records) {
          if (!this.data[collection].some((item) => item.id === record.id)) {
            this.data[collection].push(structuredClone(record));
            changed = true;
          }
        }
      }
      if (changed) {
        this.data.events ||= [];
        this.data.events.unshift(this.event('system', 'Sample data expanded', 'New operational records were added to the workspace.', 'info'));
        await this.save();
      }
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      this.data = {
        ...structuredClone(seedData),
        events: [
          this.event('system', 'Sentinel workspace initialized', 'All tenant data loaded from production seed.', 'info')
        ]
      };
      await this.save();
    }
  }

  event(tenantId, title, detail, severity = 'info') {
    return {
      id: uuid(),
      tenantId,
      title,
      detail,
      severity,
      createdAt: new Date().toISOString()
    };
  }

  async save() {
    if (this.memoryOnly) {
      globalThis.__sentinelData = this.data;
      return;
    }
    await fs.writeFile(this.filePath, JSON.stringify(this.data, null, 2));
  }

  list(collection, tenantId) {
    const items = this.data[collection] || [];
    return tenantId ? items.filter((item) => item.tenantId === tenantId) : items;
  }

  get(collection, id) {
    return (this.data[collection] || []).find((item) => item.id === id);
  }

  async insert(collection, payload) {
    const item = { id: uuid(), ...payload };
    this.data[collection].push(item);
    await this.save();
    return item;
  }

  async patch(collection, id, updates) {
    const item = this.get(collection, id);
    if (!item) return null;
    Object.assign(item, updates);
    await this.save();
    return item;
  }

  async appendEvent(tenantId, title, detail, severity = 'info') {
    const event = this.event(tenantId, title, detail, severity);
    this.data.events.unshift(event);
    this.data.events = this.data.events.slice(0, 80);
    await this.save();
    return event;
  }
}

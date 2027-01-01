import { pgTable, serial, text, jsonb, timestamp } from 'drizzle-orm/pg-core';

export const stationConfigsTable = pgTable('station_configs', {
  id: serial('id').primaryKey(),
  stationKey: text('station_key').notNull().unique(),
  config: jsonb('config').notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const vehicleProfilesTable = pgTable('vehicle_profiles', {
  id: text('id').primaryKey(),
  profile: jsonb('profile').notNull(),
});

export const scenariosTable = pgTable('scenarios', {
  id: text('id').primaryKey(),
  definition: jsonb('definition').notNull(),
});

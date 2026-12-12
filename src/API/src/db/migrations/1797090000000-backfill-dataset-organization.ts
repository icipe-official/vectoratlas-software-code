import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Datasets created before organizations existed (or restored from an older
 * dump) have a NULL organization_id, so the map record panel receives
 * `organization: null` and hides the "Provided by" section.
 *
 * All current datasets are provided by Vector Atlas, so credit it to every
 * dataset that has no organization yet. Datasets that already have an
 * organization are never touched, and nothing happens if the Vector Atlas
 * organization does not exist on this database.
 */
export class BackfillDatasetOrganization1797090000000
  implements MigrationInterface
{
  name = 'BackfillDatasetOrganization1797090000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE "dataset"
      SET "organization_id" = (
        SELECT "id"
        FROM "organization"
        WHERE LOWER("name") = 'vector atlas'
        ORDER BY "creation" ASC
        LIMIT 1
      )
      WHERE "organization_id" IS NULL
        AND EXISTS (
          SELECT 1
          FROM "organization"
          WHERE LOWER("name") = 'vector atlas'
        )
    `);
  }

  public async down(): Promise<void> {
    // Intentionally empty: we cannot tell which rows were NULL before the
    // backfill, and clearing credit from datasets would lose data.
  }
}

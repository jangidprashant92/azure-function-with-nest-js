import { Injectable, OnApplicationBootstrap, Optional } from '@nestjs/common';
import { DataSource, Table } from 'typeorm';
const dbURL = process.env.PGHOST;

@Injectable()
export class DbInitService implements OnApplicationBootstrap {
  constructor(@Optional() private readonly dataSource?: DataSource) {}

  async onApplicationBootstrap() {
    if (!dbURL) {
      console.warn('⚠️ No DB_CONN found — skipping DB initialization');
      return;
    }

    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-expect-error
    const queryRunner = this.dataSource.createQueryRunner();
    const hasTable = await queryRunner.hasTable('todos');

    console.log('Table exists:<><><><><><><><>', hasTable);

    if (!hasTable) {
      console.log('🧱 Table "todos" not found. Creating...');

      await queryRunner.createTable(
        new Table({
          name: 'todos',
          columns: [
            {
              name: 'id',
              type: 'uuid',
              isPrimary: true,
            },
            { name: 'title', type: 'varchar' },
            { name: 'completed', type: 'boolean', default: false },
            { name: 'created_at', type: 'timestamptz', default: 'now()' },
          ],
        }),
      );
      console.log('✅ Table "todos" created.');
    } else {
      console.log('✅ Table "todos" already exists.');
    }

    await queryRunner.release();
  }
}

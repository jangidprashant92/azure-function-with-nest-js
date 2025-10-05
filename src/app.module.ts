import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DbInitService } from './db-init.service';
import { TodoModule } from './todos/todo.module';
import { Todo } from './todos/todo.entity';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.PGHOST,
      port: 5432,
      password: process.env.PGPASSWORD,
      username: process.env.PGUSER,
      entities: [Todo],
      database: process.env.PGDATABASE,
      synchronize: true,
      logging: true,
      ssl: {
        rejectUnauthorized: false,
      },
    }),
    TodoModule,
  ],
  controllers: [AppController],
  providers: [AppService, DbInitService],
})
export class AppModule {}

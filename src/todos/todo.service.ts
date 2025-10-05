import { Injectable, NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { Todo } from './todo.entity';
import { CreateTodoDto } from './dto/create-todo.dto';
import { UpdateTodoDto } from './dto/update-todo.dto';

@Injectable()
export class TodoService {
  constructor(
    @InjectRepository(Todo)
    private readonly repo: Repository<Todo>,
  ) {}

  async create(dto: CreateTodoDto) {
    const todo = this.repo.create(dto);
    return this.repo.save(todo);
  }

  async findAll() {
    return this.repo.find({ order: { created_at: 'DESC' } });
  }

  async findOne(id: string) {
    const todo = await this.repo.findOneBy({ id });
    if (!todo) throw new NotFoundException('Todo not found');
    return todo;
  }

  async update(id: string, dto: UpdateTodoDto) {
    const todo = await this.repo.preload({ id, ...dto });
    if (!todo) throw new NotFoundException('Todo not found');
    return this.repo.save(todo);
  }

  async remove(id: string) {
    const res = await this.repo.delete(id);
    if (res.affected === 0) throw new NotFoundException('Todo not found');
    return { deleted: true };
  }
}

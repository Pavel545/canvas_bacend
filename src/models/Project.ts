import { Table, Column, Model, PrimaryKey, AutoIncrement, DataType, HasMany, AllowNull } from 'sequelize-typescript';
import { Page } from './Page';

@Table({ tableName: 'Projects' })
export class Project extends Model {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.INTEGER)
  id!: number;

  @Column(DataType.STRING)
  name!: string;

  @AllowNull(true)
  @Column(DataType.TEXT)
  description!: string;

  @Column(DataType.DATE)
  createdAt!: Date;

  @Column(DataType.DATE)
  updatedAt!: Date;

  @HasMany(() => Page)
  pages!: Page[];
}
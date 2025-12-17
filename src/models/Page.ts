import { Table, Column, Model, PrimaryKey, AutoIncrement, DataType, ForeignKey, BelongsTo } from 'sequelize-typescript';
import { Project } from './Project';

@Table({ tableName: 'Pages' })
export class Page extends Model {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.INTEGER)
  id!: number;

  @ForeignKey(() => Project)
  @Column(DataType.INTEGER)
  projectId!: number;

  @Column(DataType.STRING)
  name!: string;

  @Column(DataType.DATE)
  createdAt!: Date;

  @Column(DataType.DATE)
  updatedAt!: Date;

  @Column(DataType.JSONB)
  data!: object;

  @BelongsTo(() => Project)
  project!: Project;
}
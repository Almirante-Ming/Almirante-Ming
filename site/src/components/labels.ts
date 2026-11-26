import type { Project } from '../lib/schema';

export const STATUS_LABEL: Record<Project['status'], string> = {
  active: 'Ativo',
  maintained: 'Mantido',
  wip: 'Em desenvolvimento',
  archived: 'Arquivado',
};

export const PRIVATE_LABEL = 'Em desenvolvimento · privado';

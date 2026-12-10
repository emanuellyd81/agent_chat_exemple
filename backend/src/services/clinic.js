import { z } from 'zod';
import { db, unwrap } from '../database/client.js';

const uuid = z.string().uuid();
const title = z.string().trim().min(2).max(160);
const optionalText = z.string().trim().max(1000).optional().nullable();
const date = z.iso.date();

export const academic = {
  async subjects() {
    return unwrap(await db.from('subjects').select('id,name,code,teacher,created_at').order('name'));
  },
  async createSubject(args) {
    const input = z.object({ name: title, code: z.string().trim().max(30).optional().nullable(), teacher: z.string().trim().max(120).optional().nullable() }).parse(args);
    return unwrap(await db.from('subjects').insert(input).select().single());
  },
  async deleteSubject(args) {
    const { subject_id } = z.object({ subject_id: uuid }).parse(args);
    return unwrap(await db.from('subjects').delete().eq('id', subject_id).select('id,name').single());
  },
  async activities(args = {}) {
    const input = z.object({ subject_id: uuid.optional(), status: z.enum(['pending','completed']).optional(), from: date.optional(), to: date.optional() }).parse(args);
    let query = db.from('activities').select('id,title,description,type,due_date,status,subject_id,subjects(name,code)').order('due_date', { ascending: true }).limit(100);
    if (input.subject_id) query = query.eq('subject_id', input.subject_id);
    if (input.status) query = query.eq('status', input.status);
    if (input.from) query = query.gte('due_date', input.from);
    if (input.to) query = query.lte('due_date', input.to);
    return unwrap(await query);
  },
  async createActivity(args) {
    const input = z.object({
      title, description: optionalText,
      type: z.enum(['prova','trabalho','exercicio','leitura','outro']).default('outro'),
      due_date: date,
      subject_id: uuid.optional().nullable()
    }).parse(args);
    return unwrap(await db.from('activities').insert(input).select('id,title,description,type,due_date,status,subject_id').single());
  },
  async updateActivity(args) {
    const input = z.object({ activity_id: uuid, title: title.optional(), description: optionalText, type: z.enum(['prova','trabalho','exercicio','leitura','outro']).optional(), due_date: date.optional(), subject_id: uuid.nullable().optional(), status: z.enum(['pending','completed']).optional() }).refine(v => Object.keys(v).length > 1, 'Informe ao menos um campo para atualizar').parse(args);
    const { activity_id, ...changes } = input;
    return unwrap(await db.from('activities').update(changes).eq('id', activity_id).select().single());
  },
  async deleteActivity(args) {
    const { activity_id } = z.object({ activity_id: uuid }).parse(args);
    return unwrap(await db.from('activities').delete().eq('id', activity_id).select('id,title').single());
  }
};

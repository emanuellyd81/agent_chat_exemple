import { z } from 'zod';
import { db, unwrap } from '../database/client.js';

const id = z.string().uuid();
const email = z.email().max(254).transform(v => v.trim().toLowerCase());
const text = z.string().trim().min(2).max(120);
const phone = z.string().trim().regex(/^\+?[0-9 ()-]{8,25}$/);
const date = z.iso.date();

export const clinic = {
  async specialties() { return unwrap(await db.from('specialties').select('id,name,description').order('name')); },
  async doctors(args) {
    const { specialty_id } = z.object({ specialty_id: id.optional() }).parse(args);
    let query = db.from('doctors').select('id,name,specialty_id,specialties(name)').eq('active', true).order('name');
    if (specialty_id) query = query.eq('specialty_id', specialty_id);
    return unwrap(await query);
  },
  async availability(args) {
    const { doctor_id, specialty_id, from, to } = z.object({ doctor_id: id.optional(), specialty_id: id.optional(), from: date, to: date }).refine(v => v.doctor_id || v.specialty_id, 'Informe médico ou especialidade').refine(v => v.from <= v.to && (Date.parse(v.to) - Date.parse(v.from)) <= 31 * 86400000, 'Período máximo: 31 dias').parse(args);
    let query = db.from('available_slots').select('id,doctor_id,doctor_name,specialty_id,specialty_name,starts_at,ends_at').gte('starts_at', `${from}T00:00:00-03:00`).lt('starts_at', `${to}T23:59:59-03:00`).order('starts_at').limit(40);
    if (doctor_id) query = query.eq('doctor_id', doctor_id);
    if (specialty_id) query = query.eq('specialty_id', specialty_id);
    return unwrap(await query);
  },
  async patient(args) {
    const input = z.object({ full_name: text, email, phone }).parse(args);
    const existing = unwrap(await db.from('patients').select('id,full_name,email,phone').eq('email', input.email).maybeSingle());
    if (existing) return existing;
    return unwrap(await db.from('patients').insert(input).select('id,full_name,email,phone').single());
  },
  async appointments(args, sessionId) {
    const { patient_id } = z.object({ patient_id: id }).parse(args);
    return unwrap(await db.from('appointments').select('id,status,created_at,doctor_schedules(starts_at,ends_at,doctors(name,specialties(name)))').eq('conversation_id', sessionId).eq('patient_id', patient_id).order('created_at', { ascending: false }).limit(20));
  },
  async book(args, sessionId) {
    const { patient_id, slot_id } = z.object({ patient_id: id, slot_id: id }).parse(args);
    return unwrap(await db.rpc('book_appointment', { p_patient_id: patient_id, p_slot_id: slot_id, p_conversation_id: sessionId }));
  },
  async cancel(args, sessionId) {
    const { appointment_id } = z.object({ appointment_id: id }).parse(args);
    return unwrap(await db.rpc('cancel_appointment', { p_appointment_id: appointment_id, p_conversation_id: sessionId }));
  }
};

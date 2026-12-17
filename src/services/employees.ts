import { supabase } from '../lib/supabase';
import type { Employee } from '../types';
import { toAppError } from './errors';

/** All employees visible to the caller (managers: the whole team; employees: themselves). */
export async function listEmployees(): Promise<Employee[]> {
  const { data, error } = await supabase.from('employees').select('*').order('name');
  if (error) throw toAppError(error, 'load the team');
  return data;
}

export async function getEmployee(id: string): Promise<Employee | null> {
  const { data, error } = await supabase.from('employees').select('*').eq('id', id).maybeSingle();
  if (error) throw toAppError(error, 'load this employee');
  return data;
}

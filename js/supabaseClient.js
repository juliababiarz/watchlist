import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const KEY_MAP = {
  originalEntry: 'original_entry',
  yearHint: 'year_hint',
  isCollection: 'is_collection',
  isTv: 'is_tv',
  myRating: 'my_rating',
  fetchStatus: 'fetch_status',
  fetchError: 'fetch_error'
};

function toRow(movie){
  const row = {};
  for(const [k,v] of Object.entries(movie)){
    row[KEY_MAP[k] || k] = v;
  }
  return row;
}

function fromRow(row){
  return {
    id: row.id,
    title: row.title,
    originalEntry: row.original_entry,
    hint: row.hint,
    yearHint: row.year_hint,
    isCollection: row.is_collection,
    isTv: row.is_tv,
    watched: row.watched,
    myRating: row.my_rating,
    data: row.data,
    fetchStatus: row.fetch_status,
    fetchError: row.fetch_error,
    position: row.position
  };
}

export async function getAllMovies(){
  const { data, error } = await supabase.from('movies').select('*').order('position', { ascending: true });
  if(error){ console.error('getAllMovies failed', error); return []; }
  return data.map(fromRow);
}

export async function insertMovie(movie){
  const { error } = await supabase.from('movies').insert(toRow(movie));
  if(error) console.error('insertMovie failed', error);
}

export async function updateMovie(id, patch){
  const { error } = await supabase.from('movies').update(toRow(patch)).eq('id', id);
  if(error) console.error('updateMovie failed', error);
}

export async function deleteMovie(id){
  const { error } = await supabase.from('movies').delete().eq('id', id);
  if(error) console.error('deleteMovie failed', error);
}

export async function getMinPosition(){
  const { data, error } = await supabase.from('movies').select('position').order('position', { ascending: true }).limit(1);
  if(error || !data || data.length === 0) return 0;
  return data[0].position;
}

export async function getSetting(key){
  const { data, error } = await supabase.from('settings').select('value').eq('key', key).maybeSingle();
  if(error){ console.error('getSetting failed', error); return null; }
  return data ? data.value : null;
}

export async function upsertSetting(key, value){
  const { error } = await supabase.from('settings').upsert({ key, value });
  if(error) console.error('upsertSetting failed', error);
}

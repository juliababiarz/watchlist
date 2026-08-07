export function escapeHtml(s){
  return String(s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
export function escapeAttr(s){ return escapeHtml(s); }

export function parseYear(y){
  if(!y) return null;
  const m = String(y).match(/(\d{4})/);
  return m ? parseInt(m[1],10) : null;
}
export function parseRuntime(r){
  if(!r) return null;
  const m = String(r).match(/(\d+)/);
  return m ? parseInt(m[1],10) : null;
}
export function genresOf(m){
  if(!m.data || !m.data.Genre || m.data.Genre === 'N/A') return [];
  return m.data.Genre.split(',').map(s=>s.trim()).filter(Boolean);
}

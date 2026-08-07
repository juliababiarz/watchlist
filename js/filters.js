import { parseYear, parseRuntime, genresOf } from './utils.js';

export function matchesFilters(m, filters){
  const f = filters;
  if(f.watched === 'watched' && !m.watched) return false;
  if(f.watched === 'unwatched' && m.watched) return false;

  if(f.search){
    const q = f.search.toLowerCase();
    const hay = [
      m.title,
      m.data && m.data.Plot,
      m.data && m.data.Director,
      m.data && m.data.Actors
    ].filter(Boolean).join(' ').toLowerCase();
    if(!hay.includes(q)) return false;
  }

  if(f.genres.size > 0){
    const g = genresOf(m);
    let hit = false;
    for(const wanted of f.genres){ if(g.includes(wanted)){ hit = true; break; } }
    if(!hit) return false;
  }

  const year = m.data ? parseYear(m.data.Year) : null;
  if(f.yearMin != null && (year == null || year < f.yearMin)) return false;
  if(f.yearMax != null && (year == null || year > f.yearMax)) return false;

  const runtime = m.data ? parseRuntime(m.data.Runtime) : null;
  if(f.runtimeMin != null && (runtime == null || runtime < f.runtimeMin)) return false;
  if(f.runtimeMax != null && (runtime == null || runtime > f.runtimeMax)) return false;

  if(f.director){
    const dq = f.director.toLowerCase();
    const d = (m.data && m.data.Director || '').toLowerCase();
    if(!d.includes(dq)) return false;
  }

  if(f.actor){
    const aq = f.actor.toLowerCase();
    const a = (m.data && m.data.Actors || '').toLowerCase();
    if(!a.includes(aq)) return false;
  }

  return true;
}

export function sortMovies(list, sort){
  const arr = list.slice();
  switch(sort){
    case 'title': arr.sort((a,b)=>a.title.localeCompare(b.title)); break;
    case 'year-desc': arr.sort((a,b)=>(parseYear(b.data&&b.data.Year)||0)-(parseYear(a.data&&a.data.Year)||0)); break;
    case 'year-asc': arr.sort((a,b)=>(parseYear(a.data&&a.data.Year)||9999)-(parseYear(b.data&&b.data.Year)||9999)); break;
    case 'runtime-desc': arr.sort((a,b)=>(parseRuntime(b.data&&b.data.Runtime)||0)-(parseRuntime(a.data&&a.data.Runtime)||0)); break;
    case 'runtime-asc': arr.sort((a,b)=>(parseRuntime(a.data&&a.data.Runtime)||9999)-(parseRuntime(b.data&&b.data.Runtime)||9999)); break;
    case 'rating-desc': arr.sort((a,b)=>(parseFloat(b.data&&b.data.imdbRating)||0)-(parseFloat(a.data&&a.data.imdbRating)||0)); break;
    case 'original': arr.sort((a,b)=>(a.position||0)-(b.position||0)); break;
    default: break;
  }
  return arr;
}

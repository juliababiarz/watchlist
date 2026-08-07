import { getAllMovies, insertMovie, updateMovie, deleteMovie, getMinPosition, getSetting, upsertSetting } from './supabaseClient.js';
import { fetchOneMovie } from './omdb.js';
import { render, buildGenreFilters, buildDirectorList, setFiltersCollapsed } from './render.js';

const state = {
  apiKey: '',
  movies: [],
  filters: { search:'', watched:'all', genres:new Set(), yearMin:null, yearMax:null, runtimeMin:null, runtimeMax:null, director:'', actor:'' },
  sort: 'original'
};

function refreshLists(){
  buildGenreFilters(state, (genre, checked)=>{
    if(checked) state.filters.genres.add(genre);
    else state.filters.genres.delete(genre);
    render(state, handlers);
  });
  buildDirectorList(state);
}

function draw(){
  render(state, handlers);
}

async function persistFetchResult(movie){
  await updateMovie(movie.id, { data: movie.data, fetchStatus: movie.fetchStatus, fetchError: movie.fetchError });
  draw();
}

const handlers = {
  onToggleWatched(movie, checked){
    movie.watched = checked;
    draw();
    updateMovie(movie.id, { watched: checked });
  },
  onRatingChange(movie, value){
    movie.myRating = value;
    updateMovie(movie.id, { myRating: value });
  },
  onDelete(movie){
    state.movies = state.movies.filter(m=>m.id!==movie.id);
    refreshLists();
    draw();
    deleteMovie(movie.id);
  },
  async onEditSave(movie, newTitle){
    movie.title = newTitle || movie.title;
    movie.data = null;
    movie.fetchStatus = 'idle';
    movie.fetchError = null;
    draw();
    await updateMovie(movie.id, { title: movie.title, data: null, fetchStatus: 'idle', fetchError: null });
    await fetchOneMovie(movie, state.apiKey, { onLoadingStart: draw, onSettled: persistFetchResult });
    refreshLists();
  }
};

function openSettings(){
  document.getElementById('settings-panel').classList.add('open');
}

async function fetchAllMissing(){
  if(!state.apiKey){
    openSettings();
    return;
  }
  const todo = state.movies.filter(m => !m.data && m.fetchStatus !== 'loading');
  if(todo.length === 0) return;
  const btn = document.getElementById('fetch-all-btn');
  btn.disabled = true;
  const progEl = document.getElementById('fetch-progress');
  const barFill = document.getElementById('fetch-bar-fill');
  const progText = document.getElementById('fetch-progress-text');
  progEl.style.display = 'flex';
  let done = 0;
  for(const movie of todo){
    await fetchOneMovie(movie, state.apiKey, { onLoadingStart: draw, onSettled: persistFetchResult });
    done++;
    barFill.style.width = Math.round(done/todo.length*100) + '%';
    progText.textContent = done + ' / ' + todo.length;
    await new Promise(r=>setTimeout(r, 220));
  }
  btn.disabled = false;
  setTimeout(()=>{ progEl.style.display = 'none'; }, 1500);
  refreshLists();

  const failed = todo.filter(m => m.fetchStatus === 'error');
  const keyErrors = failed.filter(m => /invalid api key/i.test(m.fetchError || ''));
  const statusEl = document.getElementById('key-status');
  if(keyErrors.length > 0 && keyErrors.length === todo.length){
    openSettings();
    statusEl.innerHTML = 'Every request came back "Invalid API key." OMDb keys need to be activated by email before they work — check your inbox (and spam folder) for a confirmation link from OMDb, click it, then try fetching again.';
    statusEl.style.color = 'var(--red)';
  } else if(failed.length > 0){
    statusEl.textContent = failed.length + ' of ' + todo.length + ' titles couldn\'t be matched — check the red labels on those cards, or edit the title to try a more specific search.';
    statusEl.style.color = 'var(--text-dim)';
  }
}

document.getElementById('search-input').addEventListener('input', e=>{
  state.filters.search = e.target.value.trim();
  draw();
});
document.querySelectorAll('input[name=watched]').forEach(r=>{
  r.addEventListener('change', e=>{ state.filters.watched = e.target.value; draw(); });
});
document.getElementById('year-min').addEventListener('input', e=>{
  state.filters.yearMin = e.target.value ? parseInt(e.target.value,10) : null; draw();
});
document.getElementById('year-max').addEventListener('input', e=>{
  state.filters.yearMax = e.target.value ? parseInt(e.target.value,10) : null; draw();
});
document.getElementById('runtime-min').addEventListener('input', e=>{
  state.filters.runtimeMin = e.target.value ? parseInt(e.target.value,10) : null; draw();
});
document.getElementById('runtime-max').addEventListener('input', e=>{
  state.filters.runtimeMax = e.target.value ? parseInt(e.target.value,10) : null; draw();
});
document.getElementById('director-filter').addEventListener('input', e=>{
  state.filters.director = e.target.value.trim(); draw();
});
document.getElementById('actor-filter').addEventListener('input', e=>{
  state.filters.actor = e.target.value.trim(); draw();
});
document.getElementById('clear-filters').addEventListener('click', ()=>{
  state.filters = { search:'', watched:'all', genres:new Set(), yearMin:null, yearMax:null, runtimeMin:null, runtimeMax:null, director:'', actor:'' };
  document.getElementById('search-input').value = '';
  document.querySelector('input[name=watched][value=all]').checked = true;
  document.getElementById('year-min').value = '';
  document.getElementById('year-max').value = '';
  document.getElementById('runtime-min').value = '';
  document.getElementById('runtime-max').value = '';
  document.getElementById('director-filter').value = '';
  document.getElementById('actor-filter').value = '';
  refreshLists();
  draw();
});
document.getElementById('sort-select').addEventListener('change', e=>{
  state.sort = e.target.value; draw();
});

document.getElementById('filters-toggle').addEventListener('click', ()=>{
  const body = document.getElementById('filters-body');
  const nowCollapsed = !body.classList.contains('collapsed');
  setFiltersCollapsed(nowCollapsed);
  localStorage.setItem('watchlist:filters-collapsed', nowCollapsed ? '1' : '0');
});

document.getElementById('settings-toggle').addEventListener('click', ()=>{
  document.getElementById('settings-panel').classList.toggle('open');
});
document.getElementById('save-key-btn').addEventListener('click', async ()=>{
  const val = document.getElementById('api-key-input').value.trim();
  if(!val) return;
  state.apiKey = val;
  await upsertSetting('omdb-api-key', val);
  document.getElementById('key-status').textContent = 'Key saved. You can now fetch movie data.';
  document.getElementById('key-status').style.color = 'var(--gold)';
});
document.getElementById('fetch-all-btn').addEventListener('click', fetchAllMissing);
document.getElementById('add-form').addEventListener('submit', async e=>{
  e.preventDefault();
  const input = document.getElementById('add-input');
  const title = input.value.trim();
  if(!title) return;
  const minPos = await getMinPosition();
  const movie = {
    id: 'custom-' + Date.now(),
    title, originalEntry:title, hint:null, yearHint:null,
    isCollection:false, isTv:false, watched:false, myRating:null,
    data:null, fetchStatus:'idle', fetchError:null,
    position: minPos - 1
  };
  state.movies.unshift(movie);
  input.value = '';
  draw();
  await insertMovie(movie);
  await fetchOneMovie(movie, state.apiKey, { onLoadingStart: draw, onSettled: persistFetchResult });
  refreshLists();
});

async function init(){
  state.movies = await getAllMovies();

  const key = await getSetting('omdb-api-key');
  if(key){
    state.apiKey = key;
    document.getElementById('api-key-input').value = key;
    document.getElementById('key-status').textContent = 'Key saved.';
    document.getElementById('key-status').style.color = 'var(--text-dim)';
  } else {
    openSettings();
  }

  refreshLists();
  draw();

  const collapsedStored = localStorage.getItem('watchlist:filters-collapsed');
  if(collapsedStored != null){
    setFiltersCollapsed(collapsedStored === '1');
  } else {
    setFiltersCollapsed(window.innerWidth <= 820);
  }
}

init();

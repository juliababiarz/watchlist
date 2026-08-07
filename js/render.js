import { escapeHtml, escapeAttr, genresOf } from './utils.js';
import { matchesFilters, sortMovies } from './filters.js';

function cardHtml(m){
  const d = m.data;
  const poster = d && d.Poster && d.Poster !== 'N/A' ? d.Poster : null;
  const year = d ? escapeHtml(d.Year || '') : '';
  const runtime = d && d.Runtime && d.Runtime !== 'N/A' ? d.Runtime : '';
  const rating = d && d.imdbRating && d.imdbRating !== 'N/A' ? d.imdbRating : null;
  const genres = genresOf(m);
  const director = d && d.Director && d.Director !== 'N/A' ? d.Director : '';
  const actors = d && d.Actors && d.Actors !== 'N/A' ? d.Actors : '';
  const plot = d && d.Plot && d.Plot !== 'N/A' ? d.Plot : '';

  let badge = '';
  if(m.fetchStatus === 'loading') badge = '<div class="status-badge loading">Fetching…</div>';
  else if(m.fetchStatus === 'error') badge = `<div class="status-badge error">${escapeHtml(m.fetchError || 'Not found')}</div>`;

  return `
  <div class="card" data-id="${m.id}">
    ${badge}
    <div class="poster">
      ${poster ? `<img src="${escapeAttr(poster)}" alt="${escapeAttr(m.title)} poster" loading="lazy">` : `<span class="placeholder">NO<br>POSTER</span>`}
    </div>
    <div class="perf-col"><div class="perf-dots"></div></div>
    <div class="info">
      <div class="title-row">
        <h3>${escapeHtml(m.title)}</h3>
        <span class="yr">${year}</span>
      </div>
      <div class="meta-line">
        ${runtime ? `<span>${escapeHtml(runtime)}</span>` : ''}
        ${rating ? `<span>&#9733; ${escapeHtml(rating)}</span>` : ''}
        ${d && d.Type === 'series' ? `<span>Series</span>` : ''}
      </div>
      ${genres.length ? `<div class="tags">${genres.map(g=>`<span class="tag">${escapeHtml(g)}</span>`).join('')}</div>` : ''}
      ${plot ? `<div class="plot">${escapeHtml(plot)}</div>` : (!d ? `<div class="plot" style="color:var(--text-faint);">No data yet — click Fetch movie data, or edit the title below if it wasn't found.</div>` : '')}
      ${director ? `<div class="credits"><b>Dir:</b> ${escapeHtml(director)}</div>` : ''}
      ${actors ? `<div class="credits"><b>Cast:</b> ${escapeHtml(actors)}</div>` : ''}
      <div class="card-footer">
        <label class="watched-toggle">
          <input type="checkbox" class="watched-cb" ${m.watched?'checked':''}>
          Watched
        </label>
        <div class="my-rating">
          <input type="number" min="0" max="10" step="0.1" class="rating-input" placeholder="—" value="${m.myRating!=null?m.myRating:''}"> /10
        </div>
        <div class="card-icons">
          <button class="edit-btn" title="Edit title / refetch"><i>&#9998;</i></button>
          <button class="delete-btn" title="Remove"><i>&#10005;</i></button>
        </div>
      </div>
      <div class="edit-row" style="display:none;">
        <input type="text" class="edit-title-input" value="${escapeAttr(m.title)}">
        <button class="edit-save-btn">Refetch</button>
      </div>
    </div>
  </div>`;
}

export function render(state, handlers){
  document.getElementById('movie-count').textContent =
    state.movies.length + ' movies · ' + state.movies.filter(m=>m.watched).length + ' watched';
  updateActiveFilterCount(state.filters);

  const filtered = sortMovies(state.movies.filter(m=>matchesFilters(m, state.filters)), state.sort);
  const grid = document.getElementById('movie-grid');
  const empty = document.getElementById('empty-state');
  if(filtered.length === 0){
    grid.innerHTML = '';
    empty.style.display = 'block';
  } else {
    empty.style.display = 'none';
    grid.innerHTML = filtered.map(cardHtml).join('');
  }

  grid.querySelectorAll('.card').forEach(cardEl=>{
    const id = cardEl.getAttribute('data-id');
    const movie = state.movies.find(m=>m.id===id);

    cardEl.querySelector('.watched-cb').addEventListener('change', e=>{
      handlers.onToggleWatched(movie, e.target.checked);
    });
    cardEl.querySelector('.rating-input').addEventListener('change', e=>{
      const v = parseFloat(e.target.value);
      handlers.onRatingChange(movie, isNaN(v) ? null : v);
    });
    cardEl.querySelector('.delete-btn').addEventListener('click', ()=>{
      handlers.onDelete(movie);
    });
    cardEl.querySelector('.edit-btn').addEventListener('click', ()=>{
      const row = cardEl.querySelector('.edit-row');
      row.style.display = row.style.display === 'none' ? 'flex' : 'none';
    });
    cardEl.querySelector('.edit-save-btn').addEventListener('click', ()=>{
      const input = cardEl.querySelector('.edit-title-input');
      handlers.onEditSave(movie, input.value.trim());
    });
  });
}

export function buildGenreFilters(state, onGenreToggle){
  const set = new Set();
  state.movies.forEach(m => genresOf(m).forEach(g=>set.add(g)));
  const container = document.getElementById('genre-filters');
  const genres = Array.from(set).sort();
  if(genres.length === 0){
    container.innerHTML = '<span style="font-size:12px;color:var(--text-faint);">Fetch movie data to see genres</span>';
    return;
  }
  container.innerHTML = genres.map(g => {
    const checked = state.filters.genres.has(g) ? 'checked' : '';
    return `<label><input type="checkbox" class="genre-cb" value="${escapeAttr(g)}" ${checked}> ${escapeHtml(g)}</label>`;
  }).join('');
  container.querySelectorAll('.genre-cb').forEach(cb=>{
    cb.addEventListener('change', ()=>{
      onGenreToggle(cb.value, cb.checked);
    });
  });
}

export function buildDirectorList(state){
  const set = new Set();
  state.movies.forEach(m=>{
    if(m.data && m.data.Director && m.data.Director !== 'N/A'){
      m.data.Director.split(',').forEach(d=>set.add(d.trim()));
    }
  });
  document.getElementById('director-list').innerHTML =
    Array.from(set).sort().map(d=>`<option value="${escapeAttr(d)}">`).join('');
}

export function updateActiveFilterCount(filters){
  const f = filters;
  let count = 0;
  if(f.search) count++;
  if(f.watched !== 'all') count++;
  count += f.genres.size;
  if(f.yearMin != null) count++;
  if(f.yearMax != null) count++;
  if(f.runtimeMin != null) count++;
  if(f.runtimeMax != null) count++;
  if(f.director) count++;
  if(f.actor) count++;
  const badge = document.getElementById('active-filter-count');
  if(count > 0){
    badge.textContent = count;
    badge.style.display = 'inline-block';
  } else {
    badge.style.display = 'none';
  }
}

export function setFiltersCollapsed(collapsed){
  const body = document.getElementById('filters-body');
  const toggle = document.getElementById('filters-toggle');
  const label = document.getElementById('filters-toggle-label');
  body.classList.toggle('collapsed', collapsed);
  toggle.classList.toggle('collapsed', collapsed);
  toggle.setAttribute('aria-expanded', String(!collapsed));
  label.textContent = collapsed ? 'Show' : 'Hide';
}

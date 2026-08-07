export async function fetchOneMovie(movie, apiKey, { onLoadingStart, onSettled } = {}){
  if(!apiKey) return movie;
  movie.fetchStatus = 'loading';
  if(onLoadingStart) onLoadingStart(movie);
  try{
    const params = new URLSearchParams({ apikey: apiKey, t: movie.title });
    if(movie.yearHint) params.set('y', movie.yearHint);
    if(movie.isTv) params.set('type','series');
    const res = await fetch('https://www.omdbapi.com/?' + params.toString());
    const json = await res.json();
    if(json.Response === 'True'){
      movie.data = json;
      movie.fetchStatus = 'done';
      movie.fetchError = null;
    } else {
      movie.data = null;
      movie.fetchStatus = 'error';
      movie.fetchError = json.Error || 'Not found';
    }
  }catch(e){
    movie.fetchStatus = 'error';
    movie.fetchError = 'Network error';
  }
  if(onSettled) await onSettled(movie);
  return movie;
}

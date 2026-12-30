// Rewind a demonstration without changing its noise or sampled block starts.
export function sequence(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
}

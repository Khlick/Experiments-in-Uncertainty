"""Optional cross-check from the repository root using NumPy, SciPy and Node."""
import json
from subprocess import check_output

import numpy as np
from scipy.cluster.hierarchy import linkage
from scipy.spatial.distance import pdist
from scipy.signal import welch
from scipy import stats

script = """
import * as c from './src/js/calcium-model.js';
import * as r from './src/js/rod-model.js';
import * as s from './src/js/spectrum-model.js';
const series=c.records().map(a=>c.prepare(a,32,32,128,true));
const D=c.distances(series,'rms',4);
const heights=['complete','single','average'].map(m=>
  c.tree(D,m).slice(1).map(t=>t.at(-1).height));
const raw=r.record(314).dark;
const variants=[128,256,512].flatMap(n=>[false,true].flatMap(hann=>
  [false,true].map(overlap=>[n,hann,overlap,r.rodPower(raw,n,hann,overlap).psd])));
const random=s.sequence(2),noise=s.centered(s.background(.45,.6,random));
const rows=Array.from({length:999},()=>{
  const {values,starts}=s.resample(noise,8,random);
  return {starts,amp:s.amplitudes(values).slice(1,65)};
});
const observed=s.amplitudes(s.signal().map((v,i)=>v+noise[i])).slice(1,65);
const checks=[false,true].map(global=>s.summarize(rows.map(r=>r.amp),observed,.01,global));
console.log(JSON.stringify({series,heights,raw,variants,black:r.blackmanPower(raw).psd,
  noise,observed,starts:rows.map(r=>r.starts),checks}));
"""
data = json.loads(check_output(['node', '--input-type=module', '-e', script]))
close = np.testing.assert_allclose
series = np.array(data['series'])
for method, heights in zip(['complete', 'single', 'average'], data['heights']):
    reference = linkage(pdist(series) / np.sqrt(series.shape[1]), method)
    close(heights, reference[:, 2], atol=1e-12, rtol=1e-12)

for size, hann, overlap, psd in data['variants']:
    _, power = welch(np.asarray(data['raw']), fs=64, window='hann' if hann else 'boxcar',
                     nperseg=size, noverlap=size//2 if overlap else 0, detrend=False)
    close(psd, power, atol=1e-12, rtol=1e-12)
_, black = welch(np.asarray(data['raw']), fs=64, window='blackman', nperseg=269,
                 noverlap=268, nfft=1024, detrend=False)
close(data['black'], black, atol=1e-12, rtol=1e-12)

# Use the same starting indices, independently reconstruct each circular record.
indices = (np.array(data['starts'])[:, :, None] + np.arange(8)) % 512
samples = np.array(data['noise'])[indices.reshape(999, 512)]
amps = np.abs(np.fft.rfft(samples))[:, 1:65] / 256
for checks, reference in zip(data['checks'], [amps, amps.max(axis=1, keepdims=True)]):
    limits = np.sort(reference, axis=0)[989]
    counts = (reference >= data['observed']).sum(axis=0)
    close([x['cutoff'] for x in checks], np.broadcast_to(limits, (64,)), atol=1e-12, rtol=1e-12)
    close([x['p'] for x in checks], (counts + 1) / 1000, atol=1e-12, rtol=0)
    np.testing.assert_array_equal([x['pass'] for x in checks], counts < 10)
print('Verified 33 merge heights, 13 PSD settings and 128 spectral comparisons.')


extra = """
import {testDesign,anova,antCounts} from './src/js/inference.js';
import {catalyst,tests} from './src/js/two-sample.js';
import {binomial} from './src/js/probability.js';
import {diffusion} from './src/js/thermal-model.js';
const groups=[],grids=[],power=[];
for(const n of [4,8,24]) for(const v of [.1,1,14.965,16]) for(const mean of [85,90,92.86,95]){
  const a=catalyst(8,90,5), b=catalyst(n,mean,v);
  groups.push([a,b,tests(a,b)]);
}
for(const n of [5,30,100])for(const shift of [0,.5,3])for(const alpha of [1,5,20])
  power.push([n,shift,alpha,testDesign(n,shift,alpha).power]);
for(let n=4;n<=16;n+=2)for(const d of [1,2])for(let dt=.5;dt>=1/64;dt/=2){
  const {frames,center}=diffusion(n,d,dt);
  grids.push([n,d,dt,frames.map(row=>row[center])]);
}
console.log(JSON.stringify({groups,grids,power,antCounts,f:anova(antCounts).f,mass:binomial(28,.5)}));
"""
more = json.loads(check_output(['node', '--input-type=module', '-e', extra]))
close(more['mass'], stats.binom.pmf(np.arange(29), 28, .5), rtol=1e-12)
close(more['f'], stats.f_oneway(*more['antCounts']).statistic, rtol=1e-12)
for a, b, results in more['groups']:
    for pooled, result in zip([True, False], results):
        ref = stats.ttest_ind(b, a, equal_var=pooled)
        close([result['t'], result['df']], [ref.statistic, ref.df], atol=1e-12, rtol=1e-12)
        close(result['p'], ref.pvalue, atol=1e-8, rtol=0)
for n, shift, alpha, power in more['power']:
    reference = stats.norm.sf(stats.norm.isf(alpha / 100) - shift * np.sqrt(n) / 5)
    close(power, reference, rtol=0, atol=1e-5)
for n, d, dt, center in more['grids']:
    # Eigenvalue of the discrete Laplacian for the initial sine mode.
    gain = 1 - 4*d*dt*(n/8)**2*np.sin(np.pi/(2*n))**2
    # Unstable higher modes amplify floating-point errors, even without added noise.
    steps = len(center) if 2*d*dt*(n/8)**2 <= 1 else 2
    close(center[:steps], 80*gain**np.arange(steps), atol=1e-10, rtol=1e-12)
print('Verified binomial masses, ANOVA, 96 t tests, 27 power settings and 84 meshes.')

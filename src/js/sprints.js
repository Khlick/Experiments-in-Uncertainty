import {fit} from './association.js';

// Coordinates transcribed from the author's sprint graphic, through Athens.
const years=[1900,1904,1908,1912,1920,1924,1928,1932,1936,1948,1952,1956,
  1960,1964,1968,1972,1976,1980,1984,1988,1992,1996,2000,2004];
const men=[11,11,10.8,10.8,10.8,10.6,10.8,10.3,10.3,10.3,10.4,10.5,
  10.2,10,9.95,10.14,10.06,10.25,9.99,9.92,9.96,9.84,9.87,9.85];
const women=[12.2,11.9,11.5,11.9,11.5,11.5,11,11.4,11,11.07,11.08,11.06,
  10.97,10.62,10.82,10.94,10.75,10.93];

export function sprintFits(updates) {
  const series=[women,men].map((times,i)=>{
    const points=times.map((time,j)=>[years[j+years.length-times.length],time]);
    for(const row of updates) points.push([row[0],row[i+1]]);
    return {points,...fit(points)};
  });
  const [a,b]=series;
  return {series,crossing:(b.intercept-a.intercept)/(a.slope-b.slope)};
}

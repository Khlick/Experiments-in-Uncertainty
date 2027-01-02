import {field,summarize} from './field.js';

self.onmessage=({data})=>self.postMessage(summarize(field(data)));

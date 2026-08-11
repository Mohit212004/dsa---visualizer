/* ===================== Utilities ===================== */
const $ = (sel, root=document) => root.querySelector(sel);
const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if(cls) e.className = cls;
  if(text!==undefined) e.textContent = text;
  return e;
};
const rand = (a,b) => Math.floor(Math.random()*(b-a+1))+a;
const randomArray = (n, lo=8, hi=99) => Array.from({length:n}, ()=>rand(lo,hi));
const clamp = (v,a,b) => Math.max(a, Math.min(b, v));

/* ===================== Player (shared step engine) =====================
   A topic provides: steps [] and a render(step, index) function + pseudocode lines.
   Player handles play/pause/step-forward/step-back/reset/speed.
*/
class Player{
  constructor(){
    this.steps = [];
    this.idx = -1;
    this.timer = null;
    this.speed = 500; // ms per step
    this.renderFn = null;
    this.onIndexChange = null;
    this.playing = false;
  }
  load(steps, renderFn){
    this.pause();
    this.steps = steps || [];
    this.renderFn = renderFn;
    this.idx = -1;
    this.stepForward(); // show initial state (step 0) if present
  }
  _render(){
    if(this.renderFn && this.steps[this.idx]!==undefined){
      this.renderFn(this.steps[this.idx], this.idx, this.steps.length);
    }
    if(this.onIndexChange) this.onIndexChange(this.idx, this.steps.length);
  }
  stepForward(){
    if(this.idx < this.steps.length-1){
      this.idx++;
      this._render();
      return true;
    } else {
      this.pause();
      return false;
    }
  }
  stepBack(){
    if(this.idx > 0){
      this.idx--;
      this._render();
      return true;
    }
    return false;
  }
  play(){
    if(this.playing) return;
    if(this.idx >= this.steps.length-1) return;
    this.playing = true;
    this._tick();
  }
  _tick(){
    this.timer = setTimeout(()=>{
      const more = this.stepForward();
      if(more && this.playing) this._tick();
      else this.playing = false;
    }, this.speed);
  }
  pause(){
    this.playing = false;
    if(this.timer) clearTimeout(this.timer);
    this.timer = null;
  }
  reset(){
    this.pause();
    this.idx = -1;
    this.stepForward();
  }
  setSpeed(ms){
    this.speed = ms;
  }
  isAtEnd(){ return this.idx >= this.steps.length-1; }
}

const player = new Player();

/* ===================== Renderers ===================== */

function renderBars(container, arr, flags=[], opts={}){
  container.innerHTML = '';
  const wrap = el('div','bars');
  const maxVal = Math.max(...arr, 1);
  const availableHeight = Math.max(container.clientHeight - 40, 120);
  arr.forEach((v,i)=>{
    const bar = el('div','bar '+(flags[i]||''));
    const h = Math.max(6, (v/maxVal)*availableHeight);
    bar.style.height = h+'px';
    bar.style.width = Math.max(6, Math.min(46, (container.clientWidth-40)/arr.length - 4))+'px';
    const label = el('span', null, v);
    bar.appendChild(label);
    wrap.appendChild(bar);
  });
  container.appendChild(wrap);
}

function renderPointerRow(container, arr, pointers={}, flags=[]){
  // pointers: {low: i, mid: i, high: i} rendered as labels under boxes
  container.innerHTML='';
  const wrap = el('div','bars');
  wrap.style.alignItems = 'center';
  wrap.style.height = 'auto';
  const maxLabelRow = {};
  Object.entries(pointers).forEach(([k,i])=>{ if(i!==null&&i!==undefined){ maxLabelRow[i] = maxLabelRow[i] ? maxLabelRow[i]+'/'+k : k; }});
  arr.forEach((v,i)=>{
    const col = el('div');
    col.style.display='flex';
    col.style.flexDirection='column';
    col.style.alignItems='center';
    col.style.gap='6px';
    const box = el('div','node-box '+(flags[i]||''));
    box.style.width='38px';
    box.style.height='38px';
    box.textContent = v;
    const ptr = el('div', null, maxLabelRow[i] ? maxLabelRow[i] : '\u00A0');
    ptr.style.fontFamily='var(--font-mono)';
    ptr.style.fontSize='10px';
    ptr.style.color='var(--accent-2)';
    ptr.style.height='12px';
    col.appendChild(box);
    col.appendChild(ptr);
    wrap.appendChild(col);
  });
  container.appendChild(wrap);
}

function renderPseudocode(panelEl, lines, activeLine){
  panelEl.innerHTML='';
  lines.forEach((line, i)=>{
    const row = el('div','code-line'+(i===activeLine?' active':''));
    const ln = el('span','ln', String(i+1).padStart(2,'0'));
    row.appendChild(ln);
    row.appendChild(document.createTextNode(line));
    panelEl.appendChild(row);
  });
}

function renderVerticalBoxes(container, items, flags=[], opts={}){
  // items: array of {label} top of stack = last element
  container.innerHTML='';
  if(!items.length){
    container.appendChild(el('div','empty-hint','stack is empty'));
    return;
  }
  const wrap = el('div');
  wrap.style.display='flex';
  wrap.style.flexDirection='column-reverse';
  wrap.style.alignItems='center';
  wrap.style.gap='6px';
  items.forEach((it,i)=>{
    const box = el('div','node-box '+(flags[i]||''));
    box.style.width='120px';
    box.style.height='40px';
    box.textContent = it;
    wrap.appendChild(box);
  });
  container.appendChild(wrap);
  const topLabel = el('div', null, '\u2191 top');
  topLabel.style.fontFamily='var(--font-mono)';
  topLabel.style.fontSize='11px';
  topLabel.style.color='var(--accent-2)';
  topLabel.style.marginBottom='6px';
  container.insertBefore(topLabel, container.firstChild);
}

function renderHorizontalBoxes(container, items, flags=[], opts={}){
  container.innerHTML='';
  if(!items.length){
    container.appendChild(el('div','empty-hint', opts.emptyText || 'empty'));
    return;
  }
  const wrap = el('div');
  wrap.style.display='flex';
  wrap.style.alignItems='center';
  wrap.style.gap = opts.arrows ? '2px' : '8px';
  wrap.style.flexWrap='wrap';
  wrap.style.justifyContent='center';
  items.forEach((it,i)=>{
    const box = el('div','node-box '+(flags[i]||''));
    box.style.width='52px';
    box.style.height='40px';
    box.textContent = it;
    wrap.appendChild(box);
    if(opts.arrows && i<items.length-1){
      const arrow = el('div', null, '\u2192');
      arrow.style.color='var(--muted-2)';
      arrow.style.fontFamily='var(--font-mono)';
      arrow.style.padding='0 4px';
      wrap.appendChild(arrow);
    }
  });
  if(opts.showNull){
    const nullBox = el('div', null, 'NULL');
    nullBox.style.fontFamily='var(--font-mono)';
    nullBox.style.color='var(--muted-2)';
    nullBox.style.fontSize='11px';
    nullBox.style.marginLeft='6px';
    wrap.appendChild(nullBox);
  }
  container.appendChild(wrap);
  if(opts.frontRear){
    const lbl = el('div');
    lbl.style.fontFamily='var(--font-mono)';
    lbl.style.fontSize='11px';
    lbl.style.color='var(--accent-2)';
    lbl.style.textAlign='center';
    lbl.style.marginTop='8px';
    lbl.textContent = opts.frontRear;
    container.appendChild(lbl);
  }
}

function renderIndexedBoxes(container, items, flags=[], opts={}){
  container.innerHTML='';
  if(!items.length){
    container.appendChild(el('div','empty-hint', opts.emptyText || 'array is empty'));
    return;
  }
  const wrap = el('div');
  wrap.style.display='flex';
  wrap.style.alignItems='flex-start';
  wrap.style.gap='8px';
  wrap.style.flexWrap='wrap';
  wrap.style.justifyContent='center';
  items.forEach((it,i)=>{
    const col = el('div');
    col.style.display='flex';
    col.style.flexDirection='column';
    col.style.alignItems='center';
    col.style.gap='6px';
    const box = el('div','node-box '+(flags[i]||''));
    box.style.width='52px';
    box.style.height='40px';
    box.textContent = it;
    const idx = el('div', null, i);
    idx.style.fontFamily='var(--font-mono)';
    idx.style.fontSize='10.5px';
    idx.style.color='var(--muted-2)';
    col.appendChild(box);
    col.appendChild(idx);
    wrap.appendChild(col);
  });
  container.appendChild(wrap);
}

function renderStackFrames(panelEl, frames){
  panelEl.innerHTML='';
  if(!frames || !frames.length){
    panelEl.appendChild(el('div','empty-hint','call stack empty'));
    return;
  }
  frames.forEach(f=>{
    const fr = el('div','frame');
    fr.innerHTML = `<span>${f.label}</span>` + (f.ret!==undefined ? ` <span class="ret">&rarr; ${f.ret}</span>` : '');
    panelEl.appendChild(fr);
  });
}


/* ===================== Sorting algorithms -> step arrays ===================== */
/* each step: {arr, flags, line, msg} */

function bubbleSortSteps(input){
  const arr = [...input];
  const n = arr.length;
  const flags = () => Array(n).fill('');
  const steps = [];
  const sortedIdx = new Set();
  steps.push({arr:[...arr], flags:flags(), line:0, msg:'Start bubble sort'});
  for(let i=0;i<n;i++){
    steps.push({arr:[...arr], flags:flags(), line:0, msg:`Pass ${i+1} of ${n}`});
    let swappedAny=false;
    for(let j=0;j<n-i-1;j++){
      const f = flags(); sortedIdx.forEach(k=>f[k]='sorted');
      f[j]='compare'; f[j+1]='compare';
      steps.push({arr:[...arr], flags:f, line:2, msg:`Compare arr[${j}]=${arr[j]} and arr[${j+1}]=${arr[j+1]}`});
      if(arr[j] > arr[j+1]){
        [arr[j],arr[j+1]] = [arr[j+1],arr[j]];
        swappedAny=true;
        const f2 = flags(); sortedIdx.forEach(k=>f2[k]='sorted');
        f2[j]='swap'; f2[j+1]='swap';
        steps.push({arr:[...arr], flags:f2, line:3, msg:`Swap: ${arr[j+1]} and ${arr[j]} out of order`});
      }
    }
    sortedIdx.add(n-1-i);
    const f3 = flags(); sortedIdx.forEach(k=>f3[k]='sorted');
    steps.push({arr:[...arr], flags:f3, line:4, msg:`arr[${n-1-i}] is in final position`});
    if(!swappedAny) break;
  }
  const fEnd = Array(n).fill('sorted');
  steps.push({arr:[...arr], flags:fEnd, line:5, msg:'Array sorted!'});
  return steps;
}

function selectionSortSteps(input){
  const arr=[...input]; const n=arr.length;
  const steps=[]; const sortedIdx=new Set();
  steps.push({arr:[...arr], flags:Array(n).fill(''), line:0, msg:'Start selection sort'});
  for(let i=0;i<n;i++){
    let minIdx=i;
    const base=()=>{const f=Array(n).fill(''); sortedIdx.forEach(k=>f[k]='sorted'); return f;};
    let f0=base(); f0[i]='pivot';
    steps.push({arr:[...arr], flags:f0, line:1, msg:`Assume arr[${i}]=${arr[i]} is minimum`});
    for(let j=i+1;j<n;j++){
      const f=base(); f[minIdx]='pivot'; f[j]='compare';
      steps.push({arr:[...arr], flags:f, line:3, msg:`Compare arr[${j}]=${arr[j]} with current min arr[${minIdx}]=${arr[minIdx]}`});
      if(arr[j]<arr[minIdx]){
        minIdx=j;
        const f2=base(); f2[minIdx]='pivot';
        steps.push({arr:[...arr], flags:f2, line:4, msg:`New minimum: arr[${minIdx}]=${arr[minIdx]}`});
      }
    }
    if(minIdx!==i){
      [arr[i],arr[minIdx]]=[arr[minIdx],arr[i]];
      const f3=base(); f3[i]='swap'; f3[minIdx]='swap';
      steps.push({arr:[...arr], flags:f3, line:6, msg:`Swap arr[${i}] and arr[${minIdx}]`});
    }
    sortedIdx.add(i);
    const f4=base();
    steps.push({arr:[...arr], flags:f4, line:7, msg:`arr[${i}] placed in final position`});
  }
  steps.push({arr:[...arr], flags:Array(n).fill('sorted'), line:8, msg:'Array sorted!'});
  return steps;
}

function insertionSortSteps(input){
  const arr=[...input]; const n=arr.length;
  const steps=[];
  const base=(sortedUpTo)=>{const f=Array(n).fill(''); for(let k=0;k<sortedUpTo;k++) f[k]='sorted'; return f;};
  steps.push({arr:[...arr], flags:base(1), line:0, msg:'Start insertion sort (first element trivially sorted)'});
  for(let i=1;i<n;i++){
    let key=arr[i]; let j=i-1;
    let f=base(i); f[i]='pivot';
    steps.push({arr:[...arr], flags:f, line:2, msg:`Pick key = arr[${i}] = ${key}`});
    while(j>=0 && arr[j]>key){
      const fc=base(i); fc[j]='compare'; fc[j+1]='pivot';
      steps.push({arr:[...arr], flags:fc, line:4, msg:`arr[${j}]=${arr[j]} > key(${key}) -> shift right`});
      arr[j+1]=arr[j];
      j--;
      const fs=base(i); fs[j+1]='swap';
      steps.push({arr:[...arr], flags:fs, line:5, msg:`Shifted. Continue checking left`});
    }
    arr[j+1]=key;
    const f2=base(i+1); f2[j+1]='sorted';
    steps.push({arr:[...arr], flags:f2, line:7, msg:`Insert key ${key} at position ${j+1}`});
  }
  steps.push({arr:[...arr], flags:Array(n).fill('sorted'), line:8, msg:'Array sorted!'});
  return steps;
}

function mergeSortSteps(input){
  const arr=[...input]; const n=arr.length;
  const steps=[];
  const snapshot=(flags,line,msg)=>steps.push({arr:[...arr], flags:[...flags], line, msg});
  steps.push({arr:[...arr], flags:Array(n).fill(''), line:0, msg:'Start merge sort'});
  function sort(l,r){
    if(l>=r) return;
    const m=Math.floor((l+r)/2);
    const f=Array(n).fill(''); for(let k=l;k<=r;k++) f[k]='pivot';
    snapshot(f,1,`Divide [${l}..${r}] into [${l}..${m}] and [${m+1}..${r}]`);
    sort(l,m); sort(m+1,r);
    merge(l,m,r);
  }
  function merge(l,m,r){
    const left=arr.slice(l,m+1), right=arr.slice(m+1,r+1);
    let i=0,j=0,k=l;
    while(i<left.length && j<right.length){
      const f=Array(n).fill(''); f[k]='compare';
      snapshot(f,4,`Compare ${left[i]} and ${right[j]}`);
      if(left[i]<=right[j]){ arr[k]=left[i]; i++; } else { arr[k]=right[j]; j++; }
      const f2=Array(n).fill(''); f2[k]='swap';
      snapshot(f2,6,`Place ${arr[k]} at position ${k}`);
      k++;
    }
    while(i<left.length){ arr[k]=left[i]; const f=Array(n).fill(''); f[k]='swap'; snapshot(f,8,`Copy remaining left ${arr[k]}`); i++;k++; }
    while(j<right.length){ arr[k]=right[j]; const f=Array(n).fill(''); f[k]='swap'; snapshot(f,9,`Copy remaining right ${arr[k]}`); j++;k++; }
    const f3=Array(n).fill(''); for(let x=l;x<=r;x++) f3[x]='sorted';
    snapshot(f3,10,`Merged [${l}..${r}]`);
  }
  sort(0,n-1);
  steps.push({arr:[...arr], flags:Array(n).fill('sorted'), line:11, msg:'Array sorted!'});
  return steps;
}

function heapSortSteps(input){
  const arr=[...input]; const n=arr.length;
  const steps=[]; const sortedIdx=new Set();
  const base=()=>{const f=Array(n).fill(''); sortedIdx.forEach(k=>f[k]='sorted'); return f;};
  steps.push({arr:[...arr], flags:base(), line:0, msg:'Build a max heap from the array'});
  function heapify(size, i){
    let largest=i, l=2*i+1, r=2*i+2;
    const f1=base(); f1[i]='pivot'; if(l<size) f1[l]='compare'; if(r<size) f1[r]='compare';
    steps.push({arr:[...arr], flags:f1, line:1, msg:`Heapify at index ${i}: compare with children`});
    if(l<size && arr[l]>arr[largest]) largest=l;
    if(r<size && arr[r]>arr[largest]) largest=r;
    if(largest!==i){
      [arr[i],arr[largest]]=[arr[largest],arr[i]];
      const f2=base(); f2[i]='swap'; f2[largest]='swap';
      steps.push({arr:[...arr], flags:f2, line:3, msg:`Swap arr[${i}] and arr[${largest}] (largest child wins)`});
      heapify(size,largest);
    }
  }
  for(let i=Math.floor(n/2)-1;i>=0;i--) heapify(n,i);
  steps.push({arr:[...arr], flags:base(), line:0, msg:'Max heap built \u2014 largest element is now at the root'});
  for(let i=n-1;i>0;i--){
    [arr[0],arr[i]]=[arr[i],arr[0]];
    sortedIdx.add(i);
    const f=base(); f[0]='swap'; f[i]='swap';
    steps.push({arr:[...arr], flags:f, line:5, msg:`Move max (${arr[i]}) to its sorted position ${i}`});
    heapify(i,0);
  }
  sortedIdx.add(0);
  steps.push({arr:[...arr], flags:Array(n).fill('sorted'), line:7, msg:'Array sorted!'});
  return steps;
}

function quickSortSteps(input){
  const arr=[...input]; const n=arr.length;
  const steps=[];
  const sortedIdx=new Set();
  const base=()=>{const f=Array(n).fill(''); sortedIdx.forEach(k=>f[k]='sorted'); return f;};
  steps.push({arr:[...arr], flags:base(), line:0, msg:'Start quick sort'});
  function qsort(lo,hi){
    if(lo>=hi){ if(lo===hi){sortedIdx.add(lo);} return; }
    const pivot=arr[hi];
    const f=base(); f[hi]='pivot';
    steps.push({arr:[...arr], flags:f, line:1, msg:`Pivot = arr[${hi}] = ${pivot}`});
    let i=lo-1;
    for(let j=lo;j<hi;j++){
      const fc=base(); fc[hi]='pivot'; fc[j]='compare';
      steps.push({arr:[...arr], flags:fc, line:3, msg:`Compare arr[${j}]=${arr[j]} with pivot ${pivot}`});
      if(arr[j]<pivot){
        i++;
        [arr[i],arr[j]]=[arr[j],arr[i]];
        const fs=base(); fs[hi]='pivot'; fs[i]='swap'; fs[j]='swap';
        steps.push({arr:[...arr], flags:fs, line:5, msg:`Swap arr[${i}] and arr[${j}]`});
      }
    }
    [arr[i+1],arr[hi]]=[arr[hi],arr[i+1]];
    sortedIdx.add(i+1);
    const f2=base(); f2[i+1]='sorted';
    steps.push({arr:[...arr], flags:f2, line:7, msg:`Pivot ${pivot} placed at position ${i+1}`});
    qsort(lo,i);
    qsort(i+2,hi);
  }
  qsort(0,n-1);
  steps.push({arr:[...arr], flags:Array(n).fill('sorted'), line:8, msg:'Array sorted!'});
  return steps;
}

/* ===================== Searching ===================== */

function linearSearchSteps(input, target){
  const arr=[...input]; const n=arr.length;
  const steps=[];
  steps.push({arr, flags:Array(n).fill(''), line:0, msg:`Search for ${target}, scan from left`});
  for(let i=0;i<n;i++){
    const f=Array(n).fill(''); for(let k=0;k<i;k++) f[k]='removed'; f[i]='compare';
    steps.push({arr, flags:f, line:1, msg:`Check index ${i}: arr[${i}]=${arr[i]}`});
    if(arr[i]===target){
      const f2=Array(n).fill('removed'); f2[i]='sorted';
      steps.push({arr, flags:f2, line:2, msg:`Found ${target} at index ${i}!`});
      return steps;
    }
  }
  steps.push({arr, flags:Array(n).fill('removed'), line:4, msg:`${target} not found in array`});
  return steps;
}

function binarySearchSteps(inputSorted, target){
  const arr=[...inputSorted]; const n=arr.length;
  const steps=[];
  let lo=0, hi=n-1;
  steps.push({arr, flags:Array(n).fill(''), pointers:{}, line:0, msg:`Search sorted array for ${target}`});
  while(lo<=hi){
    const mid = lo + Math.floor((hi-lo)/2);
    const f=Array(n).fill('');
    for(let k=0;k<lo;k++) f[k]='removed';
    for(let k=hi+1;k<n;k++) f[k]='removed';
    f[mid]='compare';
    steps.push({arr, flags:f, pointers:{low:lo, high:hi, mid}, line:2, msg:`mid=${mid}, arr[${mid}]=${arr[mid]}`});
    if(arr[mid]===target){
      const f2=Array(n).fill('removed'); f2[mid]='sorted';
      steps.push({arr, flags:f2, pointers:{mid}, line:3, msg:`Found ${target} at index ${mid}!`});
      return steps;
    } else if(arr[mid]<target){
      steps.push({arr, flags:f, pointers:{low:lo, high:hi, mid}, line:5, msg:`arr[${mid}] < ${target} -> search right half`});
      lo=mid+1;
    } else {
      steps.push({arr, flags:f, pointers:{low:lo, high:hi, mid}, line:7, msg:`arr[${mid}] > ${target} -> search left half`});
      hi=mid-1;
    }
  }
  steps.push({arr, flags:Array(n).fill('removed'), pointers:{}, line:9, msg:`${target} not found in array`});
  return steps;
}


/* ===================== Stack ===================== */
/* ===================== Array ===================== */
function ArrayModel(){
  let items = [10, 20, 30, 40, 50];
  return {
    getItems: ()=>items,
    access(i){
      const steps=[];
      if(i<0 || i>=items.length){
        steps.push({items:[...items], flags:items.map(()=>''), line:1, msg:`Index ${i} is out of bounds (size ${items.length})`});
        return steps;
      }
      const f = items.map((_,k)=> k===i?'active':'');
      steps.push({items:[...items], flags:f, line:1, msg:`arr[${i}] = ${items[i]} — O(1) direct access`});
      return steps;
    },
    update(i, v){
      const steps=[];
      if(i<0 || i>=items.length){
        steps.push({items:[...items], flags:items.map(()=>''), line:2, msg:`Index ${i} is out of bounds (size ${items.length})`});
        return steps;
      }
      const f0 = items.map((_,k)=> k===i?'compare':'');
      steps.push({items:[...items], flags:f0, line:2, msg:`arr[${i}] currently ${items[i]}`});
      items = items.map((x,k)=> k===i? v : x);
      const f1 = items.map((_,k)=> k===i?'swap':'');
      steps.push({items:[...items], flags:f1, line:2, msg:`arr[${i}] updated to ${v}`});
      return steps;
    },
    insertAt(i, v){
      const steps=[];
      i = clamp(i, 0, items.length);
      for(let k=items.length-1;k>=i;k--){
        const f = items.map((_,x)=> x===k?'compare':'');
        steps.push({items:[...items], flags:f, line:3, msg:`Shift arr[${k}] right to make room`});
      }
      items = [...items.slice(0,i), v, ...items.slice(i)];
      const f2 = items.map((_,k)=> k===i?'active':'');
      steps.push({items:[...items], flags:f2, line:3, msg:`Inserted ${v} at index ${i}`});
      return steps;
    },
    deleteAt(i){
      const steps=[];
      if(i<0 || i>=items.length){
        steps.push({items:[...items], flags:items.map(()=>''), line:4, msg:`Index ${i} is out of bounds (size ${items.length})`});
        return steps;
      }
      const f0 = items.map((_,k)=> k===i?'removed':'');
      steps.push({items:[...items], flags:f0, line:4, msg:`Removing arr[${i}] = ${items[i]}`});
      for(let k=i;k<items.length-1;k++){
        const f = items.map((_,x)=> x===k+1?'compare':'');
        steps.push({items:[...items], flags:f, line:4, msg:`Shift arr[${k+1}] left`});
      }
      items = [...items.slice(0,i), ...items.slice(i+1)];
      steps.push({items:[...items], flags:items.map(()=>''), line:4, msg:`Deleted index ${i}, size now ${items.length}`});
      return steps;
    },
    search(v){
      const steps=[];
      for(let i=0;i<items.length;i++){
        const f = items.map((_,k)=> k===i?'compare':(k<i?'removed':''));
        steps.push({items:[...items], flags:f, line:5, msg:`Check arr[${i}] = ${items[i]}`});
        if(items[i]===v){
          const f2 = items.map((_,k)=> k===i?'sorted':'removed');
          steps.push({items:[...items], flags:f2, line:5, msg:`Found ${v} at index ${i}!`});
          return steps;
        }
      }
      steps.push({items:[...items], flags:items.map(()=>'removed'), line:5, msg:`${v} not found in array`});
      return steps;
    },
    traverse(){
      const steps=[];
      if(!items.length){
        steps.push({items:[], flags:[], line:1, msg:'Array is empty'});
        return steps;
      }
      for(let i=0;i<items.length;i++){
        steps.push({items:[...items], flags:items.map((_,k)=>k===i?'active':(k<i?'sorted':'')), line:1, msg:`Visit arr[${i}] = ${items[i]}`});
      }
      return steps;
    },
    clear(){ items = []; }
  };
}

function StackModel(){
  let items = [];
  return {
    getItems: ()=>items,
    push(v){
      const before = [...items];
      const steps=[];
      steps.push({items:[...before], flags:before.map(()=>''), line:1, msg:`About to push ${v}`});
      items = [...items, v];
      const f = items.map((_,i)=> i===items.length-1?'active':'');
      steps.push({items:[...items], flags:f, line:1, msg:`Pushed ${v}. top = index ${items.length-1}`});
      return steps;
    },
    pop(){
      const steps=[];
      if(items.length===0){
        steps.push({items:[], flags:[], line:4, msg:'Stack is empty — cannot pop'});
        return steps;
      }
      const f0 = items.map((_,i)=> i===items.length-1?'active':'');
      steps.push({items:[...items], flags:f0, line:2, msg:`top = ${items[items.length-1]} — popping`});
      const popped = items[items.length-1];
      items = items.slice(0,-1);
      steps.push({items:[...items], flags:items.map(()=>''), line:2, msg:`Popped ${popped}`});
      return steps;
    },
    peek(){
      const steps=[];
      if(items.length===0){
        steps.push({items:[], flags:[], line:4, msg:'Stack is empty'});
        return steps;
      }
      const f = items.map((_,i)=> i===items.length-1?'compare':'');
      steps.push({items:[...items], flags:f, line:3, msg:`Top element is ${items[items.length-1]}`});
      return steps;
    },
    clear(){ items = []; }
  };
}

/* ===================== Queue ===================== */
function QueueModel(){
  let items = [];
  return {
    getItems: ()=>items,
    enqueue(v){
      const steps=[];
      steps.push({items:[...items], flags:items.map(()=>''), line:1, msg:`About to enqueue ${v}`});
      items = [...items, v];
      const f = items.map((_,i)=> i===items.length-1?'active':'');
      steps.push({items:[...items], flags:f, line:1, msg:`Enqueued ${v} at rear`});
      return steps;
    },
    dequeue(){
      const steps=[];
      if(items.length===0){
        steps.push({items:[], flags:[], line:4, msg:'Queue is empty — cannot dequeue'});
        return steps;
      }
      const f0 = items.map((_,i)=> i===0?'active':'');
      steps.push({items:[...items], flags:f0, line:2, msg:`front = ${items[0]} — dequeuing`});
      const popped = items[0];
      items = items.slice(1);
      steps.push({items:[...items], flags:items.map(()=>''), line:2, msg:`Dequeued ${popped}`});
      return steps;
    },
    peek(){
      const steps=[];
      if(items.length===0){
        steps.push({items:[], flags:[], line:4, msg:'Queue is empty'});
        return steps;
      }
      const f = items.map((_,i)=> i===0?'compare':'');
      steps.push({items:[...items], flags:f, line:3, msg:`Front element is ${items[0]}`});
      return steps;
    },
    clear(){ items = []; }
  };
}

/* ===================== Linked List ===================== */
function LinkedListModel(){
  let items = []; // array representation of node values in order
  let uid = 0;
  return {
    getItems: ()=>items,
    insertHead(v){
      const steps=[];
      steps.push({items:[...items], flags:items.map(()=>''), line:1, msg:`Create new node(${v})`});
      items = [v, ...items];
      steps.push({items:[...items], flags:items.map((_,i)=>i===0?'active':''), line:1, msg:`Inserted ${v} at head`});
      return steps;
    },
    insertTail(v){
      const steps=[];
      for(let i=0;i<items.length;i++){
        steps.push({items:[...items], flags:items.map((_,k)=>k===i?'compare':''), line:2, msg:`Traverse to node ${items[i]}`});
      }
      items = [...items, v];
      steps.push({items:[...items], flags:items.map((_,i)=>i===items.length-1?'active':''), line:2, msg:`Inserted ${v} at tail`});
      return steps;
    },
    insertAt(idx, v){
      const steps=[];
      idx = clamp(idx, 0, items.length);
      for(let i=0;i<idx;i++){
        steps.push({items:[...items], flags:items.map((_,k)=>k===i?'compare':''), line:3, msg:`Traverse to position ${i}`});
      }
      const next=[...items.slice(0,idx), v, ...items.slice(idx)];
      items = next;
      steps.push({items:[...items], flags:items.map((_,i)=>i===idx?'active':''), line:3, msg:`Inserted ${v} at index ${idx}`});
      return steps;
    },
    deleteValue(v){
      const steps=[];
      let foundIdx=-1;
      for(let i=0;i<items.length;i++){
        steps.push({items:[...items], flags:items.map((_,k)=>k===i?'compare':''), line:4, msg:`Check node ${items[i]}`});
        if(items[i]===v){ foundIdx=i; break; }
      }
      if(foundIdx===-1){
        steps.push({items:[...items], flags:items.map(()=>''), line:4, msg:`${v} not found in list`});
        return steps;
      }
      const f = items.map((_,k)=>k===foundIdx?'removed':'');
      steps.push({items:[...items], flags:f, line:4, msg:`Unlinking node ${v}`});
      items = items.filter((_,k)=>k!==foundIdx);
      steps.push({items:[...items], flags:items.map(()=>''), line:4, msg:`Deleted ${v}`});
      return steps;
    },
    traverse(){
      const steps=[];
      if(items.length===0){
        steps.push({items:[], flags:[], line:5, msg:'List is empty'});
        return steps;
      }
      for(let i=0;i<items.length;i++){
        steps.push({items:[...items], flags:items.map((_,k)=>k===i?'active':(k<i?'sorted':'')), line:5, msg:`Visit node ${items[i]}`});
      }
      return steps;
    },
    clear(){ items = []; }
  };
}


/* ===================== Binary Search Tree ===================== */
function BSTModel(){
  let root = null; // {value, left, right}

  function layout(){
    // assign x by in-order index, y by depth
    const nodes = [];
    let counter = 0;
    function walk(node, depth){
      if(!node) return;
      walk(node.left, depth+1);
      node._x = counter++;
      node._y = depth;
      nodes.push(node);
      walk(node.right, depth+1);
    }
    walk(root, 0);
    return nodes;
  }

  function snapshotFlags(highlightMap){
    // returns array of {value,x,y,flag,id}
    const nodes = layout();
    return nodes.map(n=>({value:n.value, x:n._x, y:n._y, flag:highlightMap[n.value]||''}));
  }

  function edges(){
    const list=[];
    const nodes = layout();
    const byVal = {};
    nodes.forEach(n=>byVal[n.value]=n);
    function walk(node){
      if(!node) return;
      if(node.left){ list.push({x1:node._x,y1:node._y,x2:node.left._x,y2:node.left._y}); walk(node.left); }
      if(node.right){ list.push({x1:node._x,y1:node._y,x2:node.right._x,y2:node.right._y}); walk(node.right); }
    }
    walk(root);
    return list;
  }

  return {
    isEmpty: ()=>root===null,
    getSnapshot(highlightMap={}){ return {nodes: snapshotFlags(highlightMap), edges: edges()}; },
    insert(v){
      const steps=[];
      if(!root){
        root = {value:v, left:null, right:null};
        steps.push({snap:this.getSnapshot({[v]:'active'}), line:1, msg:`Tree empty — ${v} becomes root`});
        return steps;
      }
      let node = root;
      while(true){
        steps.push({snap:this.getSnapshot({[node.value]:'compare'}), line:2, msg:`At node ${node.value}, compare with ${v}`});
        if(v < node.value){
          if(!node.left){
            node.left = {value:v,left:null,right:null};
            steps.push({snap:this.getSnapshot({[v]:'active',[node.value]:'compare'}), line:2, msg:`${v} < ${node.value} -> insert as left child`});
            break;
          }
          node = node.left;
        } else {
          if(!node.right){
            node.right = {value:v,left:null,right:null};
            steps.push({snap:this.getSnapshot({[v]:'active',[node.value]:'compare'}), line:3, msg:`${v} >= ${node.value} -> insert as right child`});
            break;
          }
          node = node.right;
        }
      }
      steps.push({snap:this.getSnapshot({[v]:'sorted'}), line:4, msg:`Inserted ${v}`});
      return steps;
    },
    search(v){
      const steps=[];
      let node = root;
      if(!node){ steps.push({snap:this.getSnapshot({}), line:1, msg:'Tree is empty'}); return steps; }
      while(node){
        steps.push({snap:this.getSnapshot({[node.value]:'compare'}), line:2, msg:`At node ${node.value}`});
        if(v===node.value){
          steps.push({snap:this.getSnapshot({[node.value]:'sorted'}), line:2, msg:`Found ${v}!`});
          return steps;
        }
        node = v < node.value ? node.left : node.right;
      }
      steps.push({snap:this.getSnapshot({}), line:3, msg:`${v} not found in tree`});
      return steps;
    },
    traversal(kind){
      const steps=[];
      const order=[];
      function walk(node){
        if(!node) return;
        if(kind==='pre'){ order.push(node.value); }
        walk(node.left);
        if(kind==='in'){ order.push(node.value); }
        walk(node.right);
        if(kind==='post'){ order.push(node.value); }
      }
      walk(root);
      const visited=[];
      order.forEach(v=>{
        visited.push(v);
        const hl={};
        visited.forEach((x,i)=>hl[x]= i===visited.length-1 ? 'active' : 'sorted');
        steps.push({snap:this.getSnapshot(hl), line: kind==='pre'?0:(kind==='in'?1:2), msg:`Visit ${v} (order so far: ${visited.join(', ')})`});
      });
      if(!order.length) steps.push({snap:this.getSnapshot({}), line:0, msg:'Tree is empty'});
      return steps;
    },
    clear(){ root = null; }
  };
}

/* ===================== Graph (BFS / DFS) on a fixed sample graph ===================== */
const GRAPH_NODES = ['A','B','C','D','E','F','G'];
const GRAPH_EDGES = [['A','B'],['A','C'],['B','D'],['B','E'],['C','F'],['E','G'],['F','G'],['C','A']];
const GRAPH_ADJ = (()=>{
  const adj={}; GRAPH_NODES.forEach(n=>adj[n]=[]);
  GRAPH_EDGES.forEach(([a,b])=>{ adj[a].push(b); adj[b].push(a); });
  Object.values(adj).forEach(list=>list.sort());
  return adj;
})();

function graphBFSSteps(start){
  const steps=[];
  const visited = new Set([start]);
  const queue=[start];
  steps.push({visited:[...visited], queue:[...queue], current:null, line:1, msg:`Init: queue=[${start}], visited={${start}}`});
  while(queue.length){
    const node = queue.shift();
    steps.push({visited:[...visited], queue:[...queue], current:node, line:3, msg:`Dequeue ${node}, visit it`});
    for(const nb of GRAPH_ADJ[node]){
      if(!visited.has(nb)){
        visited.add(nb);
        queue.push(nb);
        steps.push({visited:[...visited], queue:[...queue], current:node, line:6, msg:`${nb} unvisited -> mark visited, enqueue`});
      }
    }
  }
  steps.push({visited:[...visited], queue:[], current:null, line:2, msg:`BFS complete. Order: ${[...visited].join(' \u2192 ')}`});
  return steps;
}

function graphDFSSteps(start){
  const steps=[];
  const visited = new Set();
  const order=[];
  const stackTrace=[];
  function dfs(node){
    stackTrace.push(node);
    if(visited.has(node)){
      steps.push({visited:[...visited], queue:[...stackTrace], current:node, line:1, msg:`${node} already visited, backtrack`});
      stackTrace.pop();
      return;
    }
    visited.add(node); order.push(node);
    steps.push({visited:[...visited], queue:[...stackTrace], current:node, line:2, msg:`Visit ${node}`});
    for(const nb of GRAPH_ADJ[node]){
      steps.push({visited:[...visited], queue:[...stackTrace], current:node, line:4, msg:`${node}: explore neighbor ${nb}`});
      dfs(nb);
    }
    stackTrace.pop();
  }
  dfs(start);
  steps.push({visited:[...visited], queue:[], current:null, line:0, msg:`DFS complete. Order: ${order.join(' \u2192 ')}`});
  return steps;
}

/* ===================== Recursion tree (Fibonacci) ===================== */
function fibRecursionSteps(n){
  const steps=[];
  const frames=[];
  let idCounter=0;
  const nodesById = {};
  function makeNode(label, parentId, depth){
    const id = idCounter++;
    nodesById[id] = {id, label, parentId, depth, x:0, result:undefined, state:'active'};
    return id;
  }
  function snapshotFrames(){
    return frames.map(f=>({label:`fib(${f.n})`, ret: f.ret}));
  }
  function snapNodes(){
    const out = {};
    Object.keys(nodesById).forEach(k=>{ out[k] = {...nodesById[k]}; });
    return out;
  }
  function fib(n, parentId, depth){
    const id = makeNode(`fib(${n})`, parentId, depth);
    frames.push({n, ret:undefined, id});
    steps.push({nodes:snapNodes(), frames:snapshotFrames(), activeId:id, line:0, msg:`Call fib(${n})`});
    let result;
    if(n<=1){
      result = n;
      nodesById[id].state='done'; nodesById[id].result=result;
      frames[frames.length-1].ret = result;
      steps.push({nodes:snapNodes(), frames:snapshotFrames(), activeId:id, line:1, msg:`Base case: fib(${n}) = ${n}`});
    } else {
      steps.push({nodes:snapNodes(), frames:snapshotFrames(), activeId:id, line:2, msg:`fib(${n}) = fib(${n-1}) + fib(${n-2})`});
      const left = fib(n-1, id, depth+1);
      const right = fib(n-2, id, depth+1);
      result = left + right;
      nodesById[id].state='done'; nodesById[id].result=result;
      frames[frames.length-1].ret = result;
      steps.push({nodes:snapNodes(), frames:snapshotFrames(), activeId:id, line:2, msg:`fib(${n}) returns ${result}`});
    }
    frames.pop();
    return result;
  }
  fib(n, null, 0);
  // compute x positions: assign leaves left-to-right in call order, internal = avg of children
  const order = Object.values(nodesById).sort((a,b)=>a.id-b.id);
  const children = {};
  order.forEach(nd=>{ children[nd.id]=[]; });
  order.forEach(nd=>{ if(nd.parentId!==null) children[nd.parentId].push(nd.id); });
  let leafCounter=0;
  function assignX(id){
    const kids = children[id];
    if(kids.length===0){ nodesById[id].x = leafCounter++; return nodesById[id].x; }
    const xs = kids.map(assignX);
    nodesById[id].x = xs.reduce((a,b)=>a+b,0)/xs.length;
    return nodesById[id].x;
  }
  const rootId = order.find(n=>n.parentId===null).id;
  assignX(rootId);
  // stamp final x into every step's node snapshot
  steps.forEach(st=>{
    Object.keys(st.nodes).forEach(k=>{ st.nodes[k].x = nodesById[k].x; });
  });
  return steps;
}


function renderTreeLike(container, nodes, edgesOrLines, opts={}){
  // nodes: [{x, y, label, flag, id}], edges: [{x1,y1,x2,y2}] in grid units
  container.innerHTML='';
  if(!nodes.length){
    container.appendChild(el('div','empty-hint', opts.emptyText || 'nothing to show yet'));
    return;
  }
  const spacingX = opts.spacingX || 64;
  const spacingY = opts.spacingY || 84;
  const nodeSize = opts.nodeSize || 40;
  const maxX = Math.max(...nodes.map(n=>n.x));
  const maxY = Math.max(...nodes.map(n=>n.y));
  const width = Math.max((maxX+1)*spacingX + 60, container.clientWidth || 400);
  const height = (maxY+1)*spacingY + 60;

  const wrap = el('div');
  wrap.style.position='relative';
  wrap.style.width = width+'px';
  wrap.style.height = height+'px';

  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS,'svg');
  svg.setAttribute('width', width);
  svg.setAttribute('height', height);
  svg.style.position='absolute';
  svg.style.left='0'; svg.style.top='0';

  const px = x => x*spacingX + 40;
  const py = y => y*spacingY + 40;

  edgesOrLines.forEach(e=>{
    const line = document.createElementNS(svgNS,'line');
    line.setAttribute('x1', px(e.x1));
    line.setAttribute('y1', py(e.y1));
    line.setAttribute('x2', px(e.x2));
    line.setAttribute('y2', py(e.y2));
    line.setAttribute('stroke', 'var(--border)');
    line.setAttribute('stroke-width', '2');
    svg.appendChild(line);
  });
  wrap.appendChild(svg);

  nodes.forEach(n=>{
    const box = el('div','node-box '+(n.flag||''));
    box.style.position='absolute';
    box.style.width=nodeSize+'px';
    box.style.height=nodeSize+'px';
    box.style.borderRadius='50%';
    box.style.left=(px(n.x)-nodeSize/2)+'px';
    box.style.top=(py(n.y)-nodeSize/2)+'px';
    box.style.fontSize='12px';
    box.textContent = n.label;
    wrap.appendChild(box);
  });

  container.appendChild(wrap);
}

function renderBSTStep(container, snap){
  const nodes = snap.nodes.map(n=>({x:n.x, y:n.y, label:n.value, flag:n.flag}));
  const edges = snap.edges;
  renderTreeLike(container, nodes, edges, {emptyText:'tree is empty — insert a value'});
}

function renderRecursionStep(container, step){
  const nodesArr = Object.values(step.nodes || {});
  const nodes = nodesArr.map(n=>({
    x:n.x, y:n.depth, id:n.id,
    label: n.state==='done' ? `${n.label}=${n.result}` : n.label,
    flag: n.id===step.activeId ? 'active' : (n.state==='done' ? 'done' : '')
  }));
  const edges = nodesArr.filter(n=>n.parentId!==null).map(n=>{
    const p = nodesArr.find(x=>x.id===n.parentId);
    return {x1:p.x, y1:p.depth, x2:n.x, y2:n.depth};
  });
  renderTreeLike(container, nodes, edges, {emptyText:'set n and click Run', spacingX:74, spacingY:78, nodeSize:52});
}

/* ===================== Graph rendering (fixed layout circle) ===================== */
function computeGraphPositions(nodeNames, w, h){
  const cx=w/2, cy=h/2, r=Math.min(w,h)/2 - 50;
  const pos={};
  nodeNames.forEach((name,i)=>{
    const angle = (i/nodeNames.length)*Math.PI*2 - Math.PI/2;
    pos[name] = {x:cx+r*Math.cos(angle), y:cy+r*Math.sin(angle)};
  });
  return pos;
}

function renderGraphStep(container, step, opts={}){
  container.innerHTML='';
  const w = Math.max(container.clientWidth || 480, 420);
  const h = Math.max(container.clientHeight || 380, 320);
  const pos = computeGraphPositions(GRAPH_NODES, w, h);

  const wrap = el('div');
  wrap.style.position='relative';
  wrap.style.width=w+'px';
  wrap.style.height=h+'px';

  const svgNS='http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS,'svg');
  svg.setAttribute('width', w); svg.setAttribute('height', h);
  svg.style.position='absolute'; svg.style.left='0'; svg.style.top='0';

  const seen = new Set();
  GRAPH_EDGES.forEach(([a,b])=>{
    const key=[a,b].sort().join('-');
    if(seen.has(key)) return; seen.add(key);
    const line=document.createElementNS(svgNS,'line');
    line.setAttribute('x1',pos[a].x); line.setAttribute('y1',pos[a].y);
    line.setAttribute('x2',pos[b].x); line.setAttribute('y2',pos[b].y);
    line.setAttribute('stroke','var(--border)');
    line.setAttribute('stroke-width','2');
    svg.appendChild(line);
  });
  wrap.appendChild(svg);

  const visited = new Set(step.visited||[]);
  GRAPH_NODES.forEach(name=>{
    const box = el('div','node-box');
    box.style.position='absolute';
    box.style.width='40px'; box.style.height='40px';
    box.style.borderRadius='50%';
    box.style.left=(pos[name].x-20)+'px';
    box.style.top=(pos[name].y-20)+'px';
    box.textContent = name;
    if(step.current===name) box.classList.add('active');
    else if(visited.has(name)) box.classList.add('done');
    wrap.appendChild(box);
  });

  container.appendChild(wrap);

  const info = el('div');
  info.style.position='absolute';
  info.style.left='14px'; info.style.bottom='10px';
  info.style.fontFamily='var(--font-mono)';
  info.style.fontSize='11px';
  info.style.color='var(--accent-2)';
  info.textContent = (opts.frontierLabel||'Frontier') + ': [' + (step.queue||[]).join(', ') + ']';
  container.style.position='relative';
  container.appendChild(info);
}


/* ===================== DOM refs ===================== */
const sidebarEl = $('#sidebar');
const breadcrumbFileEl = $('#breadcrumbFile');
const complexityPillsEl = $('#complexityPills');
const stageTitleEl = $('#stageTitle');
const stageDescEl = $('#stageDesc');
const canvasWrapEl = $('#canvasWrap');
const stageMsgEl = $('#stageMsg');
const codeLinesEl = $('#codeLines');
const codeFileLabelEl = $('#codeFileLabel');
const stackPanelEl = $('#stackPanel');
const stackPanelContentEl = $('#stackPanelContent');
const topicControlsEl = $('#topicControls');
const btnStepBack = $('#btnStepBack');
const btnPlayPause = $('#btnPlayPause');
const btnStepFwd = $('#btnStepFwd');
const btnReset = $('#btnReset');
const speedRange = $('#speedRange');
const progressLabelEl = $('#progressLabel');

let currentTopic = null;
let currentRenderer = null;

function setMsg(t){ stageMsgEl.textContent = t || ''; }

function updateProgressLabel(idx,total){
  progressLabelEl.textContent = total ? `step ${Math.max(idx+1,1)} / ${total}` : '';
  btnPlayPause.textContent = player.playing ? '⏸ Pause' : '▶ Play';
  const atEnd = total===0 || idx>=total-1;
  btnStepFwd.disabled = atEnd;
  btnPlayPause.disabled = atEnd && !player.playing;
  btnStepBack.disabled = idx<=0;
}

/* ===================== Renderer dispatch ===================== */
function makeRenderer(topic){
  return function(step, idx, total){
    switch(topic.kind){
      case 'array': {
        if(step.pointers){
          renderPointerRow(canvasWrapEl, step.arr, step.pointers, step.flags);
        } else {
          renderBars(canvasWrapEl, step.arr, step.flags);
        }
        break;
      }
      case 'array-ds':
        renderIndexedBoxes(canvasWrapEl, step.items, step.flags, {emptyText:'array is empty'});
        break;
      case 'stack':
        renderVerticalBoxes(canvasWrapEl, step.items, step.flags);
        break;
      case 'queue':
        renderHorizontalBoxes(canvasWrapEl, step.items, step.flags, {arrows:false, emptyText:'queue is empty', frontRear: step.items.length? `front \u2192 ${step.items[0]}   |   rear \u2192 ${step.items[step.items.length-1]}` : ''});
        break;
      case 'linked-list':
        renderHorizontalBoxes(canvasWrapEl, step.items, step.flags, {arrows:true, showNull:true, emptyText:'list is empty'});
        break;
      case 'bst':
        renderBSTStep(canvasWrapEl, step.snap);
        break;
      case 'graph':
        renderGraphStep(canvasWrapEl, step, {frontierLabel: topic.id==='graph-bfs' ? 'Queue' : 'Call stack'});
        break;
      case 'recursion':
        renderRecursionStep(canvasWrapEl, step);
        break;
      case 'reference':
        canvasWrapEl.innerHTML = step.html;
        break;
    }
    renderPseudocode(codeLinesEl, topic.pseudocode, step.line);
    setMsg(step.msg);
    if(topic.useStackPanel){
      stackPanelEl.style.display = 'block';
      renderStackFrames(stackPanelContentEl, step.frames || []);
    } else {
      stackPanelEl.style.display = 'none';
    }
    updateProgressLabel(idx, total);
  };
}

function loadSteps(steps, autoplay=false){
  player.load(steps, currentRenderer);
  if(autoplay) player.play();
}

/* ===================== Small control builder helpers ===================== */
function makeBtn(label, onClick, cls='btn'){
  const b = el('button', cls, label);
  b.type='button';
  b.addEventListener('click', onClick);
  return b;
}
function makeNumberField(labelText, value, min, max){
  const wrap = el('label','field');
  wrap.append(labelText+' ');
  const input = el('input');
  input.type='number'; input.value=value; if(min!==undefined)input.min=min; if(max!==undefined)input.max=max;
  input.style.width='64px';
  wrap.appendChild(input);
  return {wrap, input};
}
function makeTextField(labelText, value){
  const wrap = el('label','field');
  wrap.append(labelText+' ');
  const input = el('input');
  input.type='text'; input.value=value;
  wrap.appendChild(input);
  return {wrap, input};
}

/* ===================== TOPICS REGISTRY ===================== */
let workingArray = randomArray(12);

const TOPICS = [
/* ---------- SORTING ---------- */
{
  id:'bubble-sort', category:'Sorting', title:'Bubble Sort', file:'bubbleSort.js', kind:'array',
  complexity:{time:'O(n\u00b2)', space:'O(1)'},
  desc:'Repeatedly swap adjacent elements that are out of order until the array is sorted.',
  pseudocode:[
    'for i in 0..n-1:',
    '  for j in 0..n-i-2:',
    '    compare arr[j], arr[j+1]',
    '      if out of order: swap',
    '  arr[n-1-i] now fixed',
    'return arr'
  ],
  buildControls(container){
    container.appendChild(makeBtn('\u21bb Randomize', ()=>{ workingArray = randomArray(rand(8,14)); loadSteps(bubbleSortSteps(workingArray)); }));
    container.appendChild(makeBtn('\u25b6 Run Bubble Sort', ()=>{ loadSteps(bubbleSortSteps(workingArray)); }));
  },
  onMount(){ loadSteps(bubbleSortSteps(workingArray)); }
},
{
  id:'selection-sort', category:'Sorting', title:'Selection Sort', file:'selectionSort.js', kind:'array',
  complexity:{time:'O(n\u00b2)', space:'O(1)'},
  desc:'Repeatedly select the minimum element from the unsorted part and move it to the front.',
  pseudocode:[
    'for i in 0..n-1:',
    '  minIdx = i',
    '  for j in i+1..n-1:',
    '    compare arr[j], arr[minIdx]',
    '    if arr[j] < arr[minIdx]: minIdx = j',
    '  end for',
    '  swap arr[i], arr[minIdx]',
    '  arr[i] now fixed',
    'return arr'
  ],
  buildControls(container){
    container.appendChild(makeBtn('\u21bb Randomize', ()=>{ workingArray = randomArray(rand(8,14)); loadSteps(selectionSortSteps(workingArray)); }));
    container.appendChild(makeBtn('\u25b6 Run Selection Sort', ()=>{ loadSteps(selectionSortSteps(workingArray)); }));
  },
  onMount(){ loadSteps(selectionSortSteps(workingArray)); }
},
{
  id:'insertion-sort', category:'Sorting', title:'Insertion Sort', file:'insertionSort.js', kind:'array',
  complexity:{time:'O(n\u00b2)', space:'O(1)'},
  desc:'Build the sorted array one element at a time by inserting each into its correct position.',
  pseudocode:[
    'mark arr[0] as sorted',
    'for i in 1..n-1:',
    '  key = arr[i]; j = i-1',
    '  while j>=0 and arr[j] > key:',
    '    arr[j+1] = arr[j]; j--',
    '    shift continues',
    '  end while',
    '  arr[j+1] = key',
    'return arr'
  ],
  buildControls(container){
    container.appendChild(makeBtn('\u21bb Randomize', ()=>{ workingArray = randomArray(rand(8,14)); loadSteps(insertionSortSteps(workingArray)); }));
    container.appendChild(makeBtn('\u25b6 Run Insertion Sort', ()=>{ loadSteps(insertionSortSteps(workingArray)); }));
  },
  onMount(){ loadSteps(insertionSortSteps(workingArray)); }
},
{
  id:'merge-sort', category:'Sorting', title:'Merge Sort', file:'mergeSort.js', kind:'array',
  complexity:{time:'O(n log n)', space:'O(n)'},
  desc:'Divide the array into halves, recursively sort each half, then merge the sorted halves.',
  pseudocode:[
    'sort(l, r):',
    '  if l>=r: return',
    '  divide at mid',
    'merge(l, m, r):',
    '  compare left[i], right[j]',
    '  copy smaller into arr[k]',
    '  ...',
    '  copy remaining left',
    '  copy remaining right',
    '  range [l..r] merged'
  ],
  buildControls(container){
    container.appendChild(makeBtn('\u21bb Randomize', ()=>{ workingArray = randomArray(rand(8,14)); loadSteps(mergeSortSteps(workingArray)); }));
    container.appendChild(makeBtn('\u25b6 Run Merge Sort', ()=>{ loadSteps(mergeSortSteps(workingArray)); }));
  },
  onMount(){ loadSteps(mergeSortSteps(workingArray)); }
},
{
  id:'quick-sort', category:'Sorting', title:'Quick Sort', file:'quickSort.js', kind:'array',
  complexity:{time:'O(n log n) avg, O(n\u00b2) worst', space:'O(log n)'},
  desc:'Pick a pivot, partition the array around it, then recursively sort each partition.',
  pseudocode:[
    'qsort(lo, hi):',
    '  pivot = arr[hi]',
    '  i = lo - 1',
    '    compare arr[j], pivot',
    '    ...',
    '    if arr[j] < pivot: swap, i++',
    '  end for',
    '  place pivot at i+1',
    '  qsort(lo,i); qsort(i+2,hi)'
  ],
  buildControls(container){
    container.appendChild(makeBtn('\u21bb Randomize', ()=>{ workingArray = randomArray(rand(8,14)); loadSteps(quickSortSteps(workingArray)); }));
    container.appendChild(makeBtn('\u25b6 Run Quick Sort', ()=>{ loadSteps(quickSortSteps(workingArray)); }));
  },
  onMount(){ loadSteps(quickSortSteps(workingArray)); }
},

{
  id:'heap-sort', category:'Sorting', title:'Heap Sort', file:'heapSort.js', kind:'array',
  complexity:{time:'O(n log n)', space:'O(1)'},
  desc:'Build a max-heap from the array, then repeatedly move the largest element to the end.',
  pseudocode:[
    'buildMaxHeap(arr)',
    'heapify(size, i):',
    '  compare arr[i] with children',
    '  if child larger: swap, recurse',
    'for i = n-1 downto 1:',
    '  swap arr[0], arr[i]',
    '  heapify(i, 0)',
    'return arr'
  ],
  buildControls(container){
    container.appendChild(makeBtn('\u21bb Randomize', ()=>{ workingArray = randomArray(rand(8,14)); loadSteps(heapSortSteps(workingArray)); }));
    container.appendChild(makeBtn('\u25b6 Run Heap Sort', ()=>{ loadSteps(heapSortSteps(workingArray)); }));
  },
  onMount(){ loadSteps(heapSortSteps(workingArray)); }
},

/* ---------- SEARCHING ---------- */
{
  id:'linear-search', category:'Searching', title:'Linear Search', file:'linearSearch.js', kind:'array',
  complexity:{time:'O(n)', space:'O(1)'},
  desc:'Scan the array from left to right until the target is found.',
  pseudocode:[
    'for i in 0..n-1:',
    '  if arr[i] == target:',
    '    return i',
    '  end if',
    'return -1 (not found)'
  ],
  buildControls(container){
    const {wrap:tWrap, input:tInput} = makeTextField('target', workingArray[rand(0,workingArray.length-1)]);
    container.appendChild(tWrap);
    container.appendChild(makeBtn('\u21bb Randomize', ()=>{ workingArray = randomArray(rand(8,14)); tInput.value = workingArray[rand(0,workingArray.length-1)]; loadSteps(linearSearchSteps(workingArray, Number(tInput.value))); }));
    container.appendChild(makeBtn('\u25b6 Run Search', ()=>{ loadSteps(linearSearchSteps(workingArray, Number(tInput.value))); }));
  },
  onMount(){ loadSteps(linearSearchSteps(workingArray, workingArray[Math.floor(workingArray.length/2)])); }
},
{
  id:'binary-search', category:'Searching', title:'Binary Search', file:'binarySearch.js', kind:'array',
  complexity:{time:'O(log n)', space:'O(1)'},
  desc:'On a sorted array, repeatedly halve the search range by comparing the middle element.',
  pseudocode:[
    'lo=0, hi=n-1',
    'while lo<=hi:',
    '  mid = lo + (hi-lo)/2',
    '  if arr[mid]==target: return mid',
    '  elif arr[mid] < target:',
    '    lo = mid+1',
    '  else:',
    '    hi = mid-1',
    'end while',
    'return -1 (not found)'
  ],
  buildControls(container){
    let sorted = [...workingArray].sort((a,b)=>a-b);
    const {wrap:tWrap, input:tInput} = makeTextField('target', sorted[rand(0,sorted.length-1)]);
    container.appendChild(tWrap);
    container.appendChild(makeBtn('\u21bb Randomize', ()=>{ workingArray = randomArray(rand(8,14)); sorted=[...workingArray].sort((a,b)=>a-b); tInput.value=sorted[rand(0,sorted.length-1)]; loadSteps(binarySearchSteps(sorted, Number(tInput.value))); }));
    container.appendChild(makeBtn('\u25b6 Run Search', ()=>{ loadSteps(binarySearchSteps(sorted, Number(tInput.value))); }));
  },
  onMount(){
    const sorted = [...workingArray].sort((a,b)=>a-b);
    loadSteps(binarySearchSteps(sorted, sorted[Math.floor(sorted.length/2)]));
  }
},

/* ---------- DATA STRUCTURES ---------- */
{
  id:'array-ds', category:'Data Structures', title:'Array', file:'array.js', kind:'array-ds',
  complexity:{time:'O(1) access, O(n) insert/delete', space:'O(n)'},
  desc:'A fixed-layout, index-based collection. Direct access by index is O(1), but inserting or deleting in the middle means shifting elements.',
  pseudocode:[
    'class Array: indexed, contiguous memory',
    'access(i): return arr[i]',
    'update(i, x): arr[i] = x',
    'insertAt(i, x): shift right, then arr[i]=x',
    'deleteAt(i): shift left from i+1',
    'search(x): scan linearly for x'
  ],
  buildControls(container, ctx){
    const {wrap, input} = makeNumberField('value', rand(1,99));
    const {wrap:idxWrap, input:idxInput} = makeNumberField('index', 0, 0);
    container.appendChild(wrap);
    container.appendChild(idxWrap);
    container.appendChild(makeBtn('Access', ()=>loadSteps(ctx.model.access(Number(idxInput.value)), true)));
    container.appendChild(makeBtn('Update', ()=>loadSteps(ctx.model.update(Number(idxInput.value), Number(input.value)), true)));
    container.appendChild(makeBtn('Insert At', ()=>loadSteps(ctx.model.insertAt(Number(idxInput.value), Number(input.value)), true)));
    container.appendChild(makeBtn('Delete At', ()=>loadSteps(ctx.model.deleteAt(Number(idxInput.value)), true)));
    container.appendChild(makeBtn('Search', ()=>loadSteps(ctx.model.search(Number(input.value)), true)));
    container.appendChild(makeBtn('Traverse', ()=>loadSteps(ctx.model.traverse(), true)));
    container.appendChild(makeBtn('Clear', ()=>{ ctx.model.clear(); loadSteps([{items:[],flags:[],line:1,msg:'Array cleared'}]); }));
  },
  onMount(ctx){ ctx.model = ArrayModel(); loadSteps([{items:ctx.model.getItems(), flags:ctx.model.getItems().map(()=>''), line:0, msg:'Array ready — try Access, Update, Insert At, Delete At, Search, or Traverse'}]); }
},
{
  id:'stack', category:'Data Structures', title:'Stack', file:'stack.js', kind:'stack',
  complexity:{time:'O(1) push/pop', space:'O(n)'},
  desc:'Last-In-First-Out (LIFO). Elements are added and removed from the same end (the top).',
  pseudocode:['class Stack:','  push(x): arr[++top] = x','  pop(): return arr[top--]','  peek(): return arr[top]','  isEmpty(): return top == -1'],
  useModel: 'stack',
  buildControls(container, ctx){
    const {wrap, input} = makeNumberField('value', rand(1,99));
    container.appendChild(wrap);
    container.appendChild(makeBtn('Push', ()=>loadSteps(ctx.model.push(Number(input.value)), true)));
    container.appendChild(makeBtn('Pop', ()=>loadSteps(ctx.model.pop(), true)));
    container.appendChild(makeBtn('Peek', ()=>loadSteps(ctx.model.peek(), true)));
    container.appendChild(makeBtn('Clear', ()=>{ ctx.model.clear(); loadSteps([{items:[],flags:[],line:4,msg:'Stack cleared'}]); }));
  },
  onMount(ctx){ ctx.model = StackModel(); loadSteps([{items:[],flags:[],line:4,msg:'Stack ready — push a value to begin'}]); }
},
{
  id:'queue', category:'Data Structures', title:'Queue', file:'queue.js', kind:'queue',
  complexity:{time:'O(1) enqueue/dequeue', space:'O(n)'},
  desc:'First-In-First-Out (FIFO). Elements are added at the rear and removed from the front.',
  pseudocode:['class Queue:','  enqueue(x): arr[rear++] = x','  dequeue(): x=arr[front++]; return x','  peekFront(): return arr[front]','  isEmpty(): return front == rear'],
  buildControls(container, ctx){
    const {wrap, input} = makeNumberField('value', rand(1,99));
    container.appendChild(wrap);
    container.appendChild(makeBtn('Enqueue', ()=>loadSteps(ctx.model.enqueue(Number(input.value)), true)));
    container.appendChild(makeBtn('Dequeue', ()=>loadSteps(ctx.model.dequeue(), true)));
    container.appendChild(makeBtn('Peek', ()=>loadSteps(ctx.model.peek(), true)));
    container.appendChild(makeBtn('Clear', ()=>{ ctx.model.clear(); loadSteps([{items:[],flags:[],line:4,msg:'Queue cleared'}]); }));
  },
  onMount(ctx){ ctx.model = QueueModel(); loadSteps([{items:[],flags:[],line:4,msg:'Queue ready — enqueue a value to begin'}]); }
},
{
  id:'linked-list', category:'Data Structures', title:'Linked List', file:'linkedList.js', kind:'linked-list',
  complexity:{time:'O(1) head insert, O(n) search', space:'O(n)'},
  desc:'A chain of nodes where each node points to the next. Efficient insertion/deletion vs arrays.',
  pseudocode:['class Node: value, next','insertHead(x): node.next=head; head=node','insertTail(x): traverse to last; link node','insertAt(i,x): traverse to i-1; link node','deleteValue(x): find node; unlink it','traverse(): visit head \u2192 ... \u2192 null'],
  buildControls(container, ctx){
    const {wrap, input} = makeNumberField('value', rand(1,99));
    const {wrap:idxWrap, input:idxInput} = makeNumberField('index', 0, 0);
    container.appendChild(wrap);
    container.appendChild(makeBtn('Insert Head', ()=>loadSteps(ctx.model.insertHead(Number(input.value)), true)));
    container.appendChild(makeBtn('Insert Tail', ()=>loadSteps(ctx.model.insertTail(Number(input.value)), true)));
    container.appendChild(idxWrap);
    container.appendChild(makeBtn('Insert At', ()=>loadSteps(ctx.model.insertAt(Number(idxInput.value), Number(input.value)), true)));
    container.appendChild(makeBtn('Delete Value', ()=>loadSteps(ctx.model.deleteValue(Number(input.value)), true)));
    container.appendChild(makeBtn('Traverse', ()=>loadSteps(ctx.model.traverse(), true)));
    container.appendChild(makeBtn('Clear', ()=>{ ctx.model.clear(); loadSteps([{items:[],flags:[],line:5,msg:'List cleared'}]); }));
  },
  onMount(ctx){ ctx.model = LinkedListModel(); loadSteps([{items:[],flags:[],line:5,msg:'List is empty — insert a value to begin'}]); }
},

/* ---------- TREES ---------- */
{
  id:'bst', category:'Trees', title:'Binary Search Tree', file:'bst.js', kind:'bst',
  complexity:{time:'O(log n) avg, O(n) worst', space:'O(n)'},
  desc:'A tree where each node\u2019s left subtree holds smaller values and right subtree holds larger values.',
  pseudocode:['inorder(node): left, visit, right','preorder(node): visit, left, right','postorder(node): left, right, visit','insert(node,x):','  if null: return new Node(x)','  if x<node.value: go left','  else: go right'],
  buildControls(container, ctx){
    const {wrap, input} = makeNumberField('value', rand(1,99));
    container.appendChild(wrap);
    container.appendChild(makeBtn('Insert', ()=>loadSteps(ctx.model.insert(Number(input.value)), true)));
    container.appendChild(makeBtn('Search', ()=>loadSteps(ctx.model.search(Number(input.value)), true)));
    container.appendChild(makeBtn('Inorder', ()=>loadSteps(ctx.model.traversal('in'), true)));
    container.appendChild(makeBtn('Preorder', ()=>loadSteps(ctx.model.traversal('pre'), true)));
    container.appendChild(makeBtn('Postorder', ()=>loadSteps(ctx.model.traversal('post'), true)));
    container.appendChild(makeBtn('Clear', ()=>{ ctx.model.clear(); loadSteps([{snap:{nodes:[],edges:[]},line:0,msg:'Tree cleared'}]); }));
  },
  onMount(ctx){
    ctx.model = BSTModel();
    let steps=[];
    [50,30,70,20,40,60,80].forEach(v=>{ steps = ctx.model.insert(v); });
    loadSteps(steps);
  }
},

/* ---------- GRAPHS ---------- */
{
  id:'graph-bfs', category:'Graphs', title:'Graph BFS', file:'graphBFS.js', kind:'graph',
  complexity:{time:'O(V+E)', space:'O(V)'},
  desc:'Breadth-First Search explores a graph level by level using a queue.',
  pseudocode:['BFS(start):','  queue=[start]; visited={start}','  return when queue empty','  node = queue.dequeue(); visit(node)','  (loop neighbors)','  ','  if neighbor unvisited: mark + enqueue'],
  buildControls(container){
    const selWrap = el('label','field'); selWrap.append('start ');
    const select = el('select');
    select.style.cssText='background:var(--surface-2);color:var(--text);border:1px solid var(--border);border-radius:6px;padding:6px 8px;font-family:var(--font-mono);font-size:12px;';
    GRAPH_NODES.forEach(n=>{ const o=el('option',null,n); o.value=n; select.appendChild(o); });
    selWrap.appendChild(select);
    container.appendChild(selWrap);
    container.appendChild(makeBtn('\u25b6 Run BFS', ()=>loadSteps(graphBFSSteps(select.value), true)));
  },
  onMount(){ loadSteps(graphBFSSteps('A'), true); }
},
{
  id:'graph-dfs', category:'Graphs', title:'Graph DFS', file:'graphDFS.js', kind:'graph',
  complexity:{time:'O(V+E)', space:'O(V)'},
  desc:'Depth-First Search explores as far as possible along each branch before backtracking, using recursion (a stack).',
  pseudocode:['DFS(node):','  if visited: return','  mark visited; visit(node)','  for neighbor in adj[node]:','    explore neighbor'],
  buildControls(container){
    const selWrap = el('label','field'); selWrap.append('start ');
    const select = el('select');
    select.style.cssText='background:var(--surface-2);color:var(--text);border:1px solid var(--border);border-radius:6px;padding:6px 8px;font-family:var(--font-mono);font-size:12px;';
    GRAPH_NODES.forEach(n=>{ const o=el('option',null,n); o.value=n; select.appendChild(o); });
    selWrap.appendChild(select);
    container.appendChild(selWrap);
    container.appendChild(makeBtn('\u25b6 Run DFS', ()=>loadSteps(graphDFSSteps(select.value), true)));
  },
  onMount(){ loadSteps(graphDFSSteps('A'), true); }
},

/* ---------- RECURSION ---------- */
{
  id:'recursion-fib', category:'Recursion', title:'Recursion: Fibonacci', file:'fibRecursion.js', kind:'recursion',
  complexity:{time:'O(2\u207f)', space:'O(n) call stack'},
  desc:'Visualizes the recursive call tree of naive Fibonacci, including the live call stack.',
  pseudocode:['fib(n):','  if n <= 1: return n','  return fib(n-1) + fib(n-2)'],
  useStackPanel:true,
  buildControls(container){
    const {wrap, input} = makeNumberField('n', 5, 1, 7);
    container.appendChild(wrap);
    container.appendChild(makeBtn('\u25b6 Run', ()=>loadSteps(fibRecursionSteps(clamp(Number(input.value),1,7)), true)));
  },
  onMount(){ loadSteps(fibRecursionSteps(5), true); }
},

/* ---------- REFERENCE ---------- */
{
  id:'complexity-reference', category:'Reference', title:'Complexity Cheat-Sheet', file:'complexity.md', kind:'reference',
  complexity:{time:'\u2014', space:'\u2014'},
  desc:'A quick-reference table of time/space complexity for every topic in this visualizer \u2014 handy right before an interview.',
  pseudocode:[
    'Big-O growth, smallest to largest:',
    '  O(1)  < O(log n) < O(n)',
    '  O(n log n) < O(n\u00b2) < O(2\u207f)',
    '',
    'Tip: name best/avg/worst case,',
    'and always mention space too.'
  ],
  buildControls(){},
  onMount(){
    const rows = TOPICS.filter(t=>t.kind!=='reference').map(t=>
      `<tr style="border-bottom:1px solid var(--border-soft);"><td style="padding:9px 12px;">${t.title}</td><td style="padding:9px 12px; color:var(--muted);">${t.category}</td><td style="padding:9px 12px; color:var(--accent);">${t.complexity.time}</td><td style="padding:9px 12px; color:var(--accent-2);">${t.complexity.space}</td></tr>`
    ).join('');
    const html = `
      <div style="width:100%; max-height:100%; overflow:auto; font-family:var(--font-mono); font-size:13px;">
        <table style="width:100%; border-collapse:collapse;">
          <thead>
            <tr style="text-align:left; color:var(--muted); border-bottom:1px solid var(--border);">
              <th style="padding:9px 12px;">Topic</th><th style="padding:9px 12px;">Category</th>
              <th style="padding:9px 12px;">Time</th><th style="padding:9px 12px;">Space</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>`;
    loadSteps([{html, line:0, msg:'Reference table generated live from every topic in this app'}]);
  }
},
];

/* ===================== Sidebar build ===================== */
function buildSidebar(){
  sidebarEl.innerHTML='';
  const cats = [];
  TOPICS.forEach(t=>{ if(!cats.includes(t.category)) cats.push(t.category); });
  cats.forEach(cat=>{
    const wrap = el('div','cat open');
    const head = el('div','cat-head');
    head.innerHTML = `<span class="chev">\u25b6</span><span>${cat}</span>`;
    head.addEventListener('click', ()=>wrap.classList.toggle('open'));
    wrap.appendChild(head);
    const items = el('div','cat-items');
    TOPICS.filter(t=>t.category===cat).forEach(t=>{
      const item = el('div','topic-item');
      item.tabIndex = 0;
      item.innerHTML = `<span class="tdot"></span><span>${t.title}</span>`;
      item.dataset.id = t.id;
      item.addEventListener('click', ()=>selectTopic(t.id));
      item.addEventListener('keydown', (e)=>{ if(e.key==='Enter') selectTopic(t.id); });
      items.appendChild(item);
    });
    wrap.appendChild(items);
    sidebarEl.appendChild(wrap);
  });
}

/* ===================== Topic mount ===================== */
function selectTopic(id){
  const topic = TOPICS.find(t=>t.id===id);
  if(!topic) return;
  player.pause();
  currentTopic = topic;
  currentRenderer = makeRenderer(topic);

  $$all('.topic-item').forEach(it=>it.classList.toggle('active', it.dataset.id===id));

  breadcrumbFileEl.textContent = topic.file;
  codeFileLabelEl.textContent = topic.file;
  stageTitleEl.textContent = topic.title;
  stageDescEl.textContent = topic.desc;
  complexityPillsEl.innerHTML = `<span class="pill">Time <b>${topic.complexity.time}</b></span><span class="pill">Space <b>${topic.complexity.space}</b></span>`;

  topicControlsEl.innerHTML='';
  const ctx = {};
  topic.buildControls(topicControlsEl, ctx);

  stackPanelEl.style.display = topic.useStackPanel ? 'block' : 'none';

  topic.onMount(ctx);
}

function $$all(sel){ return Array.from(document.querySelectorAll(sel)); }

/* ===================== Transport controls ===================== */
btnStepBack.addEventListener('click', ()=>{ player.pause(); player.stepBack(); });
btnStepFwd.addEventListener('click', ()=>{ player.pause(); player.stepForward(); });
btnPlayPause.addEventListener('click', ()=>{
  if(player.playing){ player.pause(); updateProgressLabel(player.idx, player.steps.length); }
  else { player.play(); btnPlayPause.textContent='\u23f8 Pause'; }
});
btnReset.addEventListener('click', ()=>{ player.reset(); });
speedRange.addEventListener('input', ()=>{
  const v = Number(speedRange.value); // 1 (slow) .. 100 (fast)
  player.setSpeed(1050 - v*9);
});
player.setSpeed(1050 - Number(speedRange.value)*9);
player.onIndexChange = (idx,total)=>updateProgressLabel(idx,total);

/* ===================== Init ===================== */
buildSidebar();
selectTopic('bubble-sort');

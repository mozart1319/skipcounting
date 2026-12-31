(function(){
'use strict';
var LIMITS={seedMax:999999,seedChars:6,totalProblems:12,termsPerRow:8,givenTerms:3};
var SPECS={
  by2:{label:'Count by 2s',step:2,maxMult:20},
  by3:{label:'Count by 3s',step:3,maxMult:12},
  by4:{label:'Count by 4s',step:4,maxMult:12},
  by5:{label:'Count by 5s',step:5,maxMult:12},
  by10:{label:'Count by 10s',step:10,maxMult:12}
};
var MODES={
  by2:{label:'Count by 2s'},
  by5:{label:'Count by 5s'},
  by10:{label:'Count by 10s'},
  by3:{label:'Count by 3s'},
  by4:{label:'Count by 4s'},
  mixed:{label:'Mixed, count by 2s, 3s, 4s, 5s and 10s'}
};
var ALL_KEYS=['by2','by3','by4','by5','by10'];
var PER_PAGE=[4,6,9];
function el(id){return document.getElementById(id);}
function mulberry32(seed){var a=seed>>>0;return function(){a=(a+0x6D2B79F5)|0;var t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return ((t^(t>>>14))>>>0)/4294967296;};}
function formatNum(n){var s=String(n),out='';while(s.length>3){out=','+s.slice(-3)+out;s=s.slice(0,-3);}return s+out;}
function parseSeed(raw){var s=String(raw||'').trim();if(!s)return{valid:false,error:'Type a seed from 0 to 999999.'};if(!/^[0-9]{1,6}$/.test(s))return{valid:false,error:'Use a seed from 0 to 999999 (digits only).'};return{valid:true,seed:parseInt(s,10)};}
function makeProblems(modeKey,seed){
  if(modeKey!=='mixed'&&!SPECS[modeKey]) return [];
  var rnd=mulberry32(seed),seen={},out=[],attempts=0;
  while(out.length<LIMITS.totalProblems&&attempts<10000){
    attempts++;
    var sk=modeKey==='mixed'?ALL_KEYS[Math.floor(rnd()*ALL_KEYS.length)]:modeKey;
    var spec=SPECS[sk];
    var mult=1+Math.floor(rnd()*spec.maxMult);
    var start=spec.step*mult;
    var key=sk+':'+start;
    if(seen[key]) continue;
    var terms=[],ok=true;
    for(var i=0;i<LIMITS.termsPerRow;i++){terms.push(start+i*spec.step);}
    for(var j=1;j<terms.length;j++){if(terms[j]-terms[j-1]!==spec.step) ok=false;}
    if(!ok) continue;
    seen[key]=1;
    out.push({mode:sk,modeLabel:spec.label,step:spec.step,start:start,terms:terms,given:LIMITS.givenTerms,label:spec.label});
  }
  return out;
}
function collect(){
  var modeKey=el('modeSelect').value;
  var perPage=parseInt(el('perPageSelect').value,10);
  var paper=el('paperSelect').value;
  var showHeader=!!el('headerCheck').checked;
  var showAnswerKey=!!el('answerKeyCheck').checked;
  var seedParsed=parseSeed(el('seedInput').value);
  var error='';
  if(!MODES[modeKey])error='Pick a problem type.';
  else if(!seedParsed.valid)error=seedParsed.error;
  else if(PER_PAGE.indexOf(perPage)<0)error='Pick 4, 6 or 9 problems per page.';
  else if(paper!=='Letter'&&paper!=='A4')error='Pick US Letter or A4 paper.';
  var problems=error?[]:makeProblems(modeKey,seedParsed.seed);
  if(!error&&problems.length<LIMITS.totalProblems)error='Could not generate 12 problems for this seed. Try another seed.';
  var problemPages=problems.length?Math.ceil(problems.length/perPage):0;
  var pages=problemPages+(showAnswerKey?problemPages:0);
  return {valid:!error,error:error,mode:modeKey,modeLabel:MODES[modeKey]?MODES[modeKey].label:'',seed:seedParsed.valid?seedParsed.seed:null,perPage:perPage,paper:paper,showHeader:showHeader,showAnswerKey:showAnswerKey,problems:problems,numbers:problems.map(function(p){return p.start;}),steps:problems.map(function(p){return p.step;}),problemPages:problemPages,pages:pages};
}
function addHeader(page,state,title){
  if(state.showHeader){var nd=document.createElement('div');nd.className='name-date';var n=document.createElement('span');n.className='nd';n.textContent='Name:';var dd=document.createElement('span');dd.className='nd date';dd.textContent='Date:';nd.appendChild(n);nd.appendChild(dd);page.appendChild(nd);}
  var head=document.createElement('div');head.className='page-head';var ht=document.createElement('span');ht.className='head-title';ht.textContent=title;head.appendChild(ht);page.appendChild(head);
}
function makeProblemCard(p,num,answer){
  var card=document.createElement('div');card.className='problem-card seq-card';
  card.setAttribute('data-step',String(p.step));card.setAttribute('data-start',String(p.start));card.setAttribute('data-mode',p.mode);
  var top=document.createElement('div');top.className='problem-top';
  var no=document.createElement('span');no.className='problem-no';no.textContent=String(num)+'.';
  var expr=document.createElement('span');expr.className='problem-number seq-label';expr.textContent=p.label;
  top.appendChild(no);top.appendChild(expr);card.appendChild(top);
  var row=document.createElement('div');row.className='seq-row';
  p.terms.forEach(function(term,i){
    var given=i<p.given;
    var cell=document.createElement('span');
    cell.className='seq-cell'+(given&&!answer?' given':((given||answer)?' filled':' blank'));
    cell.textContent=(given||answer)?formatNum(term):'';
    cell.setAttribute('data-term',String(term));
    row.appendChild(cell);
    if(i<p.terms.length-1){var arrow=document.createElement('span');arrow.className='seq-arrow';arrow.textContent=',';row.appendChild(arrow);}
  });
  card.appendChild(row);
  return card;
}
function makePage(state,problems,startIndex,answer){
  var page=document.createElement('div');page.className='sheet-page per-'+state.perPage+(answer?' answer-page':'');page.setAttribute('data-paper',state.paper);
  addHeader(page,state,answer?'Answer key — skip counting':'Skip counting practice');
  var grid=document.createElement('div');grid.className='problem-grid seq-grid';
  problems.forEach(function(p,i){grid.appendChild(makeProblemCard(p,startIndex+i+1,answer));});
  page.appendChild(grid);return page;
}
function render(){
  var state=collect();var sheet=el('sheet');sheet.setAttribute('data-paper',state.paper);
  document.getElementById('pageRule').textContent='@page { size: '+state.paper+' portrait; margin: 0; }';
  var err=el('formError');if(state.error){err.textContent=state.error;err.hidden=false;}else{err.hidden=true;err.textContent='';}
  el('printBtn').disabled=!state.valid;
  while(sheet.firstChild)sheet.removeChild(sheet.firstChild);
  if(!state.valid){var box=document.createElement('div');box.className='chart-error';box.textContent=state.error;sheet.appendChild(box);el('sheetInfo').textContent='Fix the highlighted field and the sheet will redraw.';window.__skipState=state;return state;}
  for(var start=0;start<state.problems.length;start+=state.perPage){sheet.appendChild(makePage(state,state.problems.slice(start,start+state.perPage),start,false));}
  if(state.showAnswerKey){for(var a=0;a<state.problems.length;a+=state.perPage){sheet.appendChild(makePage(state,state.problems.slice(a,a+state.perPage),a,true));}}
  el('sheetInfo').textContent=state.problems.length+' problems ('+state.perPage+' per page, '+state.problemPages+' problem page'+(state.problemPages===1?'':'s')+(state.showAnswerKey?', plus '+state.problemPages+' answer key page'+(state.problemPages===1?'':'s'):'')+') for '+state.modeLabel.toLowerCase()+'.';
  window.__skipState=state;return state;
}
['modeSelect','seedInput','perPageSelect','paperSelect','headerCheck','answerKeyCheck'].forEach(function(id){var n=el(id);if(!n)return;n.addEventListener('input',render);n.addEventListener('change',render);n.addEventListener('click',function(){setTimeout(render,0);});});
el('printBtn').addEventListener('click',function(){if((window.__skipState||collect()).valid)window.print();});
window.SkipCounting={getState:function(){return window.__skipState||collect();},parseSeed:parseSeed,makeProblems:makeProblems,formatNum:formatNum,limits:LIMITS,modes:MODES,specs:SPECS};
if('serviceWorker' in navigator&&location.protocol.indexOf('http')===0){window.addEventListener('load',function(){navigator.serviceWorker.register('./sw.js').catch(function(){});});}
render();
})();

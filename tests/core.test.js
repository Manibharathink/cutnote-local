'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const C=require('../core.js');
const fs=require('node:fs');
const path=require('node:path');
const ex=require('../examples/crossing.json');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const {clip,notes}=ex;
const n=notes[1];
const valid=(fields={})=>C.checkNote({...n,...fields},clip.duration);
test('elapsed timestamps round-trip across second, minute and hour boundaries',()=>{
  for(const ms of [0,1,999,1000,60000,3599999,3600000,360000089]){
    assert.equal(C.parseTime(C.stamp(ms)),ms);
  }
  assert.equal(C.stamp(1),'00:00:00.001');
});
test('shorthand accepts seconds, minute and hour prefixes, dot and comma',()=>{
  for(const s of ['65.3','1:05,3','00:01:05.300'])assert.equal(C.parseTime(s),65300);
});
test('malformed and unsafe time values fail explicitly',()=>{
  for(const s of ['-1','',':01','1:60','1:60:00','3.0011','fff','99e9','99999999999999999'])
    assert.throws(()=>C.parseTime(s));
  for(const ms of [-1,1.2,NaN,Infinity])assert.throws(()=>C.stamp(ms));
});
test('points at both clip boundaries and a full-span range',()=>{
  for(const start of [0,12000])assert.equal(valid({start,end:null}).start,start);
  assert.equal(valid({start:0,end:12000}).end,12000);
});
test('reject invalid ranges and times',()=>{
  for(const fields of [{start:-1},{start:12001,end:null},{start:2.3},{end:4800},{end:4799},{end:12001},{end:'3'}])
    assert.throws(()=>valid(fields));
});
test('malformed note fields fail closed',()=>{
  for(const fields of [{kind:'unknown'},{text:' '},{text:'z'.repeat(1001)},{text:'\x00'},{done:'true'},{text:42}])
    assert.throws(()=>valid(fields));
});
test('session round trip normalizes note order without mutating source',()=>{
  const input=[...notes].reverse();
  assert.deepEqual(C.unpack(C.pack(clip,input),clip),notes);
  assert.equal(input[0],notes[2]);
});
test('verify file metadata including duration tolerance',()=>{
  for (const fields of [{name:'other.webm'},{size:120},{duration:12003}])
    assert.throws(()=>C.unpack(JSON.stringify(ex),{...clip,...fields}),/Different clip/);
  assert.deepEqual(C.unpack(JSON.stringify(ex),{...clip,duration:11999}),notes);
});
test('reject corrupt, oversized and unsupported sessions',()=>{
  for(const s of ['{','null','[]','{}',JSON.stringify({...ex,schema:'other'}),JSON.stringify({...ex,notes:[null]})])
    assert.throws(()=>C.unpack(s,clip));
  assert.throws(()=>C.pack(clip,Array(1001).fill(n)));
  assert.throws(()=>C.unpack(JSON.stringify({...ex,notes:Array(1001).fill(n)}),clip));
});
test('CSV preserves Tamil, nested quotes, commas and line breaks',()=>{
  const s=C.csv(clip,[valid({text:'படம், "சரி"\nline 2'})]);
  assert.ok(s.startsWith('\uFEFF'));
  assert.ok(s.endsWith('"படம், ""சரி""\nline 2"\r\n'));
  assert.ok(s.includes('"4800","6500","1700"'));
});
test('spreadsheet formula protection covers filenames and notes',()=>{
  for(const value of ['=1+2','+SUM(1,2)',' @name','-9','\t=office','＝x']){
    const result=C.csv({...clip,name:value},[valid({text:value})]);
    assert.ok(result.includes('"\''+value+'"'));
    assert.ok(result.endsWith('"\''+value.trim()+'"\r\n'));
  }
});
test('demo CSV matches documented fixture byte for byte',()=>{
  assert.equal(C.csv(clip,notes),read('examples/crossing-review.csv'));
});
test('demo session and source video references match',()=>{
  const context={};
  require('node:vm').runInNewContext(read('sample.js')+';this.result=JSON.stringify([DEMO_URL, DEMO_NOTES])',context);
  assert.deepEqual(JSON.parse(context.result),['examples/crossing.webm',notes]);
});
test('single-file build includes demo bytes, logic and license, no linked scripts',()=>{
  const html=read('dist/Cutnote-Local.html');
  assert.ok(html.includes(read('LICENSE'))&&html.includes(read('core.js'))&&html.includes(read('app.js')));
  assert.ok(html.includes(fs.readFileSync(path.join(__dirname,'../examples/crossing.webm')).toString('base64')));
  assert.doesNotMatch(html,/<script src|rel="stylesheet"/);
});
test('open list hides completed notes, omits filenames and sorts points and ranges',()=>{
  const list=C.openList(clip,[...notes].reverse());
  assert.equal(list,'1. 00:00:01.850 · Text\n'+notes[0].text+'\n\n2. 00:00:04.800 – 00:00:06.500 · Color\n'+notes[1].text);
});
test('no pending work produces an empty list',()=>{
  assert.equal(C.openList(clip,[notes[2]]),'');
});

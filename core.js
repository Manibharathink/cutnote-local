// Milliseconds are the interchange unit. Media.currentTime is converted at the UI boundary.
(function (root) {
  'use strict';
  const kinds = ['Cut', 'Color', 'Sound', 'Text', 'Other'];
  const schema = 'cutnote-local/1';
  const maxNotes = 1000;
  const maxBytes = 10 * 1024 * 1024;
  const fail = msg => { throw new Error(msg); };
  function stamp(ms) {
    if (!Number.isSafeInteger(ms) || ms < 0) fail('Use whole, non-negative milliseconds.');
    const pair = n => String(n).padStart(2, '0');
    return [Math.floor(ms/3600000), Math.floor(ms/60000)%60, Math.floor(ms/1000)%60]
      .map(pair).join(':') + '.' + String(ms%1000).padStart(3, '0');
  }
  function parseTime(text) {
    const m = /^(?:(?:(\d+):)?([0-5]?\d):)?(\d+)(?:[.,](\d{1,3}))?$/.exec(text.trim());
    if (!m || (m[2] != null && Number(m[3]) >= 60))
      fail('Enter seconds (3.250) or HH:MM:SS.mmm.');
    const ms = ((Number(m[1]||0)*60 + Number(m[2]||0))*60 + Number(m[3]))*1000 +
      Number((m[4]||'').padEnd(3,'0'));
    if (!Number.isSafeInteger(ms)) fail('Time is too large.');
    return ms;
  }
  function checkNote(n, duration) {
    if (!n || !Number.isSafeInteger(n.start) || n.start < 0 || n.start > duration)
      fail('Start must be inside this video.');
    if (n.end !== null && (!Number.isSafeInteger(n.end) || n.end <= n.start || n.end > duration))
      fail('End must be after the start and inside this video.');
    if (!kinds.includes(n.kind) || typeof n.done !== 'boolean') fail('Unknown category or status.');
    if (typeof n.text !== 'string' || !n.text.trim() || n.text.length > 1000 ||
        /[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(n.text))
      fail('Enter a note between 1 and 1,000 characters.');
    return {start:n.start, end:n.end, kind:n.kind, text:n.text.trim(), done:n.done};
  }
  function sorted(notes) { return [...notes].sort((a,b) => a.start-b.start); }
  function pack(clip, notes) {
    if (notes.length > maxNotes) fail('This review has reached 1,000 notes.');
    return JSON.stringify({schema, clip, notes:sorted(notes).map(n=>checkNote(n,clip.duration))},null,2);
  }
  function unpack(str, clip) {
    let doc;
    try { doc = JSON.parse(str); } catch { fail('Invalid JSON. Choose a Cutnote session.'); }
    if (doc?.schema!==schema || !Array.isArray(doc.notes) || doc.notes.length>maxNotes)
      fail('Choose a Cutnote v1 session with at most 1,000 notes.');
    if (clip.name!==doc.clip?.name || clip.size!==doc.clip.size ||
        !Number.isSafeInteger(doc.clip.duration) || Math.abs(clip.duration-doc.clip.duration)>2)
      fail('Different clip. Open the original video with the same name, size and duration.');
    return sorted(doc.notes.map(n=>checkNote(n,clip.duration)));
  }
  // Quote every cell, including newlines. Prefix formula-like text for spreadsheets.
  function cell(value) {
    let s=String(value);
    if (/^[\s\u0000-\u001f\u200b-\u200f\u2060]*[=+@\-＝＋＠－]/u.test(s) || /^[\r\n\t]/.test(s)) s="'"+s;
    return '"' + s.replaceAll('"','""') + '"';
  }
  function csv(clip, notes) {
    const rows=[['Clip','In','Out','In_ms','Out_ms','Length_ms','Category','Status','Note']];
    for (const item of sorted(notes)) {
      const n=checkNote(item,clip.duration);
      rows.push([clip.name, stamp(n.start), n.end===null?'':stamp(n.end),n.start,
        n.end??'', n.end===null?'':n.end-n.start, n.kind,n.done?'Done':'Open',n.text]);
    }
    return '\uFEFF' + rows.map(r=>r.map(cell).join(',')).join('\r\n')+'\r\n';
  }
  function openList(clip,notes) {
    return sorted(notes).filter(n=>!n.done).map((item,i)=>{
      const n=checkNote(item,clip.duration);
      const range=stamp(n.start)+(n.end===null?'':' – '+stamp(n.end));
      return (i+1)+'. '+range+' · '+n.kind+'\n'+n.text;
    }).join('\n\n');
  }
  const api = {openList,stamp,parseTime,checkNote,sorted,pack,unpack,csv,kinds,maxNotes,maxBytes};
  if (typeof module!=='undefined') module.exports=api;
  else root.Cutnote=api;
})(globalThis);

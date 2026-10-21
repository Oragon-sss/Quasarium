// Structural identity avoids relying on minified Three.js constructor names.
import { readFileSync, writeFileSync } from 'node:fs';
const [beforePath, afterPath, output] = process.argv.slice(2);
if (!beforePath || !afterPath || !output) throw new Error('Usage: BEFORE AFTER OUTPUT');
function inspect(path) {
  const heap = JSON.parse(readFileSync(path,'utf8'));
  const fields = heap.snapshot.meta.node_fields, width=fields.length;
  const ni=fields.indexOf('name'), ti=fields.indexOf('type'), ei=fields.indexOf('edge_count');
  const types=heap.snapshot.meta.node_types[ti];
  const ef=heap.snapshot.meta.edge_fields, ew=ef.length, en=ef.indexOf('name_or_index'), et=ef.indexOf('type'), to=ef.indexOf('to_node');
  const edgeTypes=heap.snapshot.meta.edge_types[et];
  const classes={}, objects=[];
  let edgeOffset=0;
  const wanted=new Set(['SphereGeometry','RingGeometry','BufferGeometry','TubeGeometry','TorusGeometry','PlaneGeometry','Mesh','Group','Scene']);
  for(let offset=0;offset<heap.nodes.length;offset+=width){
    const count=heap.nodes[offset+ei], kind=types[heap.nodes[offset+ti]], name=heap.strings[heap.nodes[offset+ni]];
    if(kind==='native' && /^WebGL(Program|Shader|Buffer|Texture)$/.test(name))classes[name]=(classes[name]??0)+1;
    if(kind==='object'){
      let type,uuid;
      for(let i=0;i<count;i++){
        const e=edgeOffset+i*ew;
        if(edgeTypes[heap.edges[e+et]]!=='property')continue;
        const key=heap.strings[heap.edges[e+en]];
        if(key==='type')type=heap.strings[heap.nodes[heap.edges[e+to]+ni]];
        if(key==='uuid')uuid=heap.strings[heap.nodes[heap.edges[e+to]+ni]];
      }
      if(wanted.has(type) && uuid)objects.push({type,uuid});
    }
    edgeOffset+=count*ew;
  }
  const counts={};for(const {type} of objects)counts[type]=(counts[type]??0)+1;
  return {classes,objects,counts};
}
const before=inspect(beforePath), after=inspect(afterPath);
const first=new Set(before.objects.map(o=>o.type+':'+o.uuid)), last=new Set(after.objects.map(o=>o.type+':'+o.uuid));
const summary={before:{native:before.classes,objects:before.counts},after:{native:after.classes,objects:after.counts},
  added:after.objects.filter(o=>!first.has(o.type+':'+o.uuid)), removed:before.objects.filter(o=>!last.has(o.type+':'+o.uuid)),
  limitations:'Public type/uuid properties identify Three objects structurally; not a dominator/retained-size proof or direct VRAM accounting.'};
writeFileSync(output,JSON.stringify(summary,null,2)+'\n');
process.stdout.write(JSON.stringify(summary,null,2)+'\n');

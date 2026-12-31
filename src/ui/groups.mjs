// Screen-space groups keep the same scale on both map providers.
export function groups(rows, project, near){
 const cells=new Map(), result=[],gap=near?53:84
 for(const row of rows){
 const {x,y}=project(row),cx=Math.floor(x/gap),cy=Math.floor(y/gap)
 let found
 for(let i=cx-1;i<=cx+1&&!found;i++)for(let j=cy-1;j<=cy+1&&!found;j++)
 found=cells.get(i+','+j)?.find(p=>Math.hypot(x-p.x,y-p.y)<gap)
 if(found){found.rows.push(row);continue}
 const group={x,y,rows:[row]}
 const key=cx+','+cy
 if(!cells.has(key))cells.set(key,[])
 cells.get(key).push(group);result.push(group)
 }
 return result
}

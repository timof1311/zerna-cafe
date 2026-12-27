// QR Code Model 2, version 5, error correction L, mask 0.
// Byte mode supports up to 106 UTF-8 bytes.
function makeQR(text) {
  const bytes = Array.from(new TextEncoder().encode(text));
  if (bytes.length > 106) throw new RangeError('QR capacity');
  const bits = [];
  function append(value, length) {
    for (let i=length-1;i>=0;i--) bits.push((value >>> i)&1);
  }
  append(4,4); append(bytes.length,8);
  bytes.forEach(byte => append(byte,8));
  append(0,Math.min(4,864-bits.length));
  while (bits.length%8) bits.push(0);
  const data = [];
  for (let i=0;i<bits.length;i+=8) data.push(bits.slice(i,i+8).reduce((a,b) => a*2+b,0));
  for (let pad=0;data.length<108;pad++) data.push(pad%2 ? 0x11 : 0xec);
  function multiply(a,b) {
    let result=0;
    for (let i=7;i>=0;i--) {
      result = (result<<1) ^ ((result>>>7)*0x11d);
      result ^= ((b>>>i)&1)*a;
    }
    return result;
  }
  const divisor = Array(26).fill(0);
  divisor[25]=1;
  let root=1;
  for (let i=0;i<26;i++) {
    for (let j=0;j<26;j++) {
      divisor[j]=multiply(divisor[j],root);
      if (j+1<26) divisor[j] ^= divisor[j+1];
    }
    root=multiply(root,2);
  }
  const remainder=Array(26).fill(0);
  for (const byte of data) {
    const factor=byte ^ remainder.shift();
    remainder.push(0);
    for (let i=0;i<26;i++) remainder[i] ^= multiply(divisor[i],factor);
  }
  const stream=[];
  for (const byte of [...data,...remainder]) for (let i=7;i>=0;i--) stream.push((byte>>>i)&1);
  const size=37;
  const modules=Array.from({length:size},()=>Array(size).fill(false));
  const fixed=Array.from({length:size},()=>Array(size).fill(false));
  function set(x,y,value) {
    if (x<0 || y<0 || x>=size || y>=size) return;
    modules[y][x]=Boolean(value); fixed[y][x]=true;
  }
  for (let i=0;i<size;i++) { set(6,i,i%2===0); set(i,6,i%2===0); }
  function finder(cx,cy) {
    for (let dy=-4;dy<=4;dy++) for (let dx=-4;dx<=4;dx++) {
      const distance=Math.max(Math.abs(dx),Math.abs(dy));
      set(cx+dx,cy+dy,distance!==2 && distance!==4);
    }
  }
  finder(3,3); finder(size-4,3); finder(3,size-4);
  for (let dy=-2;dy<=2;dy++) for (let dx=-2;dx<=2;dx++)
    set(30+dx,30+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1);
  const formatData=8;
  let rem=formatData;
  for (let i=0;i<10;i++) rem=(rem<<1)^((rem>>>9)*0x537);
  const format=((formatData<<10)|rem)^0x5412;
  const bit=i => (format>>>i)&1;
  for (let i=0;i<=5;i++) set(8,i,bit(i));
  set(8,7,bit(6)); set(8,8,bit(7)); set(7,8,bit(8));
  for (let i=9;i<15;i++) set(14-i,8,bit(i));
  for (let i=0;i<8;i++) set(size-1-i,8,bit(i));
  for (let i=8;i<15;i++) set(8,size-15+i,bit(i));
  set(8,size-8,true);
  let index=0, upward=true;
  for (let right=size-1;right>=1;right-=2) {
    if (right===6) right=5;
    for (let v=0;v<size;v++) {
      const y=upward ? size-1-v : v;
      for (let j=0;j<2;j++) {
        const x=right-j;
        if (!fixed[y][x]) {
          const value=index<stream.length ? stream[index++] : 0;
          modules[y][x]=Boolean(value ^ ((x+y)%2===0 ? 1 : 0));
        }
      }
    }
    upward=!upward;
  }
  let path='';
  for (let y=0;y<size;y++) for (let x=0;x<size;x++)
    if (modules[y][x]) path += 'M'+(x+4)+' '+(y+4)+'h1v1h-1z';
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45" role="img" aria-label="QR-код меню" shape-rendering="crispEdges"><rect width="45" height="45" fill="white"/><path d="'+path+'" fill="black"/></svg>';
}

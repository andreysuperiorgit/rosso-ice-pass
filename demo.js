const inputs='AAAAAAAAAAAAAAAAASLLLLLLLLLLLLLLLLLLLRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRooLLSLLLLLLLLLLLLLLLLLLLRRRRooooooooo';
function controlsFor(t){
 let k=inputs[Math.floor(t/24)];
 return {ArrowUp:['A','L','R','S','T'].includes(k),ArrowLeft:['L','l','S'].includes(k),ArrowRight:['R','r','T'].includes(k),Space:k==='S'||k==='T'}
}

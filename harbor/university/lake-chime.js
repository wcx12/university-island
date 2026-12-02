// The same struck tubes are heard at the rail and on the visitor's saved page.
let clip;
export function chimeRecording() {
  if(clip) return clip;
  const hz=16000,length=hz*3,bytes=new Uint8Array(44+length*2),data=new DataView(bytes.buffer);
  const label=(offset,s)=>{for(let i=0;i<s.length;i++) bytes[offset+i]=s.charCodeAt(i);};
  label(0,'RIFF'); data.setUint32(4,bytes.length-8,true); label(8,'WAVE');label(12,'fmt ');
  data.setUint32(16,16,true);data.setUint16(20,1,true);data.setUint16(22,1,true);
  data.setUint32(24,hz,true);data.setUint32(28,hz*2,true);data.setUint16(32,2,true);data.setUint16(34,16,true);
  label(36,'data');data.setUint32(40,length*2,true);
  for(let i=0;i<length;i++){
    let amplitude=0;
    for(const [start,f] of [[.05,523.25],[.32,783.99],[.78,659.25]]){
      const t=i/hz-start;if(t<0) continue;
      amplitude+=.23*Math.min(1,t*100)*Math.exp(-2.6*t)*(Math.sin(t*f*2*Math.PI)+.21*Math.exp(-3*t)*Math.sin(t*f*5.52*Math.PI));
    }
    data.setInt16(44+i*2,Math.round(amplitude*23500),true);
  }
  let binary='';for(let i=0;i<bytes.length;i+=8192) binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
  clip='data:audio/wav;base64,'+btoa(binary);return clip;
}
let ctx:AudioContext|undefined,master:GainNode|undefined
export let muted=false
export function enable(){
 if(muted||!window.AudioContext)return
 ctx??=new AudioContext()
 if(ctx.state==='suspended')void ctx.resume()
 if(!master){master=ctx.createGain();master.connect(ctx.destination)}
}
export function silence(){
 master?.disconnect();master=undefined
}
export function toggle(){
 muted=!muted
 if(muted)silence()
 else {enable();sound('hit')}
}
const fx={
 launch:[250,510,.12,.035],hit:[980,490,.16,.14],miss:[165,54,.22,.065],
 rewind:[100,1600,.48,.06],duo:[580,1420,.24,.11],ready:[90,260,.21,.09]
}
export function sound(name:keyof typeof fx,delay=0){
 if(!master||!ctx||muted)return
 const [from,to,len,gain]=fx[name]
 const t=ctx.currentTime+delay,o=ctx.createOscillator(),g=ctx.createGain()
 o.type=name==='miss'||name==='rewind'?'triangle':'sine'
 o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(to,t+len)
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(gain,t+.007);g.gain.exponentialRampToValueAtTime(.0001,t+len)
 o.connect(g);g.connect(master);o.start(t);o.stop(t+len+.01)
}

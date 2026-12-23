'use client'
import {useEffect,useState,useRef} from 'react'
import {Check, ChevronDown, CircleHelp, LockKeyhole, Menu, MonitorSmartphone, Pause, Play, Settings2, ShieldCheck, Smartphone, Tablet, Timer, Volume2, X, AudioLines, Headphones, CalendarDays} from 'lucide-react'
import {db,manage,type Device} from './client'

const faq=[
 ['What does TimelyScreen do?', 'You set limits in Apple’s Screen Time settings. TimelyScreen guides you through entering a new four-digit Screen Time passcode and holds it until your chosen end date. Your phone stays usable. TimelyScreen cannot read your usage, change settings remotely or verify that limits are active.'],
 ['Can I use this on my own iPhone or iPad?', 'Yes. Use a device you own and manage yourself. Open the guide on a computer or second device so you can follow along in Settings. For family-managed devices or devices controlled by an employer, ask the administrator instead.'],
 ['What if I need access early?', 'Keep Apple Account recovery enabled. For urgent access, use Change Screen Time Passcode in Settings and follow Apple’s recovery prompts. TimelyScreen cannot release an active code early. Anyone who remembers or records the code may still change their settings.'],
 ['What happens when my time is up?', 'Sign in, open My devices and reveal your passcode. In Screen Time settings, use it to change or turn off the passcode. Your limits remain in place until you change them.'],
 ['What information do you store?', 'For signed-in setups, we store your email, device nickname, duration, release time and encrypted Screen Time code. The code is available to your browser during setup and after expiry. We never need your Apple Account credentials or device unlock code. Practice sessions stay in this tab.']
]
const steps=[
 [Settings2,'Choose your limits','Pick the apps and websites you want to spend less time on in Apple’s Screen Time settings.'],
 [LockKeyhole,'Set your passcode','Follow the audio prompts to enter a new Screen Time code. We’ll hold it for the duration you choose.'],
 [Timer,'Get your code back','When your timer ends, reveal the code in your dashboard and adjust your limits whenever you like.']
] as const
const guide=[
 ['App limits','In Settings, open Screen Time. Turn on App & Website Activity if needed. Choose App Limits, then Add Limit. Pick your apps, set a daily allowance and enable Block at End of Limit if available.'],
 ['Downtime and essentials','Schedule Downtime if you want a regular break. In Always Allowed, keep calls, directions, health tools and any essential apps accessible.'],
 ['Web content','For website limits, open Content & Privacy Restrictions. Under App Store, Media, Web & Games, select Web Content. Choose the filter or sites you want.'],
 ['App and account changes','Optional restrictions include installing or deleting apps in iTunes & App Store Purchases. Leave account changes and recovery available. Check that you can still access your email and this site.']
]
type View='home'|'login'|'signup'|'devices'|'device'|'limits'|'audio'|'confirm'|'reveal'
const phases:View[]=['device','limits','audio','confirm']
const date=(t:number)=>new Date(t).toLocaleString(undefined,{month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'})
function remaining(ms:number){
 const seconds=Math.max(0,Math.ceil(ms/1000))
 return [Math.floor(seconds/86400)+'d',Math.floor(seconds/3600)%24+'h',Math.floor(seconds/60)%60+'m',seconds%60+'s'].join(' ')
}
function Brand({click}:{click:()=>void}){
 return <button className="brand" onClick={click}><img src="/icon.svg" width="36" height="36" alt=""/>TimelyScreen</button>
}
function PasscodePlayer({pin,practice,done}:{pin:string,practice:boolean,done:()=>void}){
 const [visible,show]=useState(false),[playing,play]=useState(false),[status,say]=useState(''),[heard,complete]=useState(false)
 const version=useRef(0)
 const ctx=useRef<AudioContext|null>(null)
 function closeAudio(){
   version.current++
   if(ctx.current)void ctx.current.close()
   ctx.current=null
 }
 function stop(){closeAudio();play(false);say('')}
 useEffect(()=>()=>closeAudio(),[])
 async function speak(sample=false){
   stop();show(false)
   const run=version.current
   play(true);say('Preparing audio…')
   try{
     const audio=new AudioContext()
     ctx.current=audio
     await audio.resume()
     // Fetch every digit in the same single asset regardless of the code.
     const response=await fetch('/digits.wav')
     if(!response.ok)throw Error()
     const buffer=await audio.decodeAudioData(await response.arrayBuffer())
     if(run!==version.current)return
     const digits=sample?'123':pin+pin
     say(sample?'Sound check · One, two, three':'Enter four digits, then repeat after the pause.')
     const start=audio.currentTime+0.35
     Array.from(digits).forEach((digit,i)=>{
       const src=audio.createBufferSource()
       src.buffer=buffer
       src.connect(audio.destination)
       if(i===digits.length-1)src.onended=()=>{
         if(run!==version.current)return
         stop()
         if(!sample)complete(true)
         say(sample?'Volume check complete.':'Playback complete.')
       }
       src.start(start+i*1.6+(i>=4?3:0),Number(digit),1)
     })
   }catch{
     if(run!==version.current)return
     stop();say('Could not play audio. Check your sound settings or use Show code.')
   }
 }
 return <>
 <div className="well"><Headphones/><strong>{practice?'Listen to a sample code':'Get ready in Settings'}</strong>
 {practice?'Leave your device settings unchanged. This sample will disappear when you exit.':'On your device, open Screen Time → Passcode & Management → Lock Screen Time Settings. Older versions may show the lock option directly. Use headphones. The digits play twice with a pause between entries.'}
 </div>
 <div className="pair"><button className="secondary" disabled={playing} onClick={()=>speak(true)}><Volume2 size={18}/>Test sound</button><button className="primary" onClick={()=>playing?stop():speak()}>{playing?<Pause size={18}/>:<AudioLines size={18}/>}{playing?'Stop':'Play code'}</button></div>
 <div className="center" aria-live="polite">{status}</div>
 {visible&&<div className="code">{pin}</div>}
 <button className="link" onClick={()=>{stop();show(!visible);complete(true)}}>{visible?'Hide code':'Show code instead'}</button>
 <button className="primary full" disabled={!heard||playing} onClick={done}>{practice?'Continue practice':'I’ve set the passcode'}</button>
 </>
}
export default function App(){
 const [v,setView]=useState<View>('home'),[menu,open]=useState(false),[practice,simulate]=useState(false)
 const [account,user]=useState(''),[email,setEmail]=useState(''),[password,setPassword]=useState('')
 const [message,tell]=useState(''),[busy,wait]=useState(false),[notice,note]=useState('')
 const [type,choose]=useState('iPhone'),[name,nickname]=useState(''),[days,duration]=useState(7)
 const [list,devices]=useState<Device[]>([]),[item,select]=useState<Device|null>(null),[pin,setPin]=useState(''),[accepted,accept]=useState(false)
 const [clock,tick]=useState(0), offset=useRef(0), running=useRef(false)
 useEffect(()=>{
   const {data}=db.auth.onAuthStateChange((event,s)=>{
     user(s?.user.email||'')
     if(event==='SIGNED_OUT'){devices([]);setPin('');setView('home');select(null)}
   })
   tick(Date.now())
   const timer=setInterval(()=>tick(Date.now()+offset.current),1000)
   return ()=>{data.subscription.unsubscribe();clearInterval(timer)}
 },[])
 function go(to:View){
   tell('');note('');accept(false);setView(to);open(false)
   if(to!=='audio'&&to!=='reveal')setPin('')
   window.scrollTo({top:0,behavior:'instant'})
 }
 function home(){if(busy)return;simulate(false);select(null);setPassword('');devices([]);go('home')}
 async function run(fn:()=>Promise<void>){
   if(running.current)return
   running.current=true;wait(true);tell('');note('')
   try{await fn()}catch(e){tell(e instanceof Error?e.message:'Please try again.')}finally{running.current=false;wait(false)}
 }
 async function load(){
   const result=await manage('list')
   offset.current=Date.parse(result.now)-Date.now()
   tick(Date.parse(result.now));devices(result.items);go('devices')
 }
 function start(demo=false){
   simulate(demo);nickname('');choose('iPhone');duration(7);select(null);devices([])
   go(demo||account?'device':'signup')
 }
 async function auth(){
   const credentials={email:email.trim(),password}
   if(v==='signup'){
     const {data,error}=await db.auth.signUp(credentials)
     if(error)throw error
     setPassword('')
     if(!data.session){go('login');note('Check your email to confirm your account, then sign in here.');return}
   }else{
     const {error}=await db.auth.signInWithPassword(credentials)
     if(error)throw error
     setPassword('')
   }
   await load()
 }
 async function resume(record:Device){
   select(record)
   const result=await manage('reveal',record.id)
   if(!/^\d{4}$/.test(result.pin))throw Error('Code unavailable. Keep your recovery method active.')
   setPin(result.pin);go(record.unlock?'reveal':'audio')
 }
 async function prepare(){
   const record={device:name.trim()||'My '+type,days,unlock:null,id:'practice'}
   if(practice){select(record);setPin('7264');go('audio');return}
   const {id}=await manage('prepare',undefined,record.device,days)
   try{await resume({...record,id})}catch{await load();tell('Setup saved. Resume from your device below.')}
 }
 async function activate(){
   if(!item||!accepted)return
   if(practice){const now=Date.now()+offset.current;tick(now);devices([{...item,unlock:new Date(now+15000).toISOString()}]);go('devices');return}
   await manage('activate',item.id);go('devices');devices([]);await load()
 }
 const index=phases.indexOf(v)
 const authView=v==='login'||v==='signup'
 return <>
 <header className={v==='home'?'':'plain'}><div className="wrap nav">
 <Brand click={home}/>
 {v==='home'?<>
 <nav className={menu?'expanded':''}><a onClick={()=>open(false)} href="#how">How it works</a><a onClick={()=>open(false)} href="#faq">FAQ</a></nav>
 <div className="actions">
 <button className="sign" onClick={()=>account?run(load):go('login')}>{account?'My devices':'Sign in'}</button>
 <button className="primary small" onClick={()=>start()}>Get started</button>
 <button aria-label="Toggle menu" aria-expanded={menu} className="menu" onClick={()=>open(!menu)}>{menu?<X/>:<Menu/>}</button>
 </div></>:<button className="exit" disabled={busy} onClick={home}>{practice?'Exit demo':'Home'} <X size={17}/></button>}
 </div></header>
 {v==='home'?<main>
 <section className="hero"><div className="wrap">
 <div className="intro">
 <h1>Less scrolling.<br/><em>More living.</em></h1>
 <p>Set limits on your iPhone or iPad and let us hold your Screen Time passcode until the date you choose.</p>
 <div className="ctas"><button className="primary" onClick={()=>start()}>Get started</button><button className="demo" onClick={()=>start(true)}><span><Play fill="currentColor" size={14}/></span>Try a demo</button></div>
 {message&&<p role="alert">{message}</p>}
 </div></div></section>
 <section id="how" className="wrap how">
 <h2>How it works</h2>
 <div className="steps">{steps.map(([Icon,title,desc])=><article key={title}><span className="mark"><Icon size={27} strokeWidth={1.7}/></span><h3>{title}</h3><p>{desc}</p></article>)}</div>
 </section>
 <section className="faq" id="faq"><div className="wrap"><h2>Common questions</h2>
 {faq.map(([q,a])=><details key={q}><summary>{q}<ChevronDown/></summary><p>{a}</p></details>)}</div></section>
 <footer className="wrap"><Brand click={home}/><a href="/audio-credits.txt" target="_blank" rel="noreferrer">Audio credits</a><button onClick={()=>start(true)}>Try a demo</button></footer>
 </main>:<main className="back">
 <section className="card">
 {practice&&<div className="preview"><MonitorSmartphone size={18}/>Practice only · No settings will change</div>}
 {index>=0&&<div className="progress" aria-label={'Step '+(index+1)+' of 4'}>{phases.map((x,i)=><i key={x} className={i<=index?'on':''}/>)}</div>}
 {authView&&<form onSubmit={e=>{e.preventDefault();run(auth)}}>
 <h2>{v==='login'?'Welcome back':'Create your account'}</h2>
 <p>{v==='login'?'Sign in to manage your devices and retrieve available codes.':'Use an email you can access even when your Screen Time limits are on.'}</p>
 {notice&&<div className="well" role="status">{notice}</div>}
 <label>Email address<input autoComplete="email" type="email" required value={email} onChange={e=>setEmail(e.target.value)}/></label>
 <label>Password<input type="password" autoComplete={v==='signup'?'new-password':'current-password'} minLength={v==='signup'?10:1} placeholder={v==='signup'?'At least 10 characters':''} value={password} onChange={e=>setPassword(e.target.value)} required/></label>
 <button className="primary full" disabled={busy}>{busy?'Please wait…':v==='signup'?'Create account':'Sign in'}</button>
 <button type="button" className="link" disabled={busy} onClick={()=>{setPassword('');go(v==='signup'?'login':'signup')}}>{v==='signup'?'Already registered? Sign in':'Create an account'}</button>
 <button type="button" disabled={busy} className="link" onClick={()=>start(true)}>Try without an account</button>
 </form>}
 {v==='device'&&<>
 <h2>Choose your device</h2><p>Use your own device. Follow along on a second screen if you can.</p>
 <div className="pair">{['iPhone','iPad'].map(t=><button key={t} aria-pressed={t===type} onClick={()=>choose(t)}>{t==='iPhone'?<Smartphone/>:<Tablet/>}{t}</button>)}</div>
 <label>Device nickname<input maxLength={48} value={name} placeholder={'My '+type} onChange={e=>nickname(e.target.value)}/></label>
 <label>Hold the code for <strong>{days} {days===1?'day':'days'}</strong><input aria-label="Days" type="range" min="1" max="365" value={days} onChange={e=>duration(+e.target.value)}/></label>
 <div className="pair presets">{[1,7,14,30,90].map(d=><button key={d} aria-pressed={days===d} onClick={()=>duration(d)}>{d}d</button>)}</div>
 <div className="date"><CalendarDays size={19}/>{practice?'Demo timer runs for 15 seconds':'If started now, ends '+(clock?date(clock+days*86400000):'…')}</div>
 <button className="primary full" onClick={()=>go('limits')}>Continue</button>
 {!practice&&<button className="link" onClick={()=>run(load)}>My devices</button>}
 </>}
 {v==='limits'&&<>
 <h2>Set your limits</h2><p>{practice?'Explore the steps without changing your settings.':'Review these options in Settings → Screen Time. Keep essentials accessible and check your limits before continuing.'}</p>
 {guide.map(([q,a],i)=><details key={q} open={i===0}><summary>{q}<ChevronDown/></summary><p>{a}</p></details>)}
 <label className="agree"><input type="checkbox" checked={accepted} onChange={e=>accept(e.target.checked)}/>{practice?'I understand this is a simulation.':'I manage this device, have checked my limits and will keep Apple Account recovery enabled.'}</label>
 <button className="primary full" disabled={!accepted||busy} onClick={()=>run(prepare)}>{busy?'Saving…':'Prepare passcode'}</button>
 <button className="link" disabled={busy} onClick={()=>go('device')}>Back</button>
 </>}
 {v==='audio'&&<><h2>Voice setup</h2><p>{item?.device} · {item?.days} {item?.days===1?'day':'days'}</p><PasscodePlayer pin={pin} practice={practice} done={()=>go('confirm')}/></>}
 {v==='confirm'&&item&&<>
 <h2>Start your timer?</h2><p>{item.device} · {practice?'15-second demo':item.days+' day commitment'}</p>
 <div className="well"><ShieldCheck/><strong>Keep access to your device</strong>{practice?'You can skip to the end of the demo at any time.':'Once started, TimelyScreen will hide this code until the timer ends. Keep Apple recovery enabled in case of an emergency. This does not lock your device.'}</div>
 <label className="agree"><input type="checkbox" checked={accepted} onChange={e=>accept(e.target.checked)}/>{practice?'I’m ready to try the timer.':'I entered the code twice, tested my limits and kept Apple Account recovery enabled.'}</label>
 <button className="primary full" disabled={busy||!accepted} onClick={()=>run(activate)}>Start timer</button>
 <button className="link" disabled={busy} onClick={()=>practice?(setPin('7264'),go('audio')):run(()=>resume(item))}>Return to voice setup</button>
 </>}
 {v==='devices'&&<>
 <h2>My devices</h2><p>{practice?'This timer runs only in the demo.':account}</p>
 {!list.length&&!busy&&!message&&<div className="well"><Smartphone/>Add a device to start your first commitment.</div>}
 {list.map(record=>{
 const left=record.unlock?Date.parse(record.unlock)-clock:0
 return <div className="well" key={record.id}>
 <strong>{record.device}</strong>
 {!record.unlock?'Setup in progress':left>0?<><span className="date"><LockKeyhole size={18}/>Code available in</span><b className="timer">{remaining(left)}</b> {date(Date.parse(record.unlock))}</>:<span className="date"><Check size={18}/>Your code is available</span>}
 {left<=0&&<button className="primary full" disabled={busy} onClick={()=>practice?(select(record),setPin('7264'),go('reveal')):run(()=>resume(record))}>{record.unlock?'Reveal code':'Resume setup'}</button>}
 {practice&&left>0&&<button className="secondary" onClick={()=>devices([{...record,unlock:new Date(clock).toISOString()}])}>Skip to end</button>}
 {!practice&&left<=0&&<button className="link" disabled={busy} onClick={()=>{if(confirm('This permanently deletes the saved code. Only continue if this device no longer uses it.'))run(async()=>{await manage('remove',record.id);await load()})}}>Remove saved setup</button>}
 </div>})}
 {!practice&&<>
 <button className="primary full" disabled={busy||list.length>=6} onClick={()=>start()}>Add a device</button>
 <button className="link" disabled={busy} onClick={()=>run(load)}>Refresh devices</button>
 <button className="link" disabled={busy} onClick={()=>run(async()=>{const {error}=await db.auth.signOut({scope:'local'});if(error)throw error;home()})}>Sign out</button>
 </>}
 </>}
 {v==='reveal'&&<>
 <h2>{practice?'Demo complete':'Your Screen Time code'}</h2><p>{item?.device}</p>
 <div className="code">{pin}</div>
 <p>{practice?'This sample code is for practice only. No limits were applied.':'Use this code in Settings → Screen Time → Passcode & Management → Change Screen Time Passcode. Change or turn off the code before removing this setup.'}</p>
 <button className="primary full" onClick={()=>practice?home():go('devices')}>{practice?'Finish demo':'Hide and return to devices'}</button>
 </>}
 {message&&<p role="alert">{message}</p>}
 {!practice&&!authView&&<a className="support" href="https://support.apple.com/en-ca/102677" target="_blank" rel="noreferrer"><CircleHelp size={16}/>Apple passcode recovery</a>}
 </section></main>}
 </>
}

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { seed } from './seed';
import { execute, reconcile, type Action, type Input } from './engine';
import { users, type State, type User } from './model';
interface Store { state: State; user: User | null; ready: boolean; login: (email:string,password:string)=>boolean; switchRole:(role:string)=>void; logout:()=>void; act:(action:Action,data:Input)=>boolean; reset:()=>void }
const Context=createContext<Store|null>(null);
const KEY='caretrack-v1';
export function CareProvider({children}:{children:ReactNode}) {
  const [state,setState]=useState<State>(()=>seed()); const [user,setUser]=useState<User|null>(null);const [ready,setReady]=useState(false);const ref=useRef(state);
  const persist=(s:State)=>{ref.current=s;setState(s);localStorage.setItem(KEY,JSON.stringify(s));};
  useEffect(()=>{try{const saved=localStorage.getItem(KEY);if(saved){const value=JSON.parse(saved) as State;if(value.version===1&&Array.isArray(value.patients)&&value.beds.length===74){const next=reconcile(value);ref.current=next;setState(next);}}if(!saved)persist(reconcile(seed()));const id=localStorage.getItem('caretrack-session');setUser(users.find(u=>u.id===id)??null);}catch{localStorage.removeItem(KEY);}setReady(true);const timer=setInterval(()=>persist(reconcile(structuredClone(ref.current))),30000);const sync=(e:StorageEvent)=>{if(e.key===KEY&&e.newValue){try{const next=reconcile(JSON.parse(e.newValue) as State);ref.current=next;setState(next);}catch{/* Ignore malformed external storage. */}}};window.addEventListener('storage',sync);return()=>{clearInterval(timer);window.removeEventListener('storage',sync);};},[]);
  function select(u:User){setUser(u);localStorage.setItem('caretrack-session',u.id);}
  const value:Store={state,user,ready,login:(email,password)=>{const u=users.find(u=>u.email===email.trim().toLowerCase());if(!u||password!=='Demo123!')return false;select(u);return true;},switchRole:(role)=>{const u=users.find(u=>u.role===role);if(u)select(u);},logout:()=>{setUser(null);localStorage.removeItem('caretrack-session');},act:(action,data)=>{if(!user){toast.error('Please sign in.');return false;}try{const next=execute(ref.current,user,action,data);persist(next);if(action!=='read')toast.success(next.activities[0]?.description??'Records updated.');return true;}catch(e){toast.error(e instanceof Error?e.message:'Unable to update records.');return false;}},reset:()=>{if(user?.role!=='admin'){toast.error('Only an administrator can reset demo data.');return;}persist(reconcile(seed()));toast.success('Original fictional dataset restored.');}};
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useCare(){const ctx=useContext(Context);if(!ctx)throw new Error('CareProvider is required.');return ctx;}

import { type State, type Patient, facilityDay, shiftDay, users } from './model';
export function seed(now = new Date()): State {
  const day = facilityDay(now), stamp = now.toISOString();
  const state: State = { version: 1, patients: [], beds: [], temperatures: [], consultations: [], approvals: [], outcomes: [], notifications: [], activities: [] };
  const first = ['Aarav','Priya','Arjun','Meera','Rohan','Ananya','Vikram','Kavya','Aditya','Ishita','Rahul','Neha','Sanjay','Diya','Kiran','Sofia','Dev','Aisha','Nikhil','Tara'];
  const last = ['Sharma','Patel','Singh','Reddy','Gupta','Joshi','Mehta','Das','Kapoor','Rao','Nair','Shah','Verma'];
  const pending = [1, ...Array.from({length:23},(_,i)=>i+7)];
  const ready = [2, ...Array.from({length:29},(_,i)=>i+30)];
  const completed = [5,6,...Array.from({length:13},(_,i)=>i+59)];
  const eligibles = [3,72,73], approved = [4,74];
  for(let n=1;n<=74;n++) { const ward = String.fromCharCode(65+Math.floor((n-1)/20)); state.beds.push({id:`B-${String(n).padStart(3,'0')}`, bedNumber:n, ward, roomNumber:`${ward}-${String(Math.floor(((n-1)%20)/2)+1).padStart(2,'0')}`}); }
  for(let n=1;n<=94;n++) {
    const id = `PT-${String(n).padStart(4,'0')}`, historical = n>74, isRecovered = n<=90;
    const p: Patient = {id,fullName:`${first[(n-1)%first.length]} ${last[(n-1)%last.length]}`,age:22+(n*7)%59,gender:n%2?'Male':'Female',admissionDate:shiftDay(day,historical?-18-(n%4):-8-(n%5)),bedId: historical?'':`B-${String(n).padStart(3,'0')}`,status:historical?(isRecovered?'RECOVERED':'DECEASED'):approved.includes(n)?'DISCHARGE_APPROVED':'ACTIVE',contactNumber:'',emergencyContact:'',admissionNotes:'Admitted for prolonged fever monitoring.',createdBy:'admin-1',createdAt:stamp,updatedAt:stamp};
    if(historical) { const outcomeDate = `${shiftDay(day,-1-(n%7))}T07:00:00Z`; p.outcomeDate=outcomeDate; if(isRecovered)p.dischargeDate=outcomeDate; state.outcomes.push({id:`O-${n}`,patientId:id,outcomeType:isRecovered?'RECOVERED':'DECEASED',confirmedBy:isRecovered?'admin-1':'doctor-1',confirmedAt:outcomeDate,clinicalNotes:isRecovered?'Completed treatment and discharged.':'Confirmed clinical outcome.',administrativeClosureAt:outcomeDate,closedBy:'admin-1'}); }
    state.patients.push(p);
    for(let offset=7;offset>=0;offset--) {
      if(historical || (offset===0 && pending.includes(n)) || (n===6 && offset===2)) continue;
      const temperature = offset===0 ? (eligibles.includes(n)||approved.includes(n) ? 36.9 : n===5 || n%6===0 ? 38.4+(n%3)/10 : 36.7+(n%8)/10) : (eligibles.includes(n)||approved.includes(n)) ? 36.7+(offset%4)/10 : offset===1 ? 38.2 : 36.8+(n%6)/10;
      const date=shiftDay(day,-offset);
      state.temperatures.push({id:`T-${n}-${offset}`,patientId:id,temperature,unit:'C',measurementDate:date,measuredAt:offset===0?stamp:`${date}T04:00:00Z`,recordedBy:'nurse-1',observations:temperature>=38?'Persistent fever; monitor closely.':'Resting comfortably. No new concerns.',isCorrected:false,correctionHistory:[]});
      if(offset>0 || completed.includes(n)||eligibles.includes(n)||approved.includes(n)) state.consultations.push({id:`C-${n}-${offset}`,patientId:id,doctorId:'doctor-1',consultationDate:date,consultationTime:offset===0?stamp:`${date}T06:00:00Z`,observations:'Patient reviewed. Continue daily monitoring.',assessment:'Stable, responding to supportive treatment.',treatmentInstructions:'Maintain hydration and monitor temperature daily.',medicationNotes:'Continue prescribed supportive care.',additionalRemarks:'',emergencyOverride:false,overrideReason:'',supplementaryNotes:[]});
    }
    if(approved.includes(n)) state.approvals.push({id:`A-${n}`,patientId:id,approvedBy:'doctor-1',approvedAt:new Date(now.getTime()-(n===4?3:27)*3600000).toISOString(),status:'APPROVED'});
  }
  state.notifications.push({id:'N-capacity',recipientRole:'admin',patientId:'',title:'Facility at full capacity',message:'All 74 beds are occupied. Complete a discharge to admit another patient.',severity:'warning',createdAt:stamp,isRead:false,targetRoute:'/admin/beds',eventKey:'capacity'}, {id:'N-mortality',recipientRole:'admin',patientId:'',title:'Mortality benchmark exceeded',message:'Mortality is 20% across 20 completed outcomes; the expected benchmark is 15%.',severity:'warning',createdAt:stamp,isRead:false,targetRoute:'/admin/analytics',eventKey:'mortality'});
  for(const n of approved) state.notifications.push({id:`N-${n}`,recipientRole:'admin',patientId:`PT-${String(n).padStart(4,'0')}`,title:'Discharge ready for completion',message:'Doctor approval received. Review and complete administrative discharge.',severity:'info',createdAt:stamp,isRead:false,targetRoute:'/admin/discharges',eventKey:`approval-${n}`});
  state.activities.push({id:'L-seed',userId:'admin-1',userName:users[2]?.name ?? 'Alex Morgan',userRole:'admin',patientId:'',action:'Demo initialized',description:'Fictional facility initialized with 74 occupied beds and 20 historical outcomes.',timestamp:stamp,previousValue:'',newValue:'',reason:''});
  return state;
}

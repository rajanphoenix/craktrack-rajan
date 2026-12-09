export type Role = 'nurse' | 'doctor' | 'admin';
export type Status = 'ACTIVE' | 'DISCHARGE_APPROVED' | 'RECOVERED' | 'DECEASED_PENDING_CLOSURE' | 'DECEASED';
export interface User { id: string; name: string; email: string; role: Role }
export const users: User[] = [
  { id: 'nurse-1', name: 'Sarah Wilson', email: 'nurse@caretrack.demo', role: 'nurse' },
  { id: 'doctor-1', name: 'Dr. James Carter', email: 'doctor@caretrack.demo', role: 'doctor' },
  { id: 'admin-1', name: 'Alex Morgan', email: 'admin@caretrack.demo', role: 'admin' },
];
export const settings = { facilityCapacity: 74, feverThreshold: 38, expectedMortalityRate: 15, expectedRecoveryRate: 85, requiredFeverFreeDays: 3, timezone: 'Asia/Kolkata' };
export interface Patient { id: string; fullName: string; age: number; gender: string; admissionDate: string; bedId: string; status: Status; contactNumber: string; emergencyContact: string; admissionNotes: string; createdBy: string; createdAt: string; updatedAt: string; dischargeDate?: string; outcomeDate?: string }
export interface Bed { id: string; bedNumber: number; ward: string; roomNumber: string }
export interface Correction { temperature: number; observations: string; reason: string; correctedAt: string; correctedBy: string }
export interface TemperatureRecord { id: string; patientId: string; temperature: number; unit: 'C'; measurementDate: string; measuredAt: string; recordedBy: string; observations: string; isCorrected: boolean; correctionHistory: Correction[] }
export interface Consultation { id: string; patientId: string; doctorId: string; consultationDate: string; consultationTime: string; observations: string; assessment: string; treatmentInstructions: string; medicationNotes: string; additionalRemarks: string; emergencyOverride: boolean; overrideReason: string; supplementaryNotes: string[] }
export interface Approval { id: string; patientId: string; approvedBy: string; approvedAt: string; status: 'APPROVED' | 'REVOKED' | 'COMPLETED'; revokedAt?: string; revocationReason?: string; completedBy?: string; completedAt?: string }
export interface Outcome { id: string; patientId: string; outcomeType: 'RECOVERED' | 'DECEASED'; confirmedBy: string; confirmedAt: string; clinicalNotes: string; administrativeClosureAt?: string; closedBy?: string }
export interface Notification { id: string; recipientRole: Role; patientId: string; title: string; message: string; severity: 'info' | 'warning' | 'success'; createdAt: string; isRead: boolean; targetRoute: string; eventKey: string }
export interface ActivityLog { id: string; userId: string; userName: string; userRole: Role; patientId: string; action: string; description: string; timestamp: string; previousValue: string; newValue: string; reason: string }
export interface State { version: 1; patients: Patient[]; beds: Bed[]; temperatures: TemperatureRecord[]; consultations: Consultation[]; approvals: Approval[]; outcomes: Outcome[]; notifications: Notification[]; activities: ActivityLog[] }
export function facilityDay(now = new Date()): string { return new Intl.DateTimeFormat('en-CA', { timeZone: settings.timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now); }
export function shiftDay(day: string, amount: number): string { const date = new Date(`${day}T12:00:00Z`); date.setUTCDate(date.getUTCDate() + amount); return date.toISOString().slice(0, 10); }
export function formatTime(value: string): string { return new Intl.DateTimeFormat('en-IN', { timeZone: settings.timezone, hour: 'numeric', minute: '2-digit' }).format(new Date(value)); }
export function formatDate(value: string): string { return new Intl.DateTimeFormat('en-IN', { timeZone: settings.timezone, day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(value.length === 10 ? `${value}T12:00Z` : value)); }
export const clinical = (p: Patient) => p.status === 'ACTIVE' || p.status === 'DISCHARGE_APPROVED';
export const occupies = (p: Patient) => clinical(p) || p.status === 'DECEASED_PENDING_CLOSURE';
export const todayTemperature = (s: State, id: string, day = facilityDay()) => s.temperatures.find(t => t.patientId === id && t.measurementDate === day);
export const todayConsultation = (s: State, id: string, day = facilityDay()) => s.consultations.find(t => t.patientId === id && t.consultationDate === day);
export function feverFreeDays(s: State, p: Patient, day = facilityDay()): number {
  if (todayTemperature(s, p.id, day)?.temperature !== undefined && Number(todayTemperature(s, p.id, day)?.temperature) >= settings.feverThreshold) return 0;
  let count = 0;
  for (let cursor = shiftDay(day, -1); cursor >= p.admissionDate; cursor = shiftDay(cursor, -1)) {
    const readings = s.temperatures.filter(t => t.patientId === p.id && t.measurementDate === cursor);
    if (!readings.length || readings.some(t => t.temperature >= settings.feverThreshold)) break;
    count++;
  }
  return count;
}
export const eligible = (s: State, p: Patient, day = facilityDay()) => clinical(p) && feverFreeDays(s, p, day) >= settings.requiredFeverFreeDays;
export function metrics(s: State, day = facilityDay()) {
  const active = s.patients.filter(clinical), occupied = s.patients.filter(occupies).length;
  const recovered = s.outcomes.filter(o => o.outcomeType === 'RECOVERED').length, deceased = s.outcomes.filter(o => o.outcomeType === 'DECEASED').length;
  const completed = recovered + deceased;
  const measured = active.filter(p => todayTemperature(s, p.id, day)).length, consulted = active.filter(p => todayConsultation(s, p.id, day)).length;
  const stays = s.patients.filter(p => p.status === 'RECOVERED' && p.dischargeDate).map(p => (new Date(p.dischargeDate ?? '').getTime() - new Date(`${p.admissionDate}T00:00Z`).getTime()) / 86400000);
  return { admissions: s.patients.length, active: active.length, occupied, available: s.beds.length - occupied, recovered, deceased, completed, mortality: completed ? deceased / completed * 100 : null, recovery: completed ? recovered / completed * 100 : null, measured, pending: active.length - measured, consulted, ready: active.filter(p => todayTemperature(s,p.id,day) && !todayConsultation(s,p.id,day)).length, fever: active.filter(p => Number(todayTemperature(s,p.id,day)?.temperature) >= settings.feverThreshold).length, eligible: active.filter(p => eligible(s,p,day)).length, approved: active.filter(p => p.status === 'DISCHARGE_APPROVED').length, closure: s.patients.filter(p => p.status === 'DECEASED_PENDING_CLOSURE').length, measurementRate: active.length ? measured / active.length * 100 : 0, consultationRate: active.length ? consulted / active.length * 100 : 0, occupancyRate: occupied / s.beds.length * 100, averageStay: stays.length ? stays.reduce((a,b) => a+b,0) / stays.length : null };
}
export function dailyHistory(s: State, day = facilityDay()) {
  return Array.from({length: 7}, (_, i) => { const date = shiftDay(day, i-6); const cohort = s.patients.filter(p => p.admissionDate <= date && (!p.outcomeDate || facilityDay(new Date(p.outcomeDate)) >= date)); const measured = cohort.filter(p => todayTemperature(s,p.id,date)).length, consulted = cohort.filter(p => todayConsultation(s,p.id,date)).length; return { date: date.slice(5), temperature: cohort.length ? Math.round(measured/cohort.length*100) : 0, consultation: cohort.length ? Math.round(consulted/cohort.length*100) : 0, admissions: s.patients.filter(p=>p.admissionDate===date).length, discharges: s.patients.filter(p=>p.dischargeDate && facilityDay(new Date(p.dischargeDate))===date).length }; });
}

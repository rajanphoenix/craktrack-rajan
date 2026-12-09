import { createFileRoute } from '@tanstack/react-router';
import { CareApp } from '@/features/caretrack/app';

export const Route = createFileRoute('/$')({
  head: ({ params }) => {
    const path = params._splat ?? '';
    const sections: Record<string, string> = { login:'Demo Sign In', dashboard:'Dashboard', patients:'Patient Records', consultations:'Consultations', 'discharge-eligible':'Discharge Eligibility', analytics:'Treatment Analytics', admissions:'Patient Admissions', beds:'Bed Management', discharges:'Discharge Management', activity:'Activity & Audit Log', notifications:'Notifications', profile:'My Profile' };
    const parts = path.split('/');
    const section = sections[parts[1] ?? parts[0] ?? ''] ?? 'Page Not Found';
    const label = parts[2] ? `${section} · ${parts[2]}` : `${parts[0] === 'admin' ? 'Administration' : parts[0] === 'doctor' ? 'Doctor' : parts[0] === 'nurse' ? 'Nurse' : ''} ${section}`.trim();
    const title = `${label} | CareTrack`;
    const description = `CareTrack ${label.toLowerCase()}: shared fictional patient records, coordinated monitoring and validated care workflows.`;
    return { meta: [{ title }, { name:'description', content:description }, { property:'og:title', content:title }, { property:'og:description', content:description }, { property:'og:type', content:'website' }, { name:'twitter:card', content:'summary_large_image' }] };
  },
  component: CareApp,
});
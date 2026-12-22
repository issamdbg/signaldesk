'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { User, ShieldCheck, ArrowRight, Radio } from 'lucide-react';

const personas = [
  {
    role: 'COMMANDER',
    name: 'Sarah Connor',
    email: 'sarah.connor@acmecloud.dev',
    desc: 'Incident commander with authority to declare incidents, assign responders, and transition states.'
  },
  {
    role: 'RESPONDER',
    name: 'Dave Hansen',
    email: 'dave.hansen@acmecloud.dev',
    desc: 'Senior infrastructure engineer authoring internal diagnosis notes and core dump investigations.'
  },
  {
    role: 'COMMUNICATIONS_MANAGER',
    name: 'Maya Lin',
    email: 'maya.lin@acmecloud.dev',
    desc: 'Communications specialist drafting and publishing public updates to customer status page.'
  },
  {
    role: 'READER',
    name: 'Alex Reed',
    email: 'alex.reed@acmecloud.dev',
    desc: 'Internal team member with read-only view of incident command rooms and response metrics.'
  },
  {
    role: 'ORG_OWNER',
    name: 'Hank Scorpio',
    email: 'hank.scorpio@globex.dev',
    desc: 'Organization owner for secondary tenant (Globex Logistics), verifying multi-tenant isolation.'
  }
];

export default function LoginPage() {
  const router = useRouter();
  const [selectedEmail, setSelectedEmail] = useState('sarah.connor@acmecloud.dev');
  const [loggingIn, setLoggingIn] = useState(false);

  const handleSwitchPersona = async (email: string) => {
    setSelectedEmail(email);
    setLoggingIn(true);

    try {
      const res = await fetch('http://localhost:4007/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: 'SignaldeskPass123!' })
      });

      if (res.ok) {
        const session = await res.json();
        localStorage.setItem('signaldesk_token', session.token);
      }
    } catch {}
    setLoggingIn(false);
    router.push('/app/overview');
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-16 space-y-8">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-extrabold text-slate-900">SignalDesk Persona Switcher</h1>
        <p className="text-sm text-slate-500">
          Switch roles instantly to inspect commander, responder, communications, and tenant views.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        {personas.map((p) => {
          const isSelected = selectedEmail === p.email;
          return (
            <div
              key={p.email}
              onClick={() => handleSwitchPersona(p.email)}
              className={`p-4 rounded-xl border transition cursor-pointer flex items-center justify-between gap-4 ${
                isSelected
                  ? 'border-red-600 bg-red-50/40'
                  : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/50'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-900 text-sm">{p.name}</span>
                  <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                    {p.role}
                  </span>
                </div>
                <p className="text-xs text-slate-500">{p.desc}</p>
                <code className="text-[11px] text-red-700 font-mono">{p.email}</code>
              </div>

              <div className="shrink-0">
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 hover:text-red-800">
                  <span>Sign In</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}


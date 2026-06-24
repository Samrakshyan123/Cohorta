'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useToast } from '@/components/ToastContext';
import { useRouter } from 'next/navigation';

const PLANS = [
  {
    key: 'free',
    label: 'Free',
    price: 0,
    period: null,
    desc: 'Everything you need to get started.',
    features: [
      { text: 'AI-powered match recommendations', included: true },
      { text: 'Up to 3 study groups', included: true },
      { text: 'Basic availability matching', included: true },
      { text: 'Group chat & shared notes', included: true },
      { text: 'Live room capacity: 10 people', included: true },
      { text: 'Direct messaging', included: true },
      { text: 'Advanced 6-signal matching', included: false },
      { text: 'Unlimited study groups', included: false },
      { text: 'Premium-only rooms (up to 50)', included: false },
      { text: 'Analytics & streak tracking', included: false },
      { text: 'Priority support', included: false },
    ],
    cta: 'Current Plan',
    ctaDisabled: true,
  },
  {
    key: 'pro',
    label: 'Pro',
    price: 7,
    period: '/mo',
    desc: 'For serious students who want every edge.',
    featured: true,
    features: [
      { text: 'Everything in Free', included: true },
      { text: 'Advanced 6-signal matching + explanations', included: true },
      { text: 'Unlimited study groups', included: true },
      { text: 'Premium-only rooms (up to 50 people)', included: true },
      { text: 'Direct messaging with all users', included: true },
      { text: 'Pomodoro focus timer in rooms', included: true },
      { text: 'Streak & session analytics dashboard', included: true },
      { text: 'Export notes as PDF', included: true },
      { text: 'Priority match queue', included: true },
      { text: 'Priority support', included: true },
      { text: 'Team features', included: false },
    ],
    cta: 'Upgrade to Pro',
  },
  {
    key: 'team',
    label: 'Team',
    price: 29,
    period: '/mo per group',
    desc: 'For study orgs, tutoring centers, and TAs.',
    features: [
      { text: 'Everything in Pro', included: true },
      { text: 'Up to 50 members per team', included: true },
      { text: 'Admin dashboard & member management', included: true },
      { text: 'Scheduled recurring sessions', included: true },
      { text: 'Attendance & engagement reports', included: true },
      { text: 'Custom room branding', included: true },
      { text: 'Canvas / LMS integration (coming soon)', included: true },
      { text: 'Dedicated success manager', included: true },
      { text: 'API access', included: true },
      { text: 'SSO / institution login', included: true },
      { text: 'SLA & uptime guarantee', included: true },
    ],
    cta: 'Upgrade to Team',
  },
];

function CheckIcon(){
  return(
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="check">
      <path d="M20 6L9 17l-5-5"/>
    </svg>
  );
}
function CrossIcon(){
  return(
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="cross">
      <path d="M18 6L6 18M6 6l12 12"/>
    </svg>
  );
}

const BUSINESS_WINS = [
  { icon:'🎯', title:'Match Quality Gate', desc:'Free users see top-3 matches only. Pro unlocks all ranked results with the full 6-signal breakdown — the real "why" behind every score.' },
  { icon:'🏠', title:'Premium Live Rooms', desc:'Pro users can create private rooms with up to 50 participants. Free rooms cap at 10. High-value for study orgs and TAs running office hours.' },
  { icon:'📊', title:'Analytics & Streaks', desc:'Streak counters and session history are visible on Pro profiles — social proof that drives retention and upsells free users who see the empty state.' },
  { icon:'👥', title:'Team Plan for Institutions', desc:"$29/group/month tiers perfectly for universities, tutoring centers, and on-campus orgs. High LTV, low churn, and a natural B2B sales motion." },
  { icon:'💬', title:'DM Nudges', desc:'Free users can read DMs but premium users get priority in match recommendations — creating an organic "reply more if you upgrade" loop.' },
  { icon:'📤', title:'PDF Export', desc:'Notes export is a zero-marginal-cost Pro feature that study-heavy users actually pay for and talk about.' },
];

export default function PremiumPage(){
  const router=useRouter();
  const toast=useToast();
  const [user,setUser]=useState(null);
  const [upgrading,setUpgrading]=useState(null);
  const [annual,setAnnual]=useState(false);

  useEffect(()=>{
    api.get('/api/auth/me').then(({user})=>setUser(user));
  },[]);

  async function upgrade(plan){
    setUpgrading(plan);
    try{
      await api.post('/api/premium',{plan});
      toast(`Welcome to Cohorta ${plan==='pro'?'Pro':'Team'}! 🎉`,'var(--cyan)');
      router.push('/dashboard');
      router.refresh();
    }catch(err){
      toast(err.message,'var(--pink)');
    }finally{
      setUpgrading(null);
    }
  }

  const discount=annual?0.8:1;

  return(
    <>
      {/* Hero */}
      <div className="premium-hero">
        <div className="premium-crown">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="white">
            <path d="M2 20h20L18 8l-5 6-3-8-3 8-5-6-2 12z"/>
          </svg>
        </div>
        {user?.isPremium?(
          <div className="pro-badge">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M2 20h20L18 8l-5 6-3-8-3 8-5-6-2 12z"/></svg>
            {user.premiumPlan==='team'?'Team Member':'Pro Member'}
          </div>
        ):(
          <div className="pro-badge">✦ Go Premium</div>
        )}
        <h1 style={{marginBottom:'.7rem'}}>
          {user?.isPremium?`You're on Cohorta ${user.premiumPlan==='team'?'Team':'Pro'}`:'Study smarter with Cohorta Pro'}
        </h1>
        <p style={{color:'var(--text-1)',maxWidth:480,margin:'0 auto 1.5rem',fontSize:'.95rem',lineHeight:1.6}}>
          {user?.isPremium
            ?'All premium features are active on your account. Thanks for supporting Cohorta!'
            :'Unlock the full matching engine, unlimited groups, premium live rooms, and analytics that actually help you improve.'}
        </p>

        {/* Annual toggle */}
        <div style={{display:'flex',alignItems:'center',gap:'.7rem',justifyContent:'center',marginBottom:'2rem'}}>
          <span style={{fontSize:'.85rem',color:annual?'var(--text-2)':'var(--text-0)'}}>Monthly</span>
          <button type="button" onClick={()=>setAnnual(a=>!a)}
            style={{width:44,height:24,borderRadius:99,background:annual?'var(--accent)':'var(--surface)',border:'1px solid var(--line)',position:'relative',transition:'background .25s',cursor:'pointer'}}>
            <div style={{position:'absolute',top:3,left:annual?22:3,width:16,height:16,borderRadius:'50%',background:'white',transition:'left .25s'}}/>
          </button>
          <span style={{fontSize:'.85rem',color:annual?'var(--text-0)':'var(--text-2)'}}>
            Annual <span style={{background:'rgba(62,230,196,.15)',color:'var(--cyan)',fontSize:'.72rem',padding:'.18rem .5rem',borderRadius:99,border:'1px solid rgba(62,230,196,.3)'}}>Save 20%</span>
          </span>
        </div>
      </div>

      {/* Pricing cards */}
      <div className="pricing-grid">
        {PLANS.map(plan=>{
          const price=plan.price>0?Math.round(plan.price*discount):0;
          const isCurrentPlan=user?.isPremium&&user.premiumPlan===plan.key||(!user?.isPremium&&plan.key==='free');
          return(
            <div key={plan.key} className={`pricing-card${plan.featured?' featured':''}`}>
              <div className="pricing-plan">{plan.label}</div>
              <div className="pricing-price">
                {price===0?'Free':`$${price}`}
                {plan.period&&<span>{annual&&plan.price>0?'/mo, billed annually':plan.period}</span>}
              </div>
              <div className="pricing-desc">{plan.desc}</div>
              <div className="pricing-features">
                {plan.features.map((f,i)=>(
                  <div key={i} className={`pricing-feature${f.included?'':' dim'}`}>
                    {f.included?<CheckIcon/>:<CrossIcon/>}
                    {f.text}
                  </div>
                ))}
              </div>
              {isCurrentPlan?(
                <button className="btn btn-ghost btn-block" disabled>Current Plan ✓</button>
              ):(
                <button
                  className={`btn btn-block${plan.featured?' btn-primary':' btn-ghost'}`}
                  onClick={()=>plan.key!=='free'&&upgrade(plan.key)}
                  disabled={!!upgrading||plan.key==='free'}
                >
                  {upgrading===plan.key?'Activating…':plan.cta}
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Business intelligence section */}
      <div style={{marginTop:'4rem',paddingTop:'3rem',borderTop:'1px solid var(--line)'}}>
        <div style={{textAlign:'center',marginBottom:'2rem'}}>
          <span className="eyebrow">Monetisation Strategy</span>
          <h2>Where Cohorta grows revenue</h2>
          <p style={{color:'var(--text-1)',fontSize:'.88rem',marginTop:'.5rem'}}>Six premium hooks embedded throughout the product — each one free-to-try, high-value to keep.</p>
        </div>
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(260px,1fr))',gap:'1rem'}}>
          {BUSINESS_WINS.map(w=>(
            <div key={w.title} style={{background:'var(--surface)',border:'1px solid var(--line)',borderRadius:16,padding:'1.2rem',transition:'all .3s'}}>
              <div style={{fontSize:'1.5rem',marginBottom:'.6rem'}}>{w.icon}</div>
              <h3 style={{fontSize:'.95rem',marginBottom:'.4rem'}}>{w.title}</h3>
              <p style={{fontSize:'.8rem',color:'var(--text-1)',lineHeight:1.6}}>{w.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* FAQ */}
      <div style={{marginTop:'3.5rem',paddingTop:'2.5rem',borderTop:'1px solid var(--line)',maxWidth:600,margin:'3.5rem auto 0'}}>
        <h2 style={{textAlign:'center',marginBottom:'1.5rem'}}>Common questions</h2>
        {[
          {q:'Is this a real payment?',a:"No — this is a dev demo. The upgrade button instantly activates Pro features on your account so you can explore everything without a credit card."},
          {q:"Can I cancel anytime?",a:"Yes. In Settings you can downgrade back to Free at any time. Your data and groups stay intact."},
          {q:'What happens to my groups if I downgrade?',a:"Existing groups are preserved. You just can't create more than 3 new ones on the Free plan."},
          {q:'Does Team work for professors?',a:"Absolutely. The Team plan is designed for TAs, tutoring centers, study orgs, and professors running structured peer-learning — anyone who needs admin tools and reporting."},
        ].map(({q,a})=>(
          <div key={q} style={{marginBottom:'1.2rem',padding:'1.1rem',background:'var(--surface)',border:'1px solid var(--line)',borderRadius:14}}>
            <div style={{fontWeight:600,fontSize:'.9rem',marginBottom:'.4rem'}}>{q}</div>
            <div style={{fontSize:'.83rem',color:'var(--text-1)',lineHeight:1.6}}>{a}</div>
          </div>
        ))}
      </div>

      {!user?.isPremium&&(
        <div style={{textAlign:'center',marginTop:'3rem',padding:'2rem',background:'linear-gradient(135deg,rgba(var(--accent-rgb),.1),rgba(var(--accent-2-rgb),.07))',border:'1px solid rgba(var(--accent-rgb),.25)',borderRadius:20}}>
          <h2 style={{marginBottom:'.6rem'}}>Ready to unlock everything?</h2>
          <p style={{color:'var(--text-1)',marginBottom:'1.2rem',fontSize:'.9rem'}}>Join thousands of students already studying smarter.</p>
          <button className="btn btn-primary" onClick={()=>upgrade('pro')}>
            {upgrading==='pro'?'Activating…':'Start Pro — $7/mo'}
          </button>
        </div>
      )}
    </>
  );
}

function var_or(v){return v;}

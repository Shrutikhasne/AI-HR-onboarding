import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';

interface Employee {
  name: string;
  role: string;
  department: string;
  startDate: string;
  progress: number;
  status: string;
  initials: string;
  color: string;
}

@Component({
  selector: 'app-root',
  template: `
    <div class="shell">
      <aside class="sidebar">
        <div class="brand"><span class="brand-mark">H</span><span>PeopleOS</span></div>
        <nav>
          <button class="nav-item active"><span class="nav-icon">⌂</span>Overview</button>
          <button class="nav-item"><span class="nav-icon">♙</span>Employees</button>
          <button class="nav-item"><span class="nav-icon">✓</span>Onboarding</button>
          <button class="nav-item"><span class="nav-icon">◇</span>Tasks</button>
          <button class="nav-item"><span class="nav-icon">▦</span>Reports</button>
        </nav>
        <div class="sidebar-bottom">
          <button class="nav-item"><span class="nav-icon">⚙</span>Settings</button>
          <div class="profile"><div class="avatar">SK</div><div><strong>Sarah Kim</strong><small>HR Administrator</small></div></div>
        </div>
      </aside>

      <main>
        <header>
          <div><p class="eyebrow">MONDAY, DECEMBER 19</p><h1>Good morning, Sarah</h1></div>
          <div class="header-actions"><button class="icon-button">⌕</button><button class="icon-button notification">♢</button><button class="primary">+ Add employee</button></div>
        </header>

        <section class="metrics">
          <article class="metric"><div class="metric-icon purple">♙</div><div><p>Total employees</p><strong>248</strong><small class="up">↑ 12 this month</small></div></article>
          <article class="metric"><div class="metric-icon blue">✓</div><div><p>Onboarding</p><strong>18</strong><small>6 start this week</small></div></article>
          <article class="metric"><div class="metric-icon amber">◇</div><div><p>Pending tasks</p><strong>42</strong><small class="warn">14 require attention</small></div></article>
          <article class="metric"><div class="metric-icon green">↗</div><div><p>Retention rate</p><strong>94.8%</strong><small class="up">↑ 2.4% this quarter</small></div></article>
        </section>

        <section class="content-grid">
          <article class="panel onboarding">
            <div class="panel-header"><div><h2>Onboarding in progress</h2><p>Recent new starters and their setup progress</p></div><button class="text-button">View all →</button></div>
            <div class="table">
              <div class="table-row table-head"><span>Employee</span><span>Department</span><span>Start date</span><span>Progress</span><span>Status</span></div>
              @for (employee of employees(); track employee.name) {
                <div class="table-row">
                  <div class="employee"><div class="employee-avatar" [style.background]="employee.color">{{ employee.initials }}</div><div><strong>{{ employee.name }}</strong><small>{{ employee.role }}</small></div></div>
                  <span>{{ employee.department }}</span><span>{{ employee.startDate }}</span>
                  <div class="progress-wrap"><div class="progress"><i [style.width.%]="employee.progress"></i></div><small>{{ employee.progress }}%</small></div>
                  <span class="status" [class.complete]="employee.status === 'On track'">{{ employee.status }}</span>
                </div>
              }
            </div>
          </article>

          <aside class="right-column">
            <article class="panel copilot">
              <div class="copilot-title"><div class="spark">✦</div><div><h2>AI Employee Agent</h2><p>Employee profiles and task status</p></div></div>
              <button class="suggestion" (click)="askSuggestion('Tell me about Priya Sharma')">Tell me about Priya Sharma</button>
              <button class="suggestion" (click)="askSuggestion('What tasks has James Wilson completed and what should he do next?')">James Wilson: completed and pending tasks</button>
              @if (copilotAnswer()) {
                <div class="copilot-answer">{{ copilotAnswer() }}</div>
              }
              @if (copilotError()) {
                <div class="copilot-error">{{ copilotError() }}</div>
              }
              <div class="copilot-input">
                <input aria-label="Ask AI Employee Agent" placeholder="Ask about an employee..." [value]="copilotQuestion()" (input)="updateCopilotQuestion($event)" (keyup.enter)="sendCopilot()" [disabled]="copilotBusy()" />
                <button (click)="sendCopilot()" [disabled]="copilotBusy()">{{ copilotBusy() ? '...' : '→' }}</button>
              </div>
            </article>

            <article class="panel attention">
              <div class="panel-header"><div><h2>Needs attention</h2><p>Items requiring action today</p></div></div>
              <div class="attention-item"><div class="attention-icon red">!</div><div><strong>3 documents missing</strong><small>New starters · Due today</small></div><span>→</span></div>
              <div class="attention-item"><div class="attention-icon amber">⏱</div><div><strong>IT access overdue</strong><small>2 requests · 1 day overdue</small></div><span>→</span></div>
              <div class="attention-item"><div class="attention-icon blue">◇</div><div><strong>Manager check-ins due</strong><small>5 meetings · This week</small></div><span>→</span></div>
            </article>
          </aside>
        </section>
      </main>
    </div>
  `,
  styles: [`
    :host { --ink:#172033; --muted:#778197; --line:#edf0f5; --purple:#6956d9; display:block; min-height:100vh; font-family:Inter,Segoe UI,Arial,sans-serif; color:var(--ink); background:#f7f8fb; }
    * { box-sizing:border-box; } button,input { font:inherit; } button { cursor:pointer; }
    .shell { display:grid; grid-template-columns:238px 1fr; min-height:100vh; }
    .sidebar { background:#fff; border-right:1px solid var(--line); padding:28px 18px 20px; display:flex; flex-direction:column; }
    .brand { display:flex; align-items:center; gap:10px; font-weight:760; font-size:19px; margin:0 10px 38px; }
    .brand-mark { width:34px;height:34px;border-radius:10px;display:grid;place-items:center;background:linear-gradient(135deg,#7357df,#9a85ef);color:white;font-size:17px; }
    nav { display:grid; gap:6px; } .nav-item { border:0;background:none;color:#697188;display:flex;align-items:center;gap:13px;width:100%;padding:11px 13px;border-radius:9px;text-align:left; }
    .nav-item.active { background:#f1effd;color:#6251cb;font-weight:700; } .nav-icon { width:20px;text-align:center;font-size:18px; }
    .sidebar-bottom { margin-top:auto; } .profile { border-top:1px solid var(--line);margin-top:16px;padding-top:18px;display:flex;gap:10px;align-items:center; }
    .avatar { width:38px;height:38px;border-radius:50%;background:#dcd8f7;display:grid;place-items:center;font-size:12px;font-weight:700;color:#6251cb; }
    .profile strong,.profile small { display:block; } .profile strong{font-size:13px}.profile small{color:var(--muted);font-size:11px;margin-top:3px}
    main { padding:34px 38px 48px; min-width:0; } header { display:flex;justify-content:space-between;align-items:center;margin-bottom:27px; }
    .eyebrow { color:#99a1b2;font-size:10px;font-weight:800;letter-spacing:1.3px;margin:0 0 8px; } h1{font-size:27px;margin:0;letter-spacing:-.6px} h2{font-size:16px;margin:0} p{margin:0}
    .header-actions{display:flex;gap:9px}.icon-button{width:38px;height:38px;border:1px solid var(--line);border-radius:9px;background:white;color:#596174}.primary{border:0;background:#6956d9;color:white;border-radius:9px;padding:0 16px;font-weight:700}.notification{position:relative}
    .metrics{display:grid;grid-template-columns:repeat(4,1fr);gap:16px;margin-bottom:18px}.metric{background:white;border:1px solid var(--line);border-radius:12px;padding:18px;display:flex;gap:13px;align-items:flex-start}
    .metric-icon{width:38px;height:38px;border-radius:9px;display:grid;place-items:center}.purple{background:#f0edff;color:#6956d9}.blue{background:#edf5ff;color:#4384d8}.amber{background:#fff5df;color:#d49129}.green{background:#eaf8f1;color:#36a06c}
    .metric p{color:var(--muted);font-size:12px;margin-bottom:5px}.metric strong{font-size:25px}.metric small{display:block;color:var(--muted);font-size:10px;margin-top:5px}.metric .up{color:#36a06c}.metric .warn{color:#d49129}
    .content-grid{display:grid;grid-template-columns:minmax(680px,1fr) 310px;gap:18px}.panel{background:white;border:1px solid var(--line);border-radius:12px}.panel-header{display:flex;justify-content:space-between;align-items:center;padding:18px 20px;border-bottom:1px solid var(--line)}.panel-header p{color:var(--muted);font-size:11px;margin-top:5px}.text-button{border:0;background:none;color:#6956d9;font-weight:700;font-size:12px}
    .table-row{display:grid;grid-template-columns:2fr 1fr 1fr 1fr .8fr;align-items:center;gap:10px;padding:13px 20px;border-bottom:1px solid var(--line);font-size:12px}.table-head{font-size:10px;text-transform:uppercase;letter-spacing:.7px;color:#99a1b2;font-weight:700;padding-top:11px;padding-bottom:11px}.table-row:last-child{border-bottom:0}
    .employee{display:flex;align-items:center;gap:10px}.employee-avatar{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;color:white;font-size:11px;font-weight:700}.employee strong,.employee small{display:block}.employee small{color:var(--muted);margin-top:3px}.progress-wrap{display:flex;align-items:center;gap:7px}.progress{height:5px;width:65px;background:#edf0f5;border-radius:10px;overflow:hidden}.progress i{display:block;height:100%;background:#6956d9;border-radius:10px}.progress-wrap small{color:var(--muted)}.status{justify-self:start;padding:5px 8px;border-radius:12px;background:#fff2d9;color:#bd7921;font-size:10px}.status.complete{background:#eaf8f1;color:#27875a}
    .right-column{display:grid;gap:18px}.copilot{padding:18px;background:linear-gradient(145deg,#fff 0%,#faf9ff 100%)}.copilot-title{display:flex;gap:10px;align-items:center;margin-bottom:14px}.copilot-title p{font-size:11px;color:var(--muted);margin-top:3px}.spark{width:34px;height:34px;border-radius:9px;background:#6956d9;color:white;display:grid;place-items:center}.suggestion{display:block;width:100%;text-align:left;border:1px solid #e8e5f7;background:white;border-radius:8px;padding:10px;font-size:11px;margin-top:8px;color:#50586d}.copilot-answer{font-size:11px;line-height:1.45;background:#f1effd;border-radius:8px;padding:10px;margin-top:10px;white-space:pre-wrap}.copilot-error{font-size:11px;color:#b53b3b;background:#fff0f0;border-radius:8px;padding:8px;margin-top:10px}.copilot-input{display:flex;margin-top:12px;border:1px solid #dedbea;border-radius:8px;padding-left:10px;background:white}.copilot-input input{border:0;outline:0;min-width:0;width:100%;font-size:11px}.copilot-input button{border:0;background:#6956d9;color:white;width:29px;height:29px;margin:3px;border-radius:7px}.copilot-input button:disabled{opacity:.65}
    .attention .panel-header{border-bottom:0}.attention-item{display:grid;grid-template-columns:32px 1fr auto;gap:9px;align-items:center;padding:11px 18px}.attention-icon{width:30px;height:30px;border-radius:8px;display:grid;place-items:center;font-weight:800}.attention-icon.red{background:#fff0f0;color:#d95858}.attention-icon.amber{background:#fff5df;color:#d49129}.attention-icon.blue{background:#edf5ff;color:#4384d8}.attention-item strong,.attention-item small{display:block}.attention-item strong{font-size:11px}.attention-item small{color:var(--muted);font-size:9px;margin-top:3px}.attention-item>span{color:#99a1b2}
    @media(max-width:1100px){.metrics{grid-template-columns:repeat(2,1fr)}.content-grid{grid-template-columns:1fr}.right-column{grid-template-columns:1fr 1fr}}
    @media(max-width:760px){.shell{grid-template-columns:76px 1fr}.sidebar{padding:20px 10px}.brand span:last-child,.nav-item:not(.active){font-size:0}.brand{margin-left:11px}.nav-item{justify-content:center}.nav-icon{font-size:18px}.profile{display:none}main{padding:24px 16px}.header-actions .icon-button{display:none}.metrics{grid-template-columns:1fr 1fr}.content-grid{grid-template-columns:1fr}.right-column{grid-template-columns:1fr}.onboarding{overflow:auto}.table{min-width:680px}}
  `]
})
export class App {
  private readonly http = inject(HttpClient);
  protected readonly copilotQuestion = signal('');
  protected readonly copilotAnswer = signal('');
  protected readonly copilotError = signal('');
  protected readonly copilotBusy = signal(false);
  protected readonly employees = signal<Employee[]>([
    { name:'Olivia Martin', role:'Senior Product Designer', department:'Design', startDate:'Dec 20, 2026', progress:75, status:'On track', initials:'OM', color:'#7d67d8' },
    { name:'James Wilson', role:'Software Engineer', department:'Engineering', startDate:'Dec 22, 2026', progress:45, status:'Needs action', initials:'JW', color:'#4d96c7' },
    { name:'Priya Sharma', role:'ML Engineer', department:'AI / ML', startDate:'Jan 02, 2027', progress:30, status:'In progress', initials:'PS', color:'#db8b69' },
    { name:'Marcus Chen', role:'Account Executive', department:'Sales', startDate:'Jan 05, 2027', progress:60, status:'On track', initials:'MC', color:'#55a88a' }
  ]);

  constructor() {
    this.http.get<{ employees: Employee[] }>('/api/dashboard').subscribe({
      next: (data: { employees: Employee[] }) => { if (data.employees?.length) this.employees.set(data.employees); },
      error: () => undefined
    });
  }

  protected updateCopilotQuestion(event: Event): void {
    this.copilotQuestion.set((event.target as HTMLInputElement).value);
  }

  protected askSuggestion(question: string): void {
    this.copilotQuestion.set(question);
    this.sendCopilot();
  }

  protected sendCopilot(): void {
    const message = this.copilotQuestion().trim();
    if (!message || this.copilotBusy()) return;

    this.copilotBusy.set(true);
    this.copilotAnswer.set('');
    this.copilotError.set('');
    this.http.post<{ answer: string; error?: string }>('/agent/api/chat', { message }).subscribe({
      next: (result: { answer: string }) => {
        this.copilotAnswer.set(result.answer);
        this.copilotBusy.set(false);
      },
      error: (result: HttpErrorResponse) => {
        this.copilotError.set(result.error?.error || 'Unable to reach the HR Copilot.');
        this.copilotBusy.set(false);
      }
    });
  }
}

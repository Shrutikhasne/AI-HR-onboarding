import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';

type View = 'overview' | 'employees' | 'onboarding' | 'tasks' | 'reports' | 'agent' | 'settings';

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

interface Task {
  title: string;
  employee: string;
  status: 'completed' | 'pending';
  dueDate: string;
}

@Component({
  selector: 'app-root',
  template: `
    <div class="shell">
      <aside class="sidebar">
        <div class="brand"><span class="brand-mark">H</span><span>PeopleOS</span></div>
        <nav>
          <button class="nav-item" [class.active]="view() === 'overview'" (click)="setView('overview')"><span>⌂</span>Overview</button>
          <button class="nav-item" [class.active]="view() === 'employees'" (click)="setView('employees')"><span>♙</span>Employees</button>
          <button class="nav-item" [class.active]="view() === 'onboarding'" (click)="setView('onboarding')"><span>✓</span>Onboarding</button>
          <button class="nav-item" [class.active]="view() === 'tasks'" (click)="setView('tasks')"><span>◇</span>Tasks</button>
          <button class="nav-item" [class.active]="view() === 'reports'" (click)="setView('reports')"><span>▦</span>Reports</button>
          <button class="nav-item agent-nav" [class.active]="view() === 'agent'" (click)="setView('agent')"><span>✦</span>AI Employee Agent</button>
        </nav>
        <div class="sidebar-bottom">
          <button class="nav-item" [class.active]="view() === 'settings'" (click)="setView('settings')"><span>⚙</span>Settings</button>
          <div class="profile"><div class="avatar">SK</div><div><strong>Sarah Kim</strong><small>HR Administrator</small></div></div>
        </div>
      </aside>

      <main>
        @if (view() === 'agent') {
          <header><div><p class="eyebrow">SEPARATE AI WORKSPACE</p><h1>AI Employee Agent</h1></div></header>
          <section class="agent-page">
            <div class="agent-hero">
              <div class="agent-logo">✦</div>
              <h2>Ask about your employees</h2>
              <p>Profiles, onboarding, departments, completed work and pending tasks.</p>
            </div>
            <div class="agent-prompts">
              <button (click)="askSuggestion('Tell me about Priya Sharma')">Tell me about Priya Sharma</button>
              <button (click)="askSuggestion('Which employees joined in AI / ML?')">AI / ML employees</button>
              <button (click)="askSuggestion('What tasks has James Wilson completed and what should he do next?')">James Wilson task status</button>
            </div>
            <div class="conversation">
              @if (copilotAnswer()) { <div class="message assistant">{{ copilotAnswer() }}</div> }
              @if (copilotError()) { <div class="message error">{{ copilotError() }}</div> }
            </div>
            <div class="agent-composer">
              <input aria-label="Ask AI Employee Agent" placeholder="Ask about an employee or onboarding task..." [value]="copilotQuestion()" (input)="updateCopilotQuestion($event)" (keyup.enter)="sendCopilot()" [disabled]="copilotBusy()" />
              <button (click)="sendCopilot()" [disabled]="copilotBusy()">{{ copilotBusy() ? 'Thinking...' : 'Ask agent' }}</button>
            </div>
          </section>
        } @else {
          <header>
            <div><p class="eyebrow">MONDAY, DECEMBER 19</p><h1>{{ pageTitle() }}</h1></div>
            <div class="header-actions">
              <div class="search-box"><span>⌕</span><input [value]="search()" (input)="updateSearch($event)" placeholder="Search employees" /></div>
              <button class="icon-button notification">♢</button>
              <button class="primary" (click)="showAdd.set(true)">+ Add employee</button>
            </div>
          </header>

          @if (view() === 'overview') {
            <section class="metrics">
              <article class="metric"><div class="metric-icon purple">♙</div><div><p>Total employees</p><strong>{{ employees().length + 244 }}</strong><small class="up">↑ 12 this month</small></div></article>
              <article class="metric"><div class="metric-icon blue">✓</div><div><p>Onboarding</p><strong>18</strong><small>6 start this week</small></div></article>
              <article class="metric"><div class="metric-icon amber">◇</div><div><p>Pending tasks</p><strong>{{ pendingTasksCount() }}</strong><small class="warn">14 require attention</small></div></article>
              <article class="metric"><div class="metric-icon green">↗</div><div><p>Retention rate</p><strong>94.8%</strong><small class="up">↑ 2.4% this quarter</small></div></article>
            </section>
            <section class="overview-grid">
              <article class="panel">
                <div class="panel-header"><div><h2>Onboarding in progress</h2><p>Recent new starters</p></div><button class="text-button" (click)="setView('onboarding')">View all →</button></div>
                @for (employee of filteredEmployees().slice(0, 5); track employee.name) { <div class="employee-row"><div class="employee"><div class="employee-avatar" [style.background]="employee.color">{{ employee.initials }}</div><div><strong>{{ employee.name }}</strong><small>{{ employee.role }}</small></div></div><span>{{ employee.department }}</span><div class="progress"><i [style.width.%]="employee.progress"></i></div><span>{{ employee.progress }}%</span></div> }
              </article>
              <article class="panel attention">
                <div class="panel-header"><div><h2>Needs attention</h2><p>Items requiring action today</p></div></div>
                <button class="attention-item" (click)="setView('tasks')"><div class="attention-icon red">!</div><div><strong>3 documents missing</strong><small>New starters · Due today</small></div><span>→</span></button>
                <button class="attention-item" (click)="setView('tasks')"><div class="attention-icon amber">⏱</div><div><strong>IT access overdue</strong><small>1 request · 1 day overdue</small></div><span>→</span></button>
                <button class="attention-item" (click)="setView('onboarding')"><div class="attention-icon blue">◇</div><div><strong>Manager check-ins due</strong><small>5 meetings · This week</small></div><span>→</span></button>
              </article>
            </section>
          } @else if (view() === 'employees') {
            <section class="panel"><div class="panel-header"><div><h2>Employees</h2><p>{{ filteredEmployees().length }} matching records</p></div></div>
              @for (employee of filteredEmployees(); track employee.name) { <div class="employee-row"><div class="employee"><div class="employee-avatar" [style.background]="employee.color">{{ employee.initials }}</div><div><strong>{{ employee.name }}</strong><small>{{ employee.role }}</small></div></div><span>{{ employee.department }}</span><span>{{ employee.startDate }}</span><span>{{ employee.status }}</span></div> }
            </section>
          } @else if (view() === 'onboarding') {
            <section class="panel"><div class="panel-header"><div><h2>Onboarding</h2><p>Progress and status</p></div></div>
              @for (employee of filteredEmployees(); track employee.name) { <div class="employee-row"><div class="employee"><div class="employee-avatar" [style.background]="employee.color">{{ employee.initials }}</div><div><strong>{{ employee.name }}</strong><small>{{ employee.role }}</small></div></div><span>{{ employee.department }}</span><div class="progress"><i [style.width.%]="employee.progress"></i></div><span>{{ employee.progress }}% · {{ employee.status }}</span></div> }
            </section>
          } @else if (view() === 'tasks') {
            <section class="panel"><div class="panel-header"><div><h2>Tasks</h2><p>{{ pendingTasksCount() }} pending</p></div></div>
              @for (task of tasks(); track task.title) { <div class="task-row"><div><strong>{{ task.title }}</strong><small>{{ task.employee }} · Due {{ task.dueDate }}</small></div><button [class.done]="task.status === 'completed'" (click)="toggleTask(task)">{{ task.status }}</button></div> }
            </section>
          } @else if (view() === 'reports') {
            <section class="report-grid"><article class="panel report"><h2>Onboarding completion</h2><strong>61%</strong><p>Average sample onboarding progress</p></article><article class="panel report"><h2>Pending tasks</h2><strong>{{ pendingTasksCount() }}</strong><p>Across active employees</p></article></section>
          } @else {
            <section class="panel settings"><h2>Settings</h2><p>AI key: stored server-side in backend environment configuration.</p><p>Database: PostgreSQL and MongoDB Docker services.</p></section>
          }
        }
      </main>
    </div>

    @if (showAdd()) {
      <div class="modal-backdrop" (click)="showAdd.set(false)">
        <div class="modal" (click)="$event.stopPropagation()">
          <h2>Add employee</h2>
          <input [value]="newName()" (input)="newName.set(inputValue($event))" placeholder="Employee name" />
          <input [value]="newRole()" (input)="newRole.set(inputValue($event))" placeholder="Designation" />
          <input [value]="newDepartment()" (input)="newDepartment.set(inputValue($event))" placeholder="Department" />
          <div class="modal-actions"><button (click)="showAdd.set(false)">Cancel</button><button class="primary" (click)="addEmployee()">Add employee</button></div>
        </div>
      </div>
    }
  `,
  styles: [`
    :host{--ink:#172033;--muted:#778197;--line:#edf0f5;display:block;min-height:100vh;font-family:Segoe UI,Arial;color:var(--ink);background:#f7f8fb}*{box-sizing:border-box}button,input{font:inherit}.shell{display:grid;grid-template-columns:238px 1fr;min-height:100vh}.sidebar{background:white;border-right:1px solid var(--line);padding:28px 18px 20px;display:flex;flex-direction:column}.brand{display:flex;align-items:center;gap:10px;font-weight:760;font-size:19px;margin:0 10px 38px}.brand-mark{width:34px;height:34px;border-radius:10px;display:grid;place-items:center;background:#6956d9;color:white}.nav-item{border:0;background:none;color:#697188;display:flex;align-items:center;gap:13px;width:100%;padding:11px 13px;border-radius:9px;text-align:left}.nav-item.active{background:#f1effd;color:#6251cb;font-weight:700}.agent-nav{margin-top:10px;color:#6956d9}.sidebar-bottom{margin-top:auto}.profile{border-top:1px solid var(--line);margin-top:16px;padding-top:18px;display:flex;gap:10px}.avatar{width:38px;height:38px;border-radius:50%;background:#dcd8f7;display:grid;place-items:center;color:#6251cb}.profile strong,.profile small{display:block}.profile small{color:var(--muted)}
    main{padding:34px 38px 48px;min-width:0}header{display:flex;justify-content:space-between;align-items:center;margin-bottom:27px}.eyebrow{color:#99a1b2;font-size:10px;font-weight:800;letter-spacing:1.3px}h1{font-size:27px;margin:6px 0}h2{margin:0}.header-actions{display:flex;gap:9px}.search-box{display:flex;align-items:center;border:1px solid var(--line);background:white;border-radius:9px;padding:0 10px}.search-box input{border:0;outline:0;padding:9px}.icon-button{width:38px;height:38px;border:1px solid var(--line);border-radius:9px;background:white}.primary{border:0;background:#6956d9;color:white;border-radius:9px;padding:10px 16px;font-weight:700}.metrics{display:grid;grid-template-columns:repeat(4,1fr);gap:16px}.metric,.panel{background:white;border:1px solid var(--line);border-radius:12px}.metric{padding:18px;display:flex;gap:13px}.metric-icon{width:38px;height:38px;border-radius:9px;display:grid;place-items:center;background:#f0edff;color:#6956d9}.metric p{color:var(--muted);font-size:12px}.metric strong{font-size:25px}.metric small{display:block;color:var(--muted)}.overview-grid{display:grid;grid-template-columns:1fr 310px;gap:18px;margin-top:18px}.panel-header{display:flex;justify-content:space-between;padding:18px 20px;border-bottom:1px solid var(--line)}.panel-header p{color:var(--muted);font-size:11px}.text-button{border:0;background:none;color:#6956d9}.employee-row,.task-row{display:grid;grid-template-columns:2fr 1fr 1fr 50px;align-items:center;padding:13px 20px;border-bottom:1px solid var(--line);font-size:12px}.employee{display:flex;align-items:center;gap:10px}.employee-avatar{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;color:white}.employee strong,.employee small{display:block}.employee small{color:var(--muted)}.progress{height:5px;background:#edf0f5;border-radius:10px}.progress i{display:block;height:100%;background:#6956d9}.attention-item{width:100%;display:grid;grid-template-columns:32px 1fr auto;border:0;background:white;padding:13px 18px;text-align:left}.attention-icon{width:30px;height:30px;border-radius:8px;display:grid;place-items:center}.red{background:#fff0f0;color:#d95858}.amber{background:#fff5df;color:#d49129}.blue{background:#edf5ff;color:#4384d8}.attention-item strong,.attention-item small{display:block}.attention-item small{color:var(--muted)}
    .agent-page{max-width:900px;margin:auto;background:white;border:1px solid var(--line);border-radius:16px;padding:28px}.agent-hero{text-align:center}.agent-logo{width:52px;height:52px;border-radius:14px;background:#6956d9;color:white;display:grid;place-items:center;margin:auto;font-size:24px}.agent-hero p{color:var(--muted)}.agent-prompts{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:20px 0}.agent-prompts button{border:1px solid #e8e5f7;background:#faf9ff;border-radius:9px;padding:12px}.conversation{min-height:80px}.message{background:#f1effd;border-radius:10px;padding:14px;margin:12px 0;white-space:pre-wrap}.message.error{background:#fff0f0;color:#b53b3b}.agent-composer{display:flex;border:1px solid #dedbea;border-radius:10px;padding:5px}.agent-composer input{border:0;outline:0;flex:1;padding:10px}.agent-composer button{border:0;background:#6956d9;color:white;border-radius:8px;padding:0 18px}.task-row{grid-template-columns:1fr auto}.task-row button{border:0;border-radius:12px;padding:6px 10px;background:#fff2d9;text-transform:capitalize}.task-row button.done{background:#eaf8f1}.report-grid{display:grid;grid-template-columns:1fr 1fr;gap:18px}.report{padding:30px}.report strong{display:block;font-size:50px;margin:12px 0}.settings{padding:30px}.modal-backdrop{position:fixed;inset:0;background:#17203366;display:grid;place-items:center}.modal{width:min(420px,90vw);background:white;border-radius:14px;padding:24px;display:grid;gap:12px}.modal input{border:1px solid var(--line);border-radius:8px;padding:10px}.modal-actions{display:flex;justify-content:flex-end;gap:8px}.modal-actions button{border:1px solid var(--line);background:white;border-radius:8px;padding:9px}
    @media(max-width:1000px){.metrics{grid-template-columns:1fr 1fr}.overview-grid{grid-template-columns:1fr}.agent-prompts{grid-template-columns:1fr}}@media(max-width:760px){.shell{grid-template-columns:76px 1fr}.sidebar{padding:20px 8px}.brand span:last-child,.nav-item:not(.agent-nav){font-size:0}.nav-item{justify-content:center}.profile{display:none}main{padding:24px 16px}.header-actions .search-box{display:none}.metrics{grid-template-columns:1fr 1fr}}
  `]
})
export class App {
  private readonly http = inject(HttpClient);
  protected readonly view = signal<View>('overview');
  protected readonly search = signal('');
  protected readonly showAdd = signal(false);
  protected readonly newName = signal('');
  protected readonly newRole = signal('');
  protected readonly newDepartment = signal('');
  protected readonly copilotQuestion = signal('');
  protected readonly copilotAnswer = signal('');
  protected readonly copilotError = signal('');
  protected readonly copilotBusy = signal(false);
  protected readonly employees = signal<Employee[]>([
    {name:'Olivia Martin',role:'Senior Product Designer',department:'Design',startDate:'Dec 20, 2026',progress:75,status:'On track',initials:'OM',color:'#7d67d8'},
    {name:'James Wilson',role:'Software Engineer',department:'Engineering',startDate:'Dec 22, 2026',progress:45,status:'Needs action',initials:'JW',color:'#4d96c7'},
    {name:'Priya Sharma',role:'ML Engineer',department:'AI / ML',startDate:'Jan 02, 2027',progress:30,status:'In progress',initials:'PS',color:'#db8b69'},
    {name:'Marcus Chen',role:'Account Executive',department:'Sales',startDate:'Jan 05, 2027',progress:60,status:'On track',initials:'MC',color:'#55a88a'}
  ]);
  protected readonly tasks = signal<Task[]>([
    {title:'Complete security training',employee:'James Wilson',status:'pending',dueDate:'Dec 20, 2026'},
    {title:'Request engineering GitHub access',employee:'James Wilson',status:'completed',dueDate:'Dec 19, 2026'},
    {title:'Complete benefits enrollment',employee:'Priya Sharma',status:'pending',dueDate:'Dec 30, 2026'},
    {title:'Manager introduction meeting',employee:'Olivia Martin',status:'pending',dueDate:'Dec 21, 2026'}
  ]);

  protected readonly filteredEmployees = () => {
    const term = this.search().trim().toLowerCase();
    return term ? this.employees().filter(e => `${e.name} ${e.role} ${e.department}`.toLowerCase().includes(term)) : this.employees();
  };
  protected readonly pendingTasksCount = () => this.tasks().filter(t => t.status === 'pending').length;

  constructor() {
    this.http.get<{employees: Employee[]}>('/api/dashboard').subscribe({
      next: (data: {employees: Employee[]}) => { if (data.employees?.length) this.employees.set(data.employees); },
      error: () => undefined
    });
  }

  protected setView(view: View): void { this.view.set(view); }
  protected pageTitle(): string {
    const titles: Record<View,string> = {overview:'Good morning, Sarah',employees:'Employees',onboarding:'Onboarding',tasks:'Tasks',reports:'Reports',agent:'AI Employee Agent',settings:'Settings'};
    return titles[this.view()];
  }
  protected updateSearch(event: Event): void { this.search.set((event.target as HTMLInputElement).value); }
  protected inputValue(event: Event): string { return (event.target as HTMLInputElement).value; }
  protected addEmployee(): void {
    const name = this.newName().trim();
    if (!name) return;
    const initials = name.split(' ').map(p => p[0]).join('').slice(0,2).toUpperCase();
    this.employees.update(list => [...list, {name,role:this.newRole() || 'New employee',department:this.newDepartment() || 'Unassigned',startDate:'Not set',progress:0,status:'In progress',initials,color:'#6956d9'}]);
    this.newName.set(''); this.newRole.set(''); this.newDepartment.set(''); this.showAdd.set(false);
  }
  protected toggleTask(task: Task): void {
    this.tasks.update(list => list.map(item => item === task ? {...item,status:item.status === 'completed' ? 'pending' : 'completed'} : item));
  }
  protected updateCopilotQuestion(event: Event): void { this.copilotQuestion.set((event.target as HTMLInputElement).value); }
  protected askSuggestion(question: string): void { this.copilotQuestion.set(question); this.sendCopilot(); }
  protected sendCopilot(): void {
    const message = this.copilotQuestion().trim();
    if (!message || this.copilotBusy()) return;
    this.copilotBusy.set(true); this.copilotAnswer.set(''); this.copilotError.set('');
    this.http.post<{answer:string}>('/agent/api/chat',{message}).subscribe({
      next: (result:{answer:string}) => { this.copilotAnswer.set(result.answer); this.copilotBusy.set(false); },
      error: (result:HttpErrorResponse) => { this.copilotError.set(result.error?.error || 'Unable to reach the AI Employee Agent.'); this.copilotBusy.set(false); }
    });
  }
}

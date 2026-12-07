// First-run seed: the app opens onto a lived-in workspace instead of an empty
// install. Everything here is written into localStorage once, only when no
// profile exists yet. After that the app behaves normally and the seed never
// runs again.

const DAY = 24 * 60 * 60 * 1000;

function iso(daysAgo: number, hour = 9, minute = 0): string {
  const d = new Date(Date.now() - daysAgo * DAY);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

function ymd(daysAgo: number): string {
  const d = new Date(Date.now() - daysAgo * DAY);
  return d.toISOString().slice(0, 10);
}

function id(prefix: string, n: number): string {
  return `${prefix}_seed${n}`;
}

export function buildSeed() {
  const today = ymd(0);
  const yesterday = ymd(1);

  const profile = {
    type: 'initiation_overwhelm' as const,
    createdAt: iso(41, 20, 10),
    updatedAt: iso(6, 8, 5),
    preferences: { focusDuration: 15, reminderStyle: 'gentle' as const },
  };

  const tasks = [
    {
      id: id('task', 1),
      title: 'Record the 40-second voice note for the Noor intro',
      notes: 'Phone mic is fine. Three takes maximum, pick the second one.',
      status: 'active' as const,
      dueDate: today,
      source: 'capture',
      createdAt: iso(2, 9, 12),
      updatedAt: iso(0, 8, 42),
      subtasks: [
        { id: 'st_11', title: 'Open Voice Memos', done: false },
        { id: 'st_12', title: 'Read the script out loud once', done: true },
        { id: 'st_13', title: 'Record take 1', done: false },
      ],
      carryOverCount: 2,
    },
    {
      id: id('task', 2),
      title: 'Book the dentist for Thursday',
      notes: 'Dr. Hoda, the one two streets over. Ask for the 5pm slot.',
      status: 'active' as const,
      dueDate: ymd(-2),
      source: 'capture',
      createdAt: iso(9, 18, 30),
      updatedAt: iso(1, 21, 15),
      subtasks: [],
      carryOverCount: 4,
    },
    {
      id: id('task', 3),
      title: 'Merge the sleep tab branch',
      notes: '',
      status: 'done' as const,
      dueDate: today,
      source: 'planner',
      createdAt: iso(3, 10, 0),
      updatedAt: iso(0, 10, 26),
      subtasks: [
        { id: 'st_31', title: 'Run the build', done: true },
        { id: 'st_32', title: 'Check the sleep tab on the phone', done: true },
      ],
      carryOverCount: 0,
    },
    {
      id: id('task', 4),
      title: 'Charge the laptop before the 6pm call',
      notes: '',
      status: 'done' as const,
      dueDate: today,
      source: 'planner',
      createdAt: iso(1, 19, 0),
      updatedAt: iso(0, 11, 5),
      subtasks: [],
      carryOverCount: 0,
    },
    {
      id: id('task', 5),
      title: 'Water the balcony plants',
      notes: '',
      status: 'done' as const,
      dueDate: yesterday,
      source: 'routine',
      createdAt: iso(2, 8, 0),
      updatedAt: iso(1, 8, 20),
      subtasks: [],
      carryOverCount: 0,
    },
    {
      id: id('task', 6),
      title: 'Open the ADHD repo and check that the build still runs',
      notes: 'Terminal, npm install, npm run build. Ten minutes, no fixing.',
      status: 'active' as const,
      dueDate: today,
      source: 'planner',
      createdAt: iso(1, 7, 40),
      updatedAt: iso(0, 9, 2),
      subtasks: [
        { id: 'st_61', title: 'Open the folder', done: true },
        { id: 'st_62', title: 'Run the build', done: false },
      ],
      carryOverCount: 1,
    },
    {
      id: id('task', 7),
      title: 'Reply to Karem about the workshop invoice',
      notes: 'He asked twice. Send the PDF, nothing else.',
      status: 'archived' as const,
      dueDate: ymd(5),
      source: 'capture',
      createdAt: iso(12, 14, 0),
      updatedAt: iso(5, 17, 45),
      subtasks: [],
      carryOverCount: 0,
    },
  ];

  const inbox = [
    {
      id: id('inbox', 1),
      text: 'Ask whether the bracket needs a label or stays bare',
      createdAt: iso(0, 7, 55),
    },
    {
      id: id('inbox', 2),
      text: 'Idea: put the momentum meter on the watch face',
      createdAt: iso(1, 22, 10),
    },
    {
      id: id('inbox', 3),
      text: 'Renew the domain before the 20th, it renews itself if I forget',
      createdAt: iso(2, 13, 25),
    },
  ];

  const routines = [
    {
      id: 'rot_morning_meds',
      title: 'Morning Meds & Hydration',
      notes: 'Take your medication with a full glass of water',
      active: true,
      recurrence: { type: 'daily' as const, days: [] },
      reminder: { enabled: true, time: '08:00' },
      completionLog: [1, 2, 3, 5, 6].map(d => ({ date: ymd(d), completedAt: iso(d, 8, 10) })),
      createdAt: iso(41, 20, 10),
      updatedAt: iso(1, 8, 10),
    },
    {
      id: 'rot_planner_check',
      title: 'Plan the Day',
      notes: 'Spend 2 minutes reviewing the top Now/Next task list',
      active: true,
      recurrence: { type: 'daily' as const, days: [] },
      reminder: { enabled: true, time: '08:30' },
      completionLog: [0, 1, 3, 4, 6].map(d => ({ date: ymd(d), completedAt: iso(d, 8, 35) })),
      createdAt: iso(41, 20, 10),
      updatedAt: iso(0, 8, 35),
    },
    {
      id: 'rot_wind_down',
      title: 'Evening Wind-Down Checklist',
      notes: "Clear workspace and plan tomorrow's microscopic first step",
      active: true,
      recurrence: { type: 'daily' as const, days: [] },
      reminder: { enabled: true, time: '21:30' },
      completionLog: [1, 2, 4].map(d => ({ date: ymd(d), completedAt: iso(d, 21, 40) })),
      createdAt: iso(41, 20, 10),
      updatedAt: iso(1, 21, 40),
    },
  ];

  const medications = [
    {
      id: 'med_adhd',
      title: 'ADHD Medication',
      dosage: '1 capsule (morning)',
      active: true,
      reminderTime: '08:00',
      log: [
        { date: ymd(1), status: 'taken' as const, timestamp: iso(1, 8, 12) },
        { date: ymd(2), status: 'taken' as const, timestamp: iso(2, 8, 5) },
        { date: ymd(3), status: 'skipped' as const, timestamp: iso(3, 11, 0) },
        { date: ymd(4), status: 'taken' as const, timestamp: iso(4, 8, 30) },
        { date: ymd(5), status: 'taken' as const, timestamp: iso(5, 8, 20) },
      ],
      createdAt: iso(41, 20, 10),
    },
  ];

  const events = [
    { id: id('ev', 1), type: 'task_completed', timestamp: iso(0, 11, 5), entityType: 'task', entityId: id('task', 4) },
    { id: id('ev', 2), type: 'task_completed', timestamp: iso(0, 10, 26), entityType: 'task', entityId: id('task', 3) },
    { id: id('ev', 3), type: 'routine_completed', timestamp: iso(0, 8, 35), entityType: 'routine', entityId: 'rot_planner_check' },
    { id: id('ev', 4), type: 'focus_session_completed', timestamp: iso(1, 16, 40), metadata: { minutes: 15 } },
    { id: id('ev', 5), type: 'task_completed', timestamp: iso(1, 8, 20), entityType: 'task', entityId: id('task', 5) },
    { id: id('ev', 6), type: 'capture_added', timestamp: iso(1, 22, 10), entityType: 'inbox', metadata: { text: 'Idea: momentum meter on the watch face' } },
    { id: id('ev', 7), type: 'focus_session_completed', timestamp: iso(2, 10, 15), metadata: { minutes: 25 } },
    { id: id('ev', 8), type: 'routine_completed', timestamp: iso(2, 8, 10), entityType: 'routine', entityId: 'rot_morning_meds' },
    { id: id('ev', 9), type: 'day_closed', timestamp: iso(1, 22, 30) },
    { id: id('ev', 10), type: 'task_completed', timestamp: iso(3, 15, 50), entityType: 'task' },
    { id: id('ev', 11), type: 'focus_session_completed', timestamp: iso(4, 9, 30), metadata: { minutes: 10 } },
    { id: id('ev', 12), type: 'routine_completed', timestamp: iso(4, 21, 40), entityType: 'routine', entityId: 'rot_wind_down' },
  ];

  const dailyReports = [
    {
      id: id('rep', 1),
      date: yesterday,
      tasksCompleted: 2,
      focusCompleted: 1,
      focusMinutes: 15,
      routinesCompleted: 2,
      routinesTotal: 3,
      medsStatus: 'Taken',
      rescueApplied: false,
      notes: 'Good morning block, lost the afternoon to messages.',
      sentAt: iso(1, 22, 35),
      coachFeedback: 'Two finished tasks on a day with three interruptions is a win, not a shortfall.',
      bigGoal: 'Get the sleep tab merged',
    },
    {
      id: id('rep', 2),
      date: ymd(2),
      tasksCompleted: 3,
      focusCompleted: 1,
      focusMinutes: 25,
      routinesCompleted: 3,
      routinesTotal: 3,
      medsStatus: 'Taken',
      rescueApplied: false,
      notes: 'Best day this week. The 25-minute block before lunch did most of it.',
      sentAt: iso(2, 22, 15),
      coachFeedback: 'Your long focus block landed before lunch again. Protect that hour.',
      bigGoal: 'Finish the lesson manifest',
    },
    {
      id: id('rep', 3),
      date: ymd(3),
      tasksCompleted: 1,
      focusCompleted: 0,
      focusMinutes: 0,
      routinesCompleted: 1,
      routinesTotal: 3,
      medsStatus: 'Skipped',
      rescueApplied: true,
      notes: 'Woke up late, skipped meds, called the rescue filter by 2pm.',
      sentAt: iso(3, 22, 5),
      coachFeedback: 'You used the rescue filter instead of writing the day off. That is the habit that matters.',
      bigGoal: 'Nothing big today',
    },
    {
      id: id('rep', 4),
      date: ymd(4),
      tasksCompleted: 2,
      focusCompleted: 2,
      focusMinutes: 20,
      routinesCompleted: 2,
      routinesTotal: 3,
      medsStatus: 'Taken',
      rescueApplied: false,
      notes: 'Two short blocks, both finished.',
      sentAt: iso(4, 21, 55),
      coachFeedback: 'Short blocks are finishing blocks for you. Keep them at 10 to 15 minutes.',
    },
  ];

  const dayState = {
    date: today,
    startedAt: iso(0, 8, 40),
    closedAt: null,
    status: 'active' as const,
    todayTaskIds: [id('task', 1), id('task', 2), id('task', 3), id('task', 4)],
    nowTaskId: id('task', 1),
    completedTodayTaskIds: [id('task', 3), id('task', 4)],
    deferredTaskIds: [],
    carryOverTaskIds: [id('task', 1), id('task', 2)],
    droppedTaskIds: [],
    hasCarryOver: true,
    bigGoal: 'Send the finished ADHD app link before 6pm',
  };

  return {
    profile,
    tasks,
    inbox,
    routines,
    medications,
    events,
    dailyReports,
    dayState,
    dopamineLevel: 68,
  };
}

export function ensureSeed() {
  try {
    if (localStorage.getItem('profile')) return;
    const seed = buildSeed();
    localStorage.setItem('profile', JSON.stringify(seed.profile));
    localStorage.setItem('tasks', JSON.stringify(seed.tasks));
    localStorage.setItem('inbox', JSON.stringify(seed.inbox));
    localStorage.setItem('routines', JSON.stringify(seed.routines));
    localStorage.setItem('medications', JSON.stringify(seed.medications));
    localStorage.setItem('events', JSON.stringify(seed.events));
    localStorage.setItem('dailyReports', JSON.stringify(seed.dailyReports));
    localStorage.setItem('dayState', JSON.stringify(seed.dayState));
    localStorage.setItem('dopamineLevel', String(seed.dopamineLevel));
  } catch (err) {
    console.error('Seed failed', err);
  }
}

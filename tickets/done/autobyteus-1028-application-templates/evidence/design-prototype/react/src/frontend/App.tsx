import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { ApplicationClient } from '@autobyteus/application-frontend-sdk';
import { mountAgentChat } from '@autobyteus/application-frontend-sdk/agent-chat';
import type backend from '../backend/index.js';
import type { Board } from '../backend/index.js';

type Client = ApplicationClient<typeof backend>;

export function App({ client, name }: { client: Client; name: string }) {
  const [board, setBoard] = useState<Board | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  /** Runs a call to the backend and shows its reason when it fails. */
  const attempt = useCallback(async (call: () => Promise<unknown>) => {
    setProblem(null);
    try {
      await call();
    } catch (error) {
      setProblem(error instanceof Error ? error.message : String(error));
    }
  }, []);

  const refresh = useCallback(
    () => attempt(async () => setBoard(await client.backend.query('board'))),
    [attempt, client],
  );

  // The backend publishes a notification when the agent or the user changed the tasks.
  useEffect(() => {
    void refresh();
    const subscription = client.notifications.subscribe((message) => {
      if (message.topic === 'tasks.changed') void refresh();
    });
    return () => subscription.close();
  }, [client, refresh]);

  const conversationId = board?.conversationId ?? null;
  useEffect(() => {
    if (!conversationId) return;
    const chat = mountAgentChat({
      client,
      agentName: 'Planner',
      roomFor: document.body,
      conversation: { address: { bindingId: conversationId, memberAddress: null } },
    });
    chat.open();
    return () => chat.dispose();
  }, [client, conversationId]);

  const run = (call: () => Promise<unknown>) => attempt(async () => {
    await call();
    setBoard(await client.backend.query('board'));
  });

  if (!board) return <main className="page">{problem && <p className="problem">{problem}</p>}</main>;
  return (
    <main className={board.conversationId ? 'page chatting' : 'page'}>
      <header>
        <h1>{name}</h1>
        {board.conversationId && (
          <button type="button" className="plain" onClick={() => run(() => client.backend.command('startOver'))}>Start over</button>
        )}
      </header>
      {board.conversationId
        ? <TaskList
            board={board}
            onDone={(id, done) => run(() => client.backend.command('setDone', { id, done }))}
          />
        : <GoalForm onStart={(goal) => run(() => client.backend.command('start', { goal }))} />}
      {problem && <p className="problem">{problem}</p>}
    </main>
  );
}

function GoalForm({ onStart }: { onStart: (goal: string) => Promise<void> }) {
  const [goal, setGoal] = useState('');
  const [starting, setStarting] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setStarting(true);
    await onStart(goal);
    setStarting(false);
  };
  return (
    <form className="goal" onSubmit={submit}>
      <label htmlFor="goal">What do you want to get done?</label>
      <textarea id="goal" value={goal} onChange={(event) => setGoal(event.target.value)}
        placeholder="Plan a picnic for eight people on Saturday" />
      <button type="submit" disabled={starting || !goal.trim()}>{starting ? 'Starting…' : 'Make a plan'}</button>
    </form>
  );
}

function TaskList({ board, onDone }: {
  board: Board;
  onDone: (id: number, done: boolean) => void;
}) {
  return (
    <section>
      {board.tasks.length === 0 && <p className="quiet">Your tasks appear here.</p>}
      <ul className="tasks">
        {board.tasks.map((task) => (
          <li key={task.id}>
            <label className={task.done ? 'done' : ''}>
              <input type="checkbox" checked={task.done} onChange={(event) => onDone(task.id, event.target.checked)} />
              {task.title}
            </label>
          </li>
        ))}
      </ul>
    </section>
  );
}

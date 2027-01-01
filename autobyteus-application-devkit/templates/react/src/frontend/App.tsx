import { useCallback, useEffect, useState } from 'react';
import type { ApplicationClient } from '@autobyteus/application-frontend-sdk';
import { mountAgentChat } from '@autobyteus/application-frontend-sdk/agent-chat';
import type backend from '../backend/index.js';
import type { Brief } from '../backend/brief-store.js';

export function App({ client, name }: { client: ApplicationClient<typeof backend>; name: string }) {
  const [briefs, setBriefs] = useState<Brief[] | null>(null);
  const [selected, select] = useState<number>(); // undefined: latest, 0: new brief
  const [topic, setTopic] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const brief = selected === undefined ? briefs?.[0] : briefs?.find((item) => item.id === selected);

  const refresh = useCallback(async () => {
    try {
      setBriefs(await client.backend.query('briefs'));
    } catch (error) {
      setProblem(error instanceof Error ? error.message : String(error));
    }
  }, [client]);

  useEffect(() => {
    void refresh();
    const subscription = client.notifications.subscribe((message) => {
      if (message.topic === 'briefs.changed') void refresh();
    });
    return () => subscription.close();
  }, [client, refresh]);

  const bindingId = brief?.conversationId;
  useEffect(() => {
    setConfirmDelete(false);
    if (!bindingId) return;
    const chat = mountAgentChat({
      client, agentName: 'Brief Writer', roomFor: document.body,
      conversation: { address: { bindingId, memberAddress: null } },
    });
    chat.open();
    return () => chat.dispose();
  }, [client, bindingId]);

  const run = async (command: () => Promise<unknown>) => {
    setBusy(true);
    setProblem('');
    try {
      await command();
      await refresh();
    } catch (error) {
      setProblem(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  };

  const start = () => run(async () => {
    const id = await client.backend.command('startBrief', { topic });
    select(id);
    setTopic('');
  });

  return (
    <main className={brief ? 'page chatting' : 'page'}>
      <header><h1>{name}</h1>
        {briefs && briefs.length > 0 && (
          <select aria-label="Your briefs" disabled={busy} value={brief?.id ?? 0}
            onChange={(event) => { select(Number(event.target.value)); setProblem(''); }}>
            <option value="0">+ New brief</option>
            {briefs.map((item) => <option key={item.id} value={item.id}>{item.title || item.topic}</option>)}
          </select>
        )}
      </header>
      {brief ? (
        <article>
          <div className="actions">
            <span className="status">{brief.status}</span>
            {brief.status === 'draft' && !confirmDelete && (
              <button disabled={busy} onClick={() => run(() => client.backend.command('approveBrief', { id: brief.id }))}>Approve</button>
            )}
            {confirmDelete ? <>
              <button className="plain" disabled={busy} onClick={() => setConfirmDelete(false)}>Cancel</button>
              <button className="danger" disabled={busy} onClick={() => run(async () => {
                await client.backend.command('deleteBrief', { id: brief.id });
                select(undefined);
              })}>Delete brief and chat</button>
            </> : <button className="plain" disabled={busy} onClick={() => setConfirmDelete(true)}>Delete</button>}
          </div>
          <h2>{brief.title || brief.topic}</h2>
          <p>{brief.body || 'The writer is preparing your brief…'}</p>
        </article>
      ) : briefs && (
        <form onSubmit={(event) => { event.preventDefault(); void start(); }}>
          <label htmlFor="topic">What should the brief cover?</label>
          <textarea id="topic" placeholder="How can a city garden stay cool in summer?"
            disabled={busy} value={topic} onChange={(event) => setTopic(event.target.value)} />
          <button type="submit" disabled={busy || !topic.trim()}>{busy ? 'Starting…' : 'Write a brief'}</button>
        </form>
      )}
      {problem && <p role="alert">{problem}</p>}
    </main>
  );
}

// A TCP relay between a browser and a test node that can take the network away under real connections (autobyteus-902).
// A browser's own request routing fails a request at once; a lost network does not: the connection stays open and nothing
// comes back. The relay can go silent (bytes are kept or swallowed, connections stay open), lose one answer, or hold one
// request and deliver it later, and it records when the client gave up on each request that was never answered.
import net from 'node:net';

export const startNetworkLossRelay = async ({ targetPort }) => {
  const links = new Set();
  const sockets = new Set();
  /** `{ at, link, event, what }`, for the evidence. Evidence is committed: `what` never holds a query, a header or a body. */
  const events = [];
  let silent = false;
  let rule = null;
  let count = 0;
  const note = (link, event, what = '') => events.push({ at: Date.now(), link: link.id, event, what });
  /** The GraphQL operation, or the method and path without the query: a phone's access token travels in the query. */
  const nameOf = (chunk) => {
    const text = chunk.toString('latin1');
    return /"operationName":"([A-Za-z0-9_]+)"/.exec(text)?.[1] ?? /^(GET|POST|PUT|DELETE|OPTIONS) ([^\s?]+)/.exec(text)?.[0] ?? null;
  };
  const toNode = (link, chunk) => { if (!link.upstream.destroyed) link.upstream.write(chunk); };
  /** The last request of a link that no answer has reached the client for. */
  const unanswered = (link) => link.requests.findLast(request => request.answeredAt === null);

  const server = net.createServer((client) => {
    const link = { id: ++count, client, upstream: net.connect(targetPort, '127.0.0.1'), requests: [], held: [], holdUp: false, dropDown: false, afterAnswer: null, dead: false };
    links.add(link);
    for (const socket of [client, link.upstream]) { sockets.add(socket); socket.on('close', () => sockets.delete(socket)); socket.on('error', () => undefined); }
    client.on('data', (chunk) => {
      const name = nameOf(chunk);
      if (name) { link.requests.push({ name, at: Date.now(), answeredAt: null, givenUpAt: null }); note(link, 'request', name); }
      if (rule && chunk.toString('latin1').includes(rule.match)) {
        const apply = rule.apply;
        rule = null;
        apply(link, chunk);
        return;
      }
      if (silent || link.holdUp || link.dead) { link.held.push(chunk); link.dead = true; return; }
      toNode(link, chunk);
    });
    link.upstream.on('data', (chunk) => {
      if (link.afterAnswer) { const then = link.afterAnswer; link.afterAnswer = null; then(); }
      if (silent || link.dead || link.dropDown) { link.dead = true; note(link, 'answer swallowed', `${chunk.length} bytes`); return; }
      const request = unanswered(link);
      if (request) request.answeredAt = Date.now();
      client.write(chunk);
    });
    client.on('close', () => {
      const request = unanswered(link);
      if (request) { request.givenUpAt = Date.now(); note(link, 'client closed with no answer', `${request.name} after ${request.givenUpAt - request.at} ms`); }
      // A held request stays in flight: it may still reach the node (the network delivers it later).
      if (!link.holdUp) { link.upstream.destroy(); links.delete(link); }
    });
    link.upstream.on('close', () => { if (!link.dead) client.destroy(); });
  });
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });

  const arm = (match, apply) => new Promise((resolve) => { rule = { match, apply: (link, chunk) => { apply(link, chunk); resolve(link); } }; });

  return {
    port: server.address().port,
    events,
    /** Requests the client closed its connection on before any answer, with how long it waited. */
    givenUp: (name, since = 0) => [...events].filter(entry => entry.event === 'client closed with no answer' && entry.at >= since && entry.what.startsWith(`${name} `))
      .map(entry => Number(/after (\d+) ms/.exec(entry.what)[1])),
    openConnections: () => [...sockets].filter(socket => !socket.destroyed).length,
    /** The network goes away before the next request containing `match` reaches the node. */
    cutBefore: match => arm(match, (link, chunk) => { silent = true; link.held.push(chunk); link.dead = true; note(link, 'cut before the node got it'); }),
    /** The node gets that request and answers; the network goes away with the answer. */
    cutAfter: match => arm(match, (link, chunk) => { link.afterAnswer = () => { silent = true; note(link, 'cut after the node acted'); }; toNode(link, chunk); }),
    /** The node gets that request; only its answer never arrives, on a connection that stays open. */
    loseAnswer: match => arm(match, (link, chunk) => { link.dropDown = true; note(link, 'its answer will be lost'); toNode(link, chunk); }),
    /** That request alone stays on the way. `deliver()` lets it reach the node. */
    holdRequest: match => arm(match, (link, chunk) => { link.holdUp = true; link.dead = true; link.held.push(chunk); note(link, 'held on the way'); }),
    deliver: (link) => {
      for (const chunk of link.held.splice(0)) toNode(link, chunk);
      link.holdUp = false;
      link.dropDown = true;
      note(link, 'delivered late');
    },
    /** The network is back. A connection that lost bytes stays dead and silent, as after a real loss: neither side is told. */
    restore: () => {
      silent = false;
      rule = null;
    },
    /** The dead connections are closed at last, as when a phone's system drops them. A browser may send a request again then. */
    dropDead: () => {
      for (const link of [...links]) {
        if (!link.dead || link.holdUp) continue;
        note(link, 'dead connection closed');
        link.held.length = 0;
        link.client.destroy();
        link.upstream.destroy();
        links.delete(link);
      }
    },
    close: async () => {
      for (const socket of sockets) socket.destroy();
      await new Promise(resolve => server.close(resolve));
    },
  };
};

// autobyteus-1002: how a picture in a run's conversation loads. A picture named by a file path is read through the node's
// file route, never by its path as an address, and not at all when another node runs the run; every other address stays.
import { describe, expect, it } from 'vitest';
import { resolveConversationImage } from '../conversationImage';

const HERE = { restBaseUrl: 'http://node.example/rest', onOtherNode: false };
const ELSEWHERE = { ...HERE, onOtherNode: true };
const nodeFile = (encodedPath: string) => ({
  kind: 'managed', fetchUrl: `http://node.example/rest/node-files/content?path=${encodedPath}`, fragment: null,
});

describe('resolveConversationImage', () => {
  it.each([
    ['an absolute path', '/tmp/chart.png', '%2Ftmp%2Fchart.png'],
    ['a path with an encoded space', '/tmp/my%20chart.png', '%2Ftmp%2Fmy%20chart.png'],
    ['a file: address', 'file:///tmp/my%20chart.png', '%2Ftmp%2Fmy%20chart.png'],
    ['a Windows path', 'C:%5CWork%5Cchart.png', 'C%3A%2FWork%2Fchart.png'],
    ['a Windows file: address', 'file:///C:/Work/chart.png', 'C%3A%2FWork%2Fchart.png'],
    ['a path of a type no file viewer knows', '/tmp/chart.avif', '%2Ftmp%2Fchart.avif'],
  ])('reads %s through the node\'s file route', (_name, source, encodedPath) => {
    expect(resolveConversationImage(source, HERE)).toEqual(nodeFile(encodedPath));
  });

  it.each(['/tmp/chart.png', 'file:///tmp/chart.png', 'C:/Work/chart.png'])(
    'reads nothing for %s when another node runs the run', (source) => {
      expect(resolveConversationImage(source, ELSEWHERE)).toEqual({ kind: 'blocked', reason: 'other-node' });
    });

  it.each([
    'https://example.com/chart.png', '//example.com/chart.png', 'data:image/png;base64,AAAA',
    'images/chart.png', './chart.png', 'file://other-host/chart.png', '/tmp/%E0%A4%A.png',
  ])('leaves %s as written, whichever node runs the run', (source) => {
    expect(resolveConversationImage(source, HERE)).toEqual({ kind: 'direct', url: source });
    expect(resolveConversationImage(source, ELSEWHERE)).toEqual({ kind: 'direct', url: source });
  });
});

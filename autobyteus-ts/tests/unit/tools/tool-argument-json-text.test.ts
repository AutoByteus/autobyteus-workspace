import { describe, it, expect } from 'vitest';
import { jsonTextOfType, valueOrJsonText } from '../../../src/tools/tool-argument-json-text.js';

// autobyteus-88: a list or an object written as JSON text is the list or object it spells; the rule
// every parser of a tool's arguments applies first (BaseTool, and the tools' own shared parsers).

describe('jsonTextOfType', () => {
  it('returns the array that array text spells', () => {
    expect(jsonTextOfType('["/a.md","/b.md"]', 'array')).toEqual(['/a.md', '/b.md']);
    expect(jsonTextOfType('[]', 'array')).toEqual([]);
    expect(jsonTextOfType('[{"path":"/a","name":"a"}]', 'array')).toEqual([{ path: '/a', name: 'a' }]);
  });

  it('returns the object that object text spells', () => {
    expect(jsonTextOfType('{"agentPackages":["/p"]}', 'object')).toEqual({ agentPackages: ['/p'] });
    expect(jsonTextOfType('{}', 'object')).toEqual({});
  });

  it('ignores whitespace around the text', () => {
    expect(jsonTextOfType('\n  ["a"]\n', 'array')).toEqual(['a']);
    expect(jsonTextOfType(' {"a":1} ', 'object')).toEqual({ a: 1 });
  });

  it.each([
    ['empty text', ''],
    ['blank text', '   '],
    ['text that is not JSON', 'not json'],
    ['a bare path', '/a.md'],
    ['unfinished JSON', '["/a.md"'],
    ['JSON text of a string', '"a.md"'],
    ['JSON text of a number', '7'],
    ['JSON text of true', 'true'],
    ['JSON text of null', 'null']
  ])('returns nothing for %s, for an array and for an object', (_label, text) => {
    expect(jsonTextOfType(text, 'array')).toBeUndefined();
    expect(jsonTextOfType(text, 'object')).toBeUndefined();
  });

  it('returns nothing for JSON of the other type', () => {
    expect(jsonTextOfType('{}', 'array')).toBeUndefined();
    expect(jsonTextOfType('{"a":1}', 'array')).toBeUndefined();
    expect(jsonTextOfType('[1]', 'object')).toBeUndefined();
    expect(jsonTextOfType('[]', 'object')).toBeUndefined();
  });
});

describe('valueOrJsonText', () => {
  it('replaces text that is JSON of the type with what it spells', () => {
    expect(valueOrJsonText('["a"]', 'array')).toEqual(['a']);
    expect(valueOrJsonText('{"a":1}', 'object')).toEqual({ a: 1 });
  });

  it('keeps text that is not JSON of the type, so the caller\'s own checks refuse it', () => {
    expect(valueOrJsonText('', 'array')).toBe('');
    expect(valueOrJsonText('a.md', 'array')).toBe('a.md');
    expect(valueOrJsonText('{}', 'array')).toBe('{}');
    expect(valueOrJsonText('[1]', 'object')).toBe('[1]');
  });

  it('keeps every value that is not text', () => {
    const list = ['a'];
    const object = { a: 1 };
    expect(valueOrJsonText(list, 'array')).toBe(list);
    expect(valueOrJsonText(object, 'object')).toBe(object);
    expect(valueOrJsonText(undefined, 'array')).toBeUndefined();
    expect(valueOrJsonText(null, 'object')).toBeNull();
    expect(valueOrJsonText(7, 'array')).toBe(7);
  });
});

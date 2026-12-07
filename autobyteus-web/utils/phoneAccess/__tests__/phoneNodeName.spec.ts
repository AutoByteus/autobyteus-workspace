import { describe, expect, it } from 'vitest';
import { isAddressLikeName, phoneFacingNodeName } from '../phoneNodeName';

describe('isAddressLikeName', () => {
  it('is true for a bare IPv4 address, with or without a port', () => {
    expect(isAddressLikeName('192.168.2.40')).toBe(true);
    expect(isAddressLikeName('192.168.2.40:8001')).toBe(true);
  });

  it('is true for localhost, with or without a port', () => {
    expect(isAddressLikeName('localhost')).toBe(true);
    expect(isAddressLikeName('localhost:8001')).toBe(true);
  });

  it('is true for anything containing ://', () => {
    expect(isAddressLikeName('http://localhost:8001')).toBe(true);
    expect(isAddressLikeName('https://normymac.tailabcd.ts.net')).toBe(true);
  });

  it('is true for a bracketed or colon-containing IPv6 literal, with or without a port', () => {
    expect(isAddressLikeName('[::1]:8000')).toBe(true);
    expect(isAddressLikeName('[::1]')).toBe(true);
  });

  it('is false for a plain chosen name', () => {
    expect(isAddressLikeName('Office')).toBe(false);
    expect(isAddressLikeName('normymac-1')).toBe(false);
  });
});

describe('phoneFacingNodeName', () => {
  it('embedded: the computer name, or else the registry name, unchanged either way the registry name looks', () => {
    expect(phoneFacingNodeName({
      kind: 'embedded',
      registryName: 'anything',
      nodePort: 29695,
      targetNetwork: { computerName: 'NormyMac', runsInContainer: false },
      hostComputerName: null,
    })).toBe('NormyMac');
    expect(phoneFacingNodeName({
      kind: 'embedded',
      registryName: 'My Desktop',
      nodePort: 29695,
      targetNetwork: null,
      hostComputerName: null,
    })).toBe('My Desktop');
  });

  it('local_container, registry name not address-like: the registry name', () => {
    expect(phoneFacingNodeName({
      kind: 'local_container',
      registryName: 'Office',
      nodePort: 8001,
      targetNetwork: { computerName: 'ignored', runsInContainer: true },
      hostComputerName: 'NormyMac',
    })).toBe('Office');
  });

  it('local_container, registry name address-like: "<hostComputerName> — Docker <nodePort>"; without a host computer name, "Docker <nodePort>"', () => {
    expect(phoneFacingNodeName({
      kind: 'local_container',
      registryName: 'http://localhost:8001',
      nodePort: 8001,
      targetNetwork: { computerName: 'ignored', runsInContainer: true },
      hostComputerName: 'NormyMac',
    })).toBe('NormyMac — Docker 8001');
    expect(phoneFacingNodeName({
      kind: 'local_container',
      registryName: 'http://localhost:8001',
      nodePort: 8001,
      targetNetwork: { computerName: 'ignored', runsInContainer: true },
      hostComputerName: null,
    })).toBe('Docker 8001');
  });

  it('remote (not in a container), registry name not address-like: the registry name', () => {
    expect(phoneFacingNodeName({
      kind: 'remote',
      registryName: 'Studio',
      nodePort: 29695,
      targetNetwork: { computerName: 'Studio', runsInContainer: false },
      hostComputerName: null,
    })).toBe('Studio');
  });

  it('remote (not in a container), registry name address-like: the target computer\'s name', () => {
    expect(phoneFacingNodeName({
      kind: 'remote',
      registryName: '192.168.2.40',
      nodePort: 29695,
      targetNetwork: { computerName: 'Studio', runsInContainer: false },
      hostComputerName: null,
    })).toBe('Studio');
  });

  it('remote in a container, registry name address-like: "Docker <nodePort>" (a container ID is not a name)', () => {
    expect(phoneFacingNodeName({
      kind: 'remote',
      registryName: 'http://100.87.168.124:8001',
      nodePort: 8001,
      targetNetwork: { computerName: 'c8f3a1b2', runsInContainer: true },
      hostComputerName: null,
    })).toBe('Docker 8001');
  });

  it('remote (not in a container), registry name address-like, an empty target computer name: the registry name', () => {
    expect(phoneFacingNodeName({
      kind: 'remote',
      registryName: '192.168.2.40',
      nodePort: 29695,
      targetNetwork: { computerName: '', runsInContainer: false },
      hostComputerName: null,
    })).toBe('192.168.2.40');
  });

  it('remote in a container, registry name not address-like: the registry name', () => {
    expect(phoneFacingNodeName({
      kind: 'remote',
      registryName: 'Office Docker',
      nodePort: 8001,
      targetNetwork: { computerName: 'c8f3a1b2', runsInContainer: true },
      hostComputerName: null,
    })).toBe('Office Docker');
  });

  it('the network report could not be read (targetNetwork null): the registry name, as today', () => {
    expect(phoneFacingNodeName({
      kind: 'remote',
      registryName: '192.168.2.40',
      nodePort: 29695,
      targetNetwork: null,
      hostComputerName: null,
    })).toBe('192.168.2.40');
  });
});

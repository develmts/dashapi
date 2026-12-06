import { deepStrictEqual } from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { CONFIG } from '../src/config.js';
import { mapToStorageLayout } from '../src/data/storage/static.js';
import {
  TEST_CASE_14,
  TEST_CASE_15,
  TEST_CASE_16,
  TEST_CASE_17,
  TEST_CASE_18,
  TEST_CASE_19,
  TEST_CASE_20,
  TEST_CASE_21,
  TEST_CASE_22,
  TEST_CASE_23,
  TEST_CASE_24,
  TEST_CASE_25,
  TEST_CASE_26,
  TestCase,
} from './test-cases.js';

const toStorageInp = (inp: TestCase) =>
  [inp.disks, inp.blocks, inp.sizes] as const;

describe('Static Info', () => {
  beforeEach(() => {
    CONFIG.running_in_docker = true;
    CONFIG.fs_device_filter = [];
  });

  describe('Storage', () => {
    it('Test Case 14', () => {
      const output = mapToStorageLayout(false, ...toStorageInp(TEST_CASE_14));
      deepStrictEqual(output, TEST_CASE_14.layout);
    });
    it('Test Case 15', () => {
      CONFIG.running_in_docker = false;
      const output = mapToStorageLayout(true, ...toStorageInp(TEST_CASE_15));
      deepStrictEqual(output, TEST_CASE_15.layout);
    });
    it('Test Case 16', () => {
      CONFIG.running_in_docker = false;
      const output = mapToStorageLayout(true, ...toStorageInp(TEST_CASE_16));
      deepStrictEqual(output, TEST_CASE_16.layout);
    });
    it('Test Case 17', () => {
      const output = mapToStorageLayout(false, ...toStorageInp(TEST_CASE_17));
      deepStrictEqual(output, TEST_CASE_17.layout);
    });
    it('Test Case 18', () => {
      const output = mapToStorageLayout(false, ...toStorageInp(TEST_CASE_18));
      deepStrictEqual(output, TEST_CASE_18.layout);
    });
    it('Test Case 19', () => {
      CONFIG.fs_device_filter = ['sda'];
      const output = mapToStorageLayout(false, ...toStorageInp(TEST_CASE_19));
      deepStrictEqual(output, TEST_CASE_19.layout);
    });
    it('Test Case 20', () => {
      const output = mapToStorageLayout(false, ...toStorageInp(TEST_CASE_20));
      deepStrictEqual(output, TEST_CASE_20.layout);
    });
    it('Test Case 21', () => {
      const output = mapToStorageLayout(false, ...toStorageInp(TEST_CASE_21));
      deepStrictEqual(output, TEST_CASE_21.layout);
    });
    it('Test Case 22', () => {
      CONFIG.fs_device_filter = ['sda', 'sdb', 'sdd'];
      const output = mapToStorageLayout(false, ...toStorageInp(TEST_CASE_22));
      deepStrictEqual(output, TEST_CASE_22.layout);
    });
    it('Test Case 23', () => {
      const output = mapToStorageLayout(false, ...toStorageInp(TEST_CASE_23));
      deepStrictEqual(output, TEST_CASE_23.layout);
    });
    it('Test Case 24', () => {
      const output = mapToStorageLayout(false, ...toStorageInp(TEST_CASE_24));
      deepStrictEqual(output, TEST_CASE_24.layout);
    });
    it('Test Case 25', () => {
      const output = mapToStorageLayout(false, ...toStorageInp(TEST_CASE_25));
      deepStrictEqual(output, TEST_CASE_25.layout);
    });
    it('Test Case 26', () => {
      const output = mapToStorageLayout(false, ...toStorageInp(TEST_CASE_26));
      deepStrictEqual(output, TEST_CASE_26.layout);
    });
  });
});

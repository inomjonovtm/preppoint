/** Kontent v2: rasmiy formatdagi mocklar va daraja bo'yicha mashqlar (SAT RW + Math mocklari mergeSat bilan birlashadi). */
import type { SeedTest } from '../types';
import diagnostics from './diagnostics';
import cefrMock from './cefrMock';
import cefrPractice from './cefrPractice';
import cefrPracticeListening from './cefrPracticeListening';
import cefrPracticeReading from './cefrPracticeReading';
import ieltsMock from './ieltsMock';
import ieltsPractice from './ieltsPractice';
import satMockMath from './satMockMath';
import satMockRw from './satMockRw';
import satPracticeMath from './satPracticeMath';
import satPracticeRw from './satPracticeRw';

export const V2_TESTS: SeedTest[] = [
  ...diagnostics,
  ...cefrMock,
  ...cefrPractice,
  ...cefrPracticeListening,
  ...cefrPracticeReading,
  ...ieltsMock,
  ...ieltsPractice,
  ...satMockMath,
  ...satMockRw,
  ...satPracticeMath,
  ...satPracticeRw,
];

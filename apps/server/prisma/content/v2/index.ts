/** Kontent v2: rasmiy formatdagi mocklar va daraja bo'yicha mashqlar (SAT RW + Math mocklari mergeSat bilan birlashadi). */
import type { SeedTest } from '../types';
import diagnostics from './diagnostics';
import cefrMock from './cefrMock';
import cefrPractice from './cefrPractice';
import cefrPracticeListening from './cefrPracticeListening';
import cefrPracticeReading from './cefrPracticeReading';
import ieltsMock from './ieltsMock';
import ieltsPractice from './ieltsPractice';
import milliyBioMock from './milliyBioMock';
import milliyBioPractice1 from './milliyBioPractice1';
import milliyBioPractice2 from './milliyBioPractice2';
import milliyChemMock from './milliyChemMock';
import milliyChemPractice1 from './milliyChemPractice1';
import milliyChemPractice2 from './milliyChemPractice2';
import milliyGeoMock from './milliyGeoMock';
import milliyGeoPractice from './milliyGeoPractice';
import milliyLawMock from './milliyLawMock';
import milliyLawPractice1 from './milliyLawPractice1';
import milliyLawPractice2 from './milliyLawPractice2';
import milliyMathMock from './milliyMathMock';
import milliyMathPractice1 from './milliyMathPractice1';
import milliyMathPractice2 from './milliyMathPractice2';
import milliyOnaMock from './milliyOnaMock';
import milliyOnaPractice1 from './milliyOnaPractice1';
import milliyOnaPractice2 from './milliyOnaPractice2';
import milliyPhysicsMock from './milliyPhysicsMock';
import milliyPhysicsPractice1 from './milliyPhysicsPractice1';
import milliyPhysicsPractice2 from './milliyPhysicsPractice2';
import milliyRusMock from './milliyRusMock';
import milliyRusPractice from './milliyRusPractice';
import milliyTarixMock from './milliyTarixMock';
import milliyTarixPractice1 from './milliyTarixPractice1';
import milliyTarixPractice2 from './milliyTarixPractice2';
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
  ...milliyBioMock,
  ...milliyBioPractice1,
  ...milliyBioPractice2,
  ...milliyChemMock,
  ...milliyChemPractice1,
  ...milliyChemPractice2,
  ...milliyGeoMock,
  ...milliyGeoPractice,
  ...milliyLawMock,
  ...milliyLawPractice1,
  ...milliyLawPractice2,
  ...milliyMathMock,
  ...milliyMathPractice1,
  ...milliyMathPractice2,
  ...milliyOnaMock,
  ...milliyOnaPractice1,
  ...milliyOnaPractice2,
  ...milliyPhysicsMock,
  ...milliyPhysicsPractice1,
  ...milliyPhysicsPractice2,
  ...milliyRusMock,
  ...milliyRusPractice,
  ...milliyTarixMock,
  ...milliyTarixPractice1,
  ...milliyTarixPractice2,
  ...satMockMath,
  ...satMockRw,
  ...satPracticeMath,
  ...satPracticeRw,
];

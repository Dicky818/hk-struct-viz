import type { BeamInputs } from '../types/structural';

export interface TextbookClauseRef {
  code: string;
  clause: string;
  descZh: string;
  descEn: string;
  pdfUrl?: string;
}

export interface TextbookEquation {
  eqNo: string;
  labelZh: string;
  labelEn: string;
  latex: string;
  typst: string;
}

export interface TextbookCallout {
  kind: 'principle' | 'cop' | 'caution';
  titleZh: string;
  titleEn: string;
  bodyZh: string;
  bodyEn: string;
  clauseRef?: string;
  pdfUrl?: string;
}

export interface TextbookTable {
  captionZh: string;
  captionEn: string;
  headers: string[];
  rows: string[][];
}

export interface TextbookSection {
  id: string;
  headingZh: string;
  headingEn: string;
  paragraphsZh: string[];
  paragraphsEn: string[];
  equations?: TextbookEquation[];
  callouts?: TextbookCallout[];
  tables?: TextbookTable[];
}

export type TextbookDiagramId =
  | 'stress-block'
  | 'flanged-beam'
  | 'continuous-tbeam-abcd'
  | 'shear-truss'
  | 'column-interaction'
  | 'prestressed-concept';

export interface TextbookChapter {
  id: string;
  number: string;
  partZh: string;
  partEn: string;
  titleZh: string;
  titleEn: string;
  subtitleZh: string;
  subtitleEn: string;
  learningObjectivesZh: string[];
  learningObjectivesEn: string[];
  keyClauses: TextbookClauseRef[];
  diagramId?: TextbookDiagramId;
  diagramCaptionZh?: string;
  diagramCaptionEn?: string;
  sections: TextbookSection[];
  exampleIds?: string[];
  elementKey?: 'beam' | 'column' | 'slab' | 'wall' | 'staircase' | 'pad-footing' | 'pile-cap' | 'project';
}

export interface ContinuousTBeamCaseStudy {
  id: string;
  titleZh: string;
  titleEn: string;
  sourceNote: string;
  problemZh: string;
  problemEn: string;
  givenSummary: { label: string; value: string }[];
  steps: {
    stepNo: string;
    headingZh: string;
    headingEn: string;
    summaryZh: string;
    summaryEn: string;
    latex: string;
    typst: string;
    resultBadge: string;
  }[];
  loadableBeamInputs: BeamInputs;
}

export interface BdCodePublication {
  no: number;
  category:
    | 'Structure'
    | 'Site and Building Works'
    | 'Planning and Construction'
    | 'Miscellaneous'
    | 'Guidelines';
  categoryZh: string;
  title: string;
  edition: string;
  codeId: string;
  url: string;
  scopeZh: string;
}

export interface CeddGeoguideItem {
  no: number;
  title: string;
  edition: string;
  url: string;
  scopeZh: string;
}

export interface RebarTablesData {
  sourceNote: string;
  barDiasMm: number[];
  barCounts: number[];
  barCountAreasMm2: Record<string, number[]>;
  spacingsMm: number[];
  barSpacingAreasMm2PerM: Record<string, number[]>;
  linkDiasMm: number[];
  linkSpacingsMm: number[];
  linkTwoLegAsvOverSv: Record<string, number[]>;
}

export interface SanityRuleItem {
  no: string;
  titleZh: string;
  titleEn: string;
  formulaLatex: string;
  formulaTypst: string;
  guidanceZh: string;
  guidanceEn: string;
}

export interface TextbookData {
  meta: {
    bookTitleZh: string;
    bookTitleEn: string;
    subtitleZh: string;
    subtitleEn: string;
    editionNoteZh: string;
    editionNoteEn: string;
    academicSources: string[];
  };
  chapters: TextbookChapter[];
  continuousTBeamCaseStudy: ContinuousTBeamCaseStudy;
  bdCodesCatalogue: BdCodePublication[];
  ceddGeoguides: CeddGeoguideItem[];
  rebarTables: RebarTablesData;
  sanityRules: SanityRuleItem[];
}

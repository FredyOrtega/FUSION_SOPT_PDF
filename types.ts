export interface PdfFile {
  id: string;
  file: File;
  name: string;
  previewUrl?: string;
}

export interface PdfGroup {
  id: string;
  name: string; // The base name (prefix)
  files: PdfFile[];
  status: 'idle' | 'merging' | 'success' | 'error';
  suggestedName?: string;
  isAnalyzing?: boolean;
}

export enum MergeStatus {
  IDLE = 'IDLE',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  ERROR = 'ERROR'
}
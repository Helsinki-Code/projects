export interface Keyword {
  id: string;
  keyword: string;
  type: 'Primary' | 'Secondary' | 'Question' | 'Long Tail' | 'LSI';
  volume: number;
  difficulty: number;
}

export interface Image {
  prompt: string;
  alt: string;
  url?: string;
}

export interface DataVisualization {
  title: string;
  type: 'bar' | 'line' | 'pie';
  dataKey: string;
  categoryKey: string;
  data: { [key: string]: string | number }[];
}

export interface Article {
  title: string;
  metaDescription: string;
  content: string;
  featuredImage: Image;
  inlineImages: Image[];
  dataVisualizations: DataVisualization[];
  keyword: string;
}

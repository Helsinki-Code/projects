import { ArticleGenerator } from "./ArticleGenerator";

interface KeywordObject {
  id: string;
  keyword: string;
  type?: string;
  search_volume?: number | null;
  difficulty?: number | null;
  cpc?: number | null;
  competition_level?: string | null;
}

interface ArticleGeneratorWrapperProps {
  selectedKeywords: KeywordObject[];
  userId: string;
  userCredits: number;
  onCreditsUsed: () => void;
  onGenerationComplete: () => void;
}

// Simplified wrapper - Firebase ArticleGenerator handles everything internally
export function ArticleGeneratorWrapper(props: ArticleGeneratorWrapperProps) {
  return <ArticleGenerator {...props} />;
}
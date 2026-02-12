
export enum AppStep {
  INITIAL = 'INITIAL',
  AUDIENCE = 'AUDIENCE',
  STRUCTURE = 'STRUCTURE',
  STYLE = 'STYLE',
  IMAGE_POLICY = 'IMAGE_POLICY',
  CONTENT_PREVIEW = 'CONTENT_PREVIEW',
  GENERATING_IMAGES = 'GENERATING_IMAGES',
  FINAL = 'FINAL'
}

export enum AudienceType {
  CHILDREN = '어린이',
  YOUTH = '청소년',
  YOUNG_ADULT = '청년',
  ADULT = '장년'
}

export enum PresentationStyle {
  STEVE_JOBS = 'Steve Jobs – One More Thing',
  TOSS_BLUE = 'TOSS BLUE',
  KINFOLK = 'THE KINFOLK SERIF',
  BENTO = 'BENTO BOLD',
  BRUTALISM = 'NEO-BRUTALISM',
  MAGAZINE = 'CLASSIC MAGAZINE',
  CONSULTANT = 'Consultant'
}

export enum ImagePolicy {
  AI_GENERATED = 'AI 직접 생성 (스타일 맞춤)',
  BG_ONLY = '배경만 사용'
}

export interface SlideContent {
  id: number;
  type: 1 | 2; // 1: Title+Desc, 2: Title+Subtitles
  title: string;
  description?: string;
  subtitles?: { subtitle: string; desc: string }[];
  imagePrompt?: string;
  imageUrl?: string;
}

export interface AppState {
  step: AppStep;
  sourceText: string;
  audience?: AudienceType;
  slideCount: number;
  style?: PresentationStyle;
  imagePolicy?: ImagePolicy;
  slides: SlideContent[];
  loading: boolean;
  progressMessage: string;
}

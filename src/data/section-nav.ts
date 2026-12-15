import { chapters, type ChapterId } from "@/data/chapters";

export const sectionNavItems = chapters.map((chapter) => ({
  id: chapter.id,
  labelKey: chapter.navLabelKey,
}));

export type SectionNavId = ChapterId;

import type { Metadata } from "next";
import { shareMetadata } from "@/lib/share";
import { SubjectsView } from "@/components/art-views";
import { getAllPosts } from "@/lib/mdx";
import { SUBJECTS } from "@/lib/subjects";

export const metadata: Metadata = shareMetadata("/categories/", "สาขาศิลปะ", "คำจำกัดความ ประเภท เทคนิค และเครื่องมือของแต่ละสาขาศิลปะ");

// Pre-rendered: each field card shows how many posts it has (tagged with the field's name).
export default async function CategoriesPage() {
  return <SubjectsView subjects={SUBJECTS} posts={await getAllPosts()} />;
}

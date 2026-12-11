import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import {
  ArticleHeader, EmptyState, EntryList, Pager, Prose, Reader, ReaderFoot, ReaderHead, ReaderTop, TableScroll, TagFilter,
  formatDate, neighbours, type Entry, type PagerLink,
} from "@/components/reader-shell";
import type { Post } from "@/lib/mdx";
import type { Subject } from "@/lib/subjects";

// The art notebook on the Reader shell. The content is Thai, so the site is Thai-first (<html lang="th">);
// the shell's own hub links stay in English. Route files stay thin; these views take plain data.

export const SITE = "https://artblog.bookchaowalit.com";
const SOURCE = "https://github.com/bookchaowalit-website/content-artblog-web";

type Section = "home" | "posts" | "subjects" | "about";

export function ArtFrame({ current, children }: { current: Section; children: ReactNode }) {
  return (
    <Reader>
      <ReaderTop
        name="Creative Arts Knowledge"
        tagline="สมุดโน้ตศิลปะ"
        links={[
          { href: "/posts/", label: "บทความ", current: current === "posts" },
          { href: "/categories/", label: "สาขาศิลปะ", current: current === "subjects" },
          { href: "/about/", label: "เกี่ยวกับ", current: current === "about" },
        ]}
      />
      <main id="main" className="rs-main">{children}</main>
      <ReaderFoot source={SOURCE} note="บทความและหน้าสาขาเขียนเป็นไฟล์ในรีโพสาธารณะ ไม่มีระบบสมาชิก แต่หน้าเว็บส่งรายงานข้อผิดพลาดทางเทคนิคไปที่ Sentry" />
    </Reader>
  );
}

/** The MDX components for post and subject bodies: one h1 per page, tables scroll inside themselves, inline <Meta> is dropped. */
export const mdxComponents = {
  Meta: () => null,
  h1: (props: ComponentProps<"h2">) => <h2 {...props} />,
  table: (props: ComponentProps<"table">) => <TableScroll label="ตาราง"><table {...props} /></TableScroll>,
  pre: (props: ComponentProps<"pre">) => <pre tabIndex={0} {...props} />,
};

/** "5 min" → "อ่าน 5 นาที"; anything else is shown as written. */
export const readTime = (value: string) => value.replace(/^(\d+)\s*min$/, "อ่าน $1 นาที");

export const postEntry = (post: Post, tag = ""): Entry => ({ href: `/posts/${post.slug}/${tag ? `?${new URLSearchParams({ tag })}` : ""}`, title: post.title, summary: post.summary, date: post.date, meta: [readTime(post.readTime)], tags: post.tags });
/** A field's articles: the posts tagged with its name (case-insensitive), e.g. the tag "Illustration" for the field Illustration. */
export const postsInField = (posts: Post[], subject: Subject) => posts.filter((post) => post.tags.some((tag) => tag.trim().toLowerCase() === subject.title.toLowerCase()));

const postsHref = (tag = "") => (tag ? `/posts/?${new URLSearchParams({ tag })}` : "/posts/");

/**
 * Field cards with their article count. A field with no articles is not a link (its page has no articles to
 * show yet), and says so: "ยังไม่มีบทความ".
 */
export function FieldCards({ posts, subjects, headingLevel = 2 }: { posts: Post[]; subjects: Subject[]; headingLevel?: 2 | 3 }) {
  const Heading = headingLevel === 3 ? "h3" : "h2";
  return (
    <ul className="rs-list" role="list" data-layout="cards">
      {subjects.map((subject) => {
        const count = postsInField(posts, subject).length;
        return (
          <li key={subject.id}>
            <article className="rs-entry art-field" data-empty={count === 0 ? "true" : undefined}>
              <Heading>{count > 0 ? <a className="rs-entry-link" href={`/arts/${subject.id}/`}>{subject.title}</a> : subject.title}</Heading>
              <p className="rs-entry-meta">{count > 0 ? `${count} บทความ` : "ยังไม่มีบทความ"}</p>
              <p className="rs-entry-summary">{subject.definition}</p>
            </article>
          </li>
        );
      })}
    </ul>
  );
}

/** The newest post, large, beside the home hero (desktop) so the first screen is not empty. */
function FeaturedPost({ post }: { post: Post }) {
  return (
    <article className="rs-entry art-featured" aria-labelledby="featured-title">
      <h2 id="featured-title"><a className="rs-entry-link" href={postEntry(post).href}>{post.title}</a></h2>
      <p className="rs-entry-meta"><time dateTime={post.date}>{formatDate(post.date)}</time> · {readTime(post.readTime)}</p>
      <p className="rs-entry-summary">{post.summary}</p>
    </article>
  );
}

export function HomeView({ posts, subjects }: { posts: Post[]; subjects: Subject[] }) {
  // posts are newest first: the first one is featured in the hero, the next three are listed below it.
  const [featured, ...others] = posts;
  const recent = others.slice(0, 3);
  return (
    <ArtFrame current="home">
      <div className="art-hero">
        <ReaderHead
          eyebrow="สมุดโน้ตศิลปะและงานสร้างสรรค์"
          title="ดัชนีความรู้เรื่องศิลปะและการลงมือทำ"
          lede="คำจำกัดความ เทคนิค และโน้ตสั้น ๆ สำหรับคนที่อยากมองให้ละเอียดขึ้นและสร้างงานอย่างตั้งใจ"
        >
          {posts.length > 0 ? <Link className="rs-button" href="/posts/">อ่านบทความทั้งหมด ({posts.length})</Link> : null}
          <Link className="rs-plain" href="/categories/">ดูสาขาศิลปะ</Link>
        </ReaderHead>
        {featured ? <FeaturedPost post={featured} /> : null}
      </div>
      {posts.length === 0 ? (
        <section aria-labelledby="latest">
          <div className="rs-section-head"><h2 id="latest">บทความล่าสุด</h2></div>
          <EmptyState headingLevel={3} title="ยังไม่มีบทความ">บทความใหม่จะแสดงที่นี่เมื่อเผยแพร่</EmptyState>
        </section>
      ) : recent.length > 0 ? (
        <section aria-labelledby="latest">
          <div className="rs-section-head"><h2 id="latest">บทความล่าสุดอื่น ๆ</h2>{posts.length > 4 ? <Link href="/posts/">ทั้งหมด</Link> : null}</div>
          <EntryList headingLevel={3} entries={recent.map((post) => postEntry(post))} />
        </section>
      ) : null}
      <section aria-labelledby="subjects">
        <div className="rs-section-head"><h2 id="subjects">สาขาศิลปะ</h2><Link href="/categories/">ทั้งหมด</Link></div>
        {subjects.length === 0 ? (
          <EmptyState headingLevel={3} title="ยังไม่มีหน้าสาขา" />
        ) : (
          <FieldCards posts={posts} subjects={subjects} headingLevel={3} />
        )}
      </section>
    </ArtFrame>
  );
}

/** All posts, newest first, with tag chips (?tag=). */
export function PostsView({ posts, tag = "" }: { posts: Post[]; tag?: string }) {
  const tags = [...new Set(posts.flatMap((post) => post.tags))].sort((a, b) => a.localeCompare(b));
  const current = tags.includes(tag) ? tag : "";
  const shown = current ? posts.filter((post) => post.tags.includes(current)) : posts;
  return (
    <ArtFrame current="posts">
      <ReaderHead title="บทความ" lede="โน้ตเรื่องการมอง การจัดวาง และการลงมือสร้างงาน เรียงจากใหม่ไปเก่า" />
      {posts.length === 0 ? (
        <EmptyState title="ยังไม่มีบทความ">บทความใหม่จะแสดงที่นี่เมื่อเผยแพร่</EmptyState>
      ) : (
        <>
          <div className="rs-toolbar">
            <TagFilter
              label="กรองตามหัวข้อ"
              options={[{ label: "ทั้งหมด", href: postsHref(), current: !current, count: posts.length }, ...tags.map((t) => ({ label: t, href: postsHref(t), current: t === current, count: posts.filter((post) => post.tags.includes(t)).length }))]}
            />
            <p className="rs-count" role="status">{current ? `แสดง ${shown.length} จาก ${posts.length} บทความ ในหัวข้อ “${current}”` : `${posts.length} บทความ`}</p>
          </div>
          <EntryList entries={shown.map((post) => postEntry(post, current))} />
        </>
      )}
    </ArtFrame>
  );
}

/** A post. Opened from a tag (?tag=), Back returns to that tag and previous / next stay inside it. */
export function PostView({ post, posts, tag = "", children }: { post: Post; posts: Post[]; tag?: string; children: ReactNode }) {
  const current = post.tags.includes(tag) ? tag : "";
  const list = current ? posts.filter((p) => p.tags.includes(current)) : posts;
  const { previous, next } = neighbours(list, list.findIndex((p) => p.slug === post.slug));
  const link = (p: Post | undefined, label: string): PagerLink | undefined => (p ? { href: postEntry(p, current).href, title: p.title, label } : undefined);
  return (
    <ArtFrame current="posts">
      <article className="rs-article">
        <ArticleHeader back={current ? { href: postsHref(current), label: `หัวข้อ “${current}”` } : { href: "/posts/", label: "บทความทั้งหมด" }} tags={post.tags} title={post.title} lede={post.summary} date={post.date} meta={[readTime(post.readTime), post.author]} />
        <Prose>{children}</Prose>
        <Pager previous={link(previous, "ก่อนหน้า")} next={link(next, "ถัดไป")} label="บทความอื่น" />
      </article>
    </ArtFrame>
  );
}

export function SubjectsView({ subjects, posts = [] }: { subjects: Subject[]; posts?: Post[] }) {
  return (
    <ArtFrame current="subjects">
      <ReaderHead title="สาขาศิลปะและงานสร้างสรรค์" lede="แต่ละสาขามีคำจำกัดความ ประเภท เทคนิค และเครื่องมือที่ควรรู้" />
      {subjects.length === 0 ? (
        <EmptyState title="ยังไม่มีหน้าสาขา" />
      ) : (
        <>
          <p className="rs-count" role="status">{subjects.length} สาขา</p>
          <FieldCards posts={posts} subjects={subjects} />
        </>
      )}
    </ArtFrame>
  );
}

export function SubjectView({ subject, subjects, children }: { subject: Subject; subjects: Subject[]; children: ReactNode }) {
  const { previous, next } = neighbours(subjects, subjects.findIndex((s) => s.id === subject.id));
  const link = (s: Subject | undefined, label: string): PagerLink | undefined => (s ? { href: `/arts/${s.id}/`, title: s.title, label } : undefined);
  return (
    <ArtFrame current="subjects">
      <article className="rs-article">
        <ArticleHeader back={{ href: "/categories/", label: "สาขาศิลปะทั้งหมด" }} title={subject.title} lede={subject.definition} meta={[subject.description]} />
        <Prose>{children}</Prose>
        <Pager previous={link(previous, "ก่อนหน้า")} next={link(next, "ถัดไป")} label="สาขาอื่น" />
      </article>
    </ArtFrame>
  );
}

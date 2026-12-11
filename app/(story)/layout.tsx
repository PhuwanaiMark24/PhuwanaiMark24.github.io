import {
  caveat,
  instrumentSerif,
  specialElite,
} from "@/components/story/fonts";

// Layout for every route inside the (story) group. The group name in
// parentheses is not part of the URL. It only shares this layout.
export default function StoryLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div
      className={`${instrumentSerif.variable} ${specialElite.variable} ${caveat.variable}`}
    >
      {children}
    </div>
  );
}

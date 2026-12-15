import Button from "@/components/ui/Button";

type HouseFallbackProps = {
  // "loading": the check or the 3D code is still on its way.
  // "none": this device cannot run the house.
  state: "loading" | "none";
};

// What the visitor sees instead of the 3D house. It has no hooks, so the server
// renders it too: the link to the plain page is already in the HTML before any
// script runs, and keyboard and no-JS visitors are never stuck. The links are
// plain <a> tags (Button with href).
export default function HouseFallback({ state }: HouseFallbackProps) {
  return (
    <div className="flex h-dvh w-full flex-col items-start justify-center gap-4 bg-bg p-6">
      <p role="status" className="text-text">
        {state === "none"
          ? "The house cannot run on this device. The plain page has the same content."
          : "Loading the house"}
      </p>
      <div className="flex flex-wrap gap-4">
        <Button href="/details">Open the plain page</Button>
        {state === "none" && (
          <Button href="/story" variant="secondary">
            Watch the story
          </Button>
        )}
      </div>
    </div>
  );
}

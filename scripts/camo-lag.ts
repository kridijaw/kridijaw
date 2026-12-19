import { setTimeout as sleep } from "node:timers/promises";

const card = new URL("https://gh.kridi.dev/card/activity.svg");
const interval = 2;
const timeout = 900;

// GitHub's Markdown API rewrites image URLs to the same Camo URL the profile page uses.
async function camoUrl(image: string): Promise<string> {
  const response = await fetch("https://api.github.com/markdown", {
    method: "POST",
    headers: { Accept: "application/vnd.github+json", "User-Agent": "github-profile-camo-lag" },
    body: JSON.stringify({ text: `![](${image})` }),
  });
  if (!response.ok) throw new Error(`Markdown API answered ${response.status}`);
  const match = (await response.text()).match(
    /src="(https:\/\/camo\.githubusercontent\.com\/[^"]+)"/,
  );
  if (!match?.[1]) throw new Error("No Camo URL in the rendered Markdown");
  return match[1];
}

async function readLag(url: string): Promise<number | null> {
  const response = await fetch(url);
  const match = (await response.text()).match(/data-lag="(\d+)"/);
  return match?.[1] ? Number(match[1]) : null;
}

const camo = await camoUrl(card.href);
console.log(`camo: ${camo}`);
console.log(`camo shows lag ${await readLag(camo)}`);

const bump = await fetch(new URL("/card/lag", card), { method: "POST" });
if (!bump.ok) throw new Error(`Counter bump answered ${bump.status}`);
const { lag } = (await bump.json()) as { lag: number };
const start = performance.now();
console.log(`bumped the Worker to lag ${lag}, polling every ${interval} s`);

for (;;) {
  const seen = await readLag(camo);
  const seconds = (performance.now() - start) / 1000;
  if (seen !== null && seen >= lag) {
    console.log(`Camo showed the change after ${seconds.toFixed(1)} s`);
    break;
  }
  if (seconds > timeout) {
    console.error(`Camo still shows lag ${seen} after ${timeout} s`);
    process.exit(1);
  }
  await sleep(interval * 1000);
}
